"""
device-mockup-3d: put a UI screen (image or video) on a procedural 3D phone, tablet
or laptop in Blender, animate a camera move, and render frames (+ an MP4/WebM via ffmpeg).

Run with Blender (4.2+ / 5.x):
    blender -b -P device_scene.py -- --spec shot.json
or with the `bpy` Python module (pip install bpy, Python version must match the wheel):
    python device_scene.py --spec shot.json

Options:
    --spec FILE        shot spec (JSON). See references/shot-spec.md
    --preview          quick check: 50% size, few samples, renders 3 stills only
    --frames a-b       render a frame range (1-based, inclusive)
    --out DIR          override spec.output

Everything is generated procedurally (no downloaded models or textures) and rendered
locally. Nothing is uploaded.
"""
from __future__ import annotations

import json
import math
import os
import shutil
import subprocess
import sys
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector

# ----------------------------------------------------------------------------- args


def parse_args():
    argv = sys.argv
    argv = argv[argv.index("--") + 1:] if "--" in argv else argv[1:]
    import argparse

    ap = argparse.ArgumentParser()
    ap.add_argument("--spec", required=True)
    ap.add_argument("--preview", action="store_true")
    ap.add_argument("--frames", default=None)
    ap.add_argument("--out", default=None)
    return ap.parse_args(argv)


ARGS = parse_args()
SPEC_PATH = Path(ARGS.spec).resolve()
SPEC = json.loads(SPEC_PATH.read_text())
BASE = SPEC_PATH.parent


def rel(p: str) -> Path:
    q = Path(p).expanduser()
    return q if q.is_absolute() else (BASE / q).resolve()


def hex_rgba(h: str, a: float = 1.0):
    h = h.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    # sRGB -> linear
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b), a)


# ----------------------------------------------------------------------------- spec defaults

DEVICE = SPEC.get("device", "phone")  # phone | tablet | laptop
FPS = int(SPEC.get("fps", 30))
DURATION = float(SPEC.get("duration", 6))
RES = SPEC.get("resolution", [1920, 1080])
SHOT = SPEC.get("shot", "hero-orbit")
BODY_COLOR = SPEC.get("color", "#1b1c1f")
ACCENT = SPEC.get("accent", "#5b8cff")
BG = SPEC.get("background", {"color": "#0e0f13"})
ENGINE = SPEC.get("engine", "CYCLES").upper()
SAMPLES = int(SPEC.get("samples", 64))
OUT = Path(ARGS.out).resolve() if ARGS.out else rel(SPEC.get("output", "out/device"))
SCREEN = SPEC.get("screen", {})
if ARGS.preview:
    SAMPLES = min(SAMPLES, 16)

FRAMES = max(1, round(DURATION * FPS))

# ----------------------------------------------------------------------------- scene reset

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = FPS
scene.frame_start = 1
scene.frame_end = FRAMES
scene.render.resolution_x = int(RES[0])
scene.render.resolution_y = int(RES[1])
scene.render.resolution_percentage = 50 if ARGS.preview else 100
scene.render.film_transparent = bool(BG.get("transparent", False))
# "Standard" keeps UI colours exactly as designed (Filmic/AgX would wash them out)
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"

if ENGINE == "EEVEE":
    for eid in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
        try:
            scene.render.engine = eid
            break
        except TypeError:
            continue
    try:
        scene.eevee.taa_render_samples = SAMPLES
    except AttributeError:
        pass
else:
    scene.render.engine = "CYCLES"
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = True
    scene.cycles.device = "CPU"
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        for backend in ("OPTIX", "CUDA", "METAL", "HIP", "ONEAPI"):
            try:
                prefs.compute_device_type = backend
                prefs.get_devices()
                if any(d.type != "CPU" for d in prefs.devices):
                    for d in prefs.devices:
                        d.use = True
                    scene.cycles.device = "GPU"
                    break
            except TypeError:
                continue
    except Exception:
        pass

# world
world = bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
wn = world.node_tree.nodes
wn["Background"].inputs[0].default_value = hex_rgba(BG.get("color", "#0e0f13"))
wn["Background"].inputs[1].default_value = 0.6

# ----------------------------------------------------------------------------- media


def load_screen_image():
    """Returns (image, width_px, height_px, is_movie)."""
    if "video" in SCREEN:
        path = rel(SCREEN["video"])
        img = bpy.data.images.load(str(path))
        img.source = "MOVIE"
        w, h = img.size
        return img, w, h, True
    if "image" in SCREEN:
        path = rel(SCREEN["image"])
        img = bpy.data.images.load(str(path))
        w, h = img.size
        return img, w, h, False
    # placeholder gradient if no media given
    img = bpy.data.images.new("placeholder", 512, 1024)
    px = []
    for y in range(1024):
        for x in range(512):
            px += [0.2, 0.3 + 0.5 * y / 1024, 0.6, 1.0]
    img.pixels = px
    return img, 512, 1024, False


IMG, IW, IH, IS_MOVIE = load_screen_image()
if not IW or not IH:
    raise SystemExit(f"Could not read the screen media size: {SCREEN}")

# ----------------------------------------------------------------------------- materials


def mat_body(color: str, metallic=0.6, rough=0.32):
    m = bpy.data.materials.new("Body")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = hex_rgba(color)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    return m


def mat_black_glass():
    m = bpy.data.materials.new("Bezel")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.004, 0.004, 0.005, 1)
    b.inputs["Roughness"].default_value = 0.08
    return m


def mat_screen():
    m = bpy.data.materials.new("Screen")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = IMG
    tex.interpolation = "Cubic"
    if IS_MOVIE:
        u = tex.image_user
        u.frame_duration = FRAMES
        u.frame_start = 1
        u.frame_offset = int(round(float(SCREEN.get("start", 0)) * FPS))
        u.use_auto_refresh = True
        u.use_cyclic = bool(SCREEN.get("loop", False))
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = float(SCREEN.get("brightness", 1.0))
    # a little glossy reflection on top so the glass reads as glass
    gloss = nt.nodes.new("ShaderNodeBsdfGlossy")
    gloss.inputs["Roughness"].default_value = 0.05
    mix = nt.nodes.new("ShaderNodeMixShader")
    mix.inputs[0].default_value = float(SCREEN.get("reflection", 0.03))
    nt.links.new(tex.outputs["Color"], emit.inputs["Color"])
    nt.links.new(emit.outputs[0], mix.inputs[1])
    nt.links.new(gloss.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    return m


M_BODY = mat_body(BODY_COLOR)
M_BEZEL = mat_black_glass()
M_SCREEN = mat_screen()

# ----------------------------------------------------------------------------- geometry helpers


def rounded_box(name, w, h, d, r, mat, segments=10):
    bpy.ops.mesh.primitive_cube_add(size=1)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = (w, d, h)
    bpy.ops.object.transform_apply(scale=True)
    mod = ob.modifiers.new("Bevel", "BEVEL")
    mod.width = r
    mod.segments = segments
    mod.limit_method = "NONE"
    bpy.ops.object.shade_smooth()
    ob.data.materials.append(mat)
    return ob


def rr_outline(w, h, r, segments=12):
    """Points of a rounded rectangle (x, z), counter-clockwise, centred on 0."""
    r = max(0.0, min(r, w / 2 - 1e-5, h / 2 - 1e-5))
    pts = []
    corners = ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270))
    for cx, cz, a0 in corners:
        for i in range(segments + 1):
            a = math.radians(a0 + 90 * i / segments)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts


def _face_from_outline(bm, pts, y):
    return bm.faces.new([bm.verts.new((x, y, z)) for x, z in pts])


def rounded_slab(name, w, h, d, r, mat, edge=0.01, segments=16):
    """Rounded-rectangle slab (phone/tablet body): rounded in the XZ plane, depth along Y, soft edges."""
    me = bpy.data.meshes.new(name)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    bm = bmesh.new()
    _face_from_outline(bm, rr_outline(w, h, r, segments), -d / 2)
    ext = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    moved = [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=moved, vec=(0, d, 0))
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(me)
    bm.free()
    mod = ob.modifiers.new("Edge", "BEVEL")
    mod.width = edge
    mod.segments = 4
    mod.limit_method = "ANGLE"
    me.materials.append(mat)
    for poly in me.polygons:
        poly.use_smooth = True
    return ob


def rounded_plane(name, w, h, r, mat, segments=16):
    """Flat rounded rectangle in the XZ plane facing -Y, UVs 0..1 across the rect."""
    me = bpy.data.meshes.new(name)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    bm = bmesh.new()
    f = _face_from_outline(bm, rr_outline(w, h, r, segments), 0)
    uv = bm.loops.layers.uv.new("UVMap")
    for loop in f.loops:
        co = loop.vert.co
        loop[uv].uv = ((co.x + w / 2) / w, (co.z + h / 2) / h)
    f.normal_update()
    if f.normal.y > 0:
        f.normal_flip()
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    return ob


# ----------------------------------------------------------------------------- build device

root = bpy.data.objects.new("Device", None)
bpy.context.collection.objects.link(root)
aspect = IH / IW  # screen height / width

if DEVICE in ("phone", "tablet"):
    sw = 0.70 if DEVICE == "phone" else 1.30
    sh = sw * aspect
    bezel = 0.035 if DEVICE == "phone" else 0.07
    depth = 0.08 if DEVICE == "phone" else 0.065
    corner = (0.11 if DEVICE == "phone" else 0.07)
    body = rounded_slab("Body", sw + bezel * 2, sh + bezel * 2, depth, corner, M_BODY)
    glass = rounded_plane("Glass", sw + bezel * 2 - 0.012, sh + bezel * 2 - 0.012, corner - 0.008, M_BEZEL)
    glass.location.y = -depth / 2 - 0.0008
    screen = rounded_plane("Screen", sw, sh, corner - bezel * 0.9 if DEVICE == "phone" else 0.03, M_SCREEN)
    screen.location.y = -depth / 2 - 0.0016
    parts = [body, glass, screen]
    if DEVICE == "phone" and SPEC.get("island", True):
        island = rounded_plane("Island", 0.2, 0.058, 0.029, M_BEZEL)
        island.location = (0, -depth / 2 - 0.0024, sh / 2 - 0.05)
        parts.append(island)
    for p in parts:
        p.parent = root
    device_size = Vector((sw + bezel * 2, depth, sh + bezel * 2))
    screen_obj = screen
elif DEVICE == "laptop":
    sw = 2.6
    sh = sw * aspect
    bez = 0.06
    lid_w, lid_h, lid_d = sw + bez * 2, sh + bez * 2 + 0.03, 0.035
    hinge = bpy.data.objects.new("Hinge", None)
    bpy.context.collection.objects.link(hinge)
    hinge.parent = root
    lid = rounded_box("Lid", lid_w, lid_h, lid_d, 0.05, M_BODY)
    lid.location = (0, 0, lid_h / 2)
    bezel_plane = rounded_plane("BezelGlass", lid_w - 0.02, lid_h - 0.02, 0.04, M_BEZEL)
    bezel_plane.location = (0, -lid_d / 2 - 0.0008, lid_h / 2)
    screen = rounded_plane("Screen", sw, sh, 0.012, M_SCREEN)
    screen.location = (0, -lid_d / 2 - 0.0016, lid_h / 2 + 0.012)
    for p in (lid, bezel_plane, screen):
        p.parent = hinge
    base = rounded_box("Base", lid_w * 1.02, lid_w * 0.68, 0.05, 0.03, M_BODY)
    base.rotation_euler.x = math.radians(90)
    base.location = (0, -lid_w * 0.34, -0.025)
    base.parent = root
    # keyboard well + trackpad (darker insets)
    well = rounded_plane("Keyboard", lid_w * 0.86, lid_w * 0.3, 0.02, mat_body("#141416", 0.2, 0.6))
    well.rotation_euler.x = math.radians(-90)
    well.location = (0, -lid_w * 0.2, 0.0012)
    well.parent = root
    pad = rounded_plane("Trackpad", lid_w * 0.36, lid_w * 0.2, 0.02, mat_body(BODY_COLOR, 0.4, 0.2))
    pad.rotation_euler.x = math.radians(-90)
    pad.location = (0, -lid_w * 0.52, 0.0012)
    pad.parent = root
    open_angle = float(SPEC.get("lidAngle", 105))
    # lid angle is measured from closed (0°) to upright (90°) and beyond; hinge rotation = 90° - angle
    hinge.rotation_euler.x = math.radians(90 - open_angle)
    device_size = Vector((lid_w, lid_w * 0.7, lid_h))
    screen_obj = screen
else:
    raise SystemExit(f"device must be phone, tablet or laptop, not {DEVICE!r}")

# optional floor: a dark, slightly glossy plane in the background colour that grounds the device
if SPEC.get("floor", False) and not BG.get("transparent", False):
    m = mat_body(BG.get("color", "#0e0f13"), 0.0, 0.6)
    bpy.ops.mesh.primitive_plane_add(size=60)
    floor = bpy.context.active_object
    floor.name = "Floor"
    floor.data.materials.append(m)
    floor.location.z = -0.05 if DEVICE == "laptop" else -device_size.z * 0.62

# ----------------------------------------------------------------------------- lights

def area(name, loc, energy, size, color=(1, 1, 1, 1)):
    d = bpy.data.lights.new(name, "AREA")
    d.energy = energy
    d.size = size
    d.color = color[:3]
    ob = bpy.data.objects.new(name, d)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    tc = ob.constraints.new("TRACK_TO")
    tc.target = root
    tc.track_axis = "TRACK_NEGATIVE_Z"
    tc.up_axis = "UP_Y"
    return ob


S = max(device_size.x, device_size.z)
area("Key", (-2.2 * S, -2.6 * S, 1.8 * S), 600 * S * S, 2.5 * S)
area("Fill", (2.6 * S, -2.0 * S, 0.4 * S), 180 * S * S, 3 * S)
area("Rim", (1.2 * S, 2.4 * S, 2.2 * S), 900 * S * S, 1.5 * S, hex_rgba(ACCENT))
area("RimL", (-1.6 * S, 2.0 * S, 0.9 * S), 400 * S * S, 1.5 * S, hex_rgba(ACCENT))

# ----------------------------------------------------------------------------- camera + shots

cam_data = bpy.data.cameras.new("Camera")
cam_data.lens = float(SPEC.get("lens", 50))
cam = bpy.data.objects.new("Camera", cam_data)
bpy.context.collection.objects.link(cam)
scene.camera = cam
pivot = bpy.data.objects.new("CamPivot", None)
bpy.context.collection.objects.link(pivot)
cam.parent = pivot
look = bpy.data.objects.new("LookAt", None)
bpy.context.collection.objects.link(look)
tc = cam.constraints.new("TRACK_TO")
tc.target = look
tc.track_axis = "TRACK_NEGATIVE_Z"
tc.up_axis = "UP_Y"

centre_z = device_size.z / 2 if DEVICE == "laptop" else 0.0
look.location = (0, 0, centre_z)
pivot.location = (0, 0, centre_z)

# distance that frames the device at the given fill of frame height
sensor_h = cam_data.sensor_width * RES[1] / RES[0]
fov_v = 2 * math.atan(sensor_h / (2 * cam_data.lens))
fill = float(SPEC.get("fill", 0.72))
frame_h = max(device_size.z, device_size.x * RES[1] / RES[0])
DIST = (frame_h / fill) / (2 * math.tan(fov_v / 2))


def key(obj, path, frame, value, interp="BEZIER"):
    setattr(obj, path, value)
    obj.keyframe_insert(data_path=path, frame=frame)


def ease_all():
    for ob in bpy.data.objects:
        ad = ob.animation_data
        if not ad or not ad.action:
            continue
        curves = getattr(ad.action, "fcurves", None)
        if curves is None:  # Blender 5 layered actions
            try:
                curves = [fc for layer in ad.action.layers for strip in layer.strips
                          for bag in strip.channelbags for fc in bag.fcurves]
            except AttributeError:
                curves = []
        for fc in curves:
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
                kp.easing = "EASE_IN_OUT"
                kp.handle_left_type = "AUTO_CLAMPED"
                kp.handle_right_type = "AUTO_CLAMPED"


F1, FN = 1, FRAMES
elev = math.radians(float(SPEC.get("elevation", 8)))
cam.location = (0, -DIST * math.cos(elev), DIST * math.sin(elev))

if SHOT == "hero-orbit":
    a = math.radians(float(SPEC.get("orbit", 28)))
    key(pivot, "rotation_euler", F1, (0, 0, -a))
    key(pivot, "rotation_euler", FN, (0, 0, a))
elif SHOT == "turntable":
    key(pivot, "rotation_euler", F1, (0, 0, 0))
    key(pivot, "rotation_euler", FN, (0, 0, math.radians(360)))
elif SHOT == "pull-back":
    # starts with the screen filling the frame, ends on the whole device at an angle
    near = DIST * 0.42
    key(cam, "location", F1, (0, -near, 0))
    key(cam, "location", round(FN * 0.15), (0, -near, 0))
    key(cam, "location", FN, (0, -DIST * math.cos(elev), DIST * math.sin(elev)))
    key(pivot, "rotation_euler", round(FN * 0.15), (0, 0, 0))
    key(pivot, "rotation_euler", FN, (0, 0, math.radians(float(SPEC.get("orbit", -22)))))
elif SHOT == "tilt-reveal":
    key(root, "rotation_euler", F1, (math.radians(-62), 0, math.radians(-18)))
    key(root, "rotation_euler", round(FN * 0.7), (0, 0, 0))
    key(root, "location", F1, (0, 0, -device_size.z * 0.25))
    key(root, "location", round(FN * 0.7), (0, 0, 0))
elif SHOT == "float":
    for i, f in enumerate(range(F1, FN + 1, max(1, FPS))):
        ph = i * 0.9
        key(root, "rotation_euler", f, (math.radians(3 * math.sin(ph)), 0, math.radians(-14 + 6 * math.sin(ph * 0.6))))
        key(root, "location", f, (0, 0, 0.02 * S * math.sin(ph)))
elif SHOT == "laptop-open":
    if DEVICE != "laptop":
        raise SystemExit('"laptop-open" needs device "laptop"')
    hinge = bpy.data.objects["Hinge"]
    key(hinge, "rotation_euler", F1, (math.radians(88), 0, 0))
    key(hinge, "rotation_euler", round(FN * 0.55), (math.radians(90 - float(SPEC.get("lidAngle", 105))), 0, 0))
    key(pivot, "rotation_euler", F1, (0, 0, math.radians(-20)))
    key(pivot, "rotation_euler", FN, (0, 0, math.radians(8)))
elif SHOT == "static":
    pivot.rotation_euler = (0, 0, math.radians(float(SPEC.get("orbit", -18))))
else:
    raise SystemExit(f"unknown shot {SHOT!r}")
ease_all()

# ----------------------------------------------------------------------------- render

frames_dir = OUT / "frames"
frames_dir.mkdir(parents=True, exist_ok=True)
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA" if scene.render.film_transparent else "RGB"

if ARGS.preview:
    picks = sorted({F1, (F1 + FN) // 2, FN})
    for f in picks:
        scene.frame_set(f)
        scene.render.filepath = str(OUT / f"preview-{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        print(f"preview frame {f} -> {scene.render.filepath}")
    sys.exit(0)

if ARGS.frames:
    a, b = (int(x) for x in ARGS.frames.split("-"))
    scene.frame_start, scene.frame_end = a, b
scene.render.filepath = str(frames_dir) + os.sep
bpy.ops.render.render(animation=True)

ff = shutil.which("ffmpeg")
if not ff:
    print(f"frames in {frames_dir} (ffmpeg not found: encode them yourself)")
    sys.exit(0)
pattern = str(frames_dir / "%04d.png")
if scene.render.film_transparent:
    target = OUT / "device.webm"
    cmd = [ff, "-y", "-v", "error", "-framerate", str(FPS), "-start_number", str(scene.frame_start), "-i", pattern,
           "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-auto-alt-ref", "0", "-b:v", "8M", str(target)]
else:
    target = OUT / "device.mp4"
    cmd = [ff, "-y", "-v", "error", "-framerate", str(FPS), "-start_number", str(scene.frame_start), "-i", pattern,
           "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-movflags", "+faststart", str(target)]
subprocess.run(cmd, check=True)
print(f"wrote {target}")
