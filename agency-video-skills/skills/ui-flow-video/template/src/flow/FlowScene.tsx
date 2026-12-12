import React from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {CaptionBlock} from './Chrome';
import {DeviceFrame} from './DeviceFrame';
import {geometryFor, outerSize} from './devices';
import type {CompiledScene, FlowState} from './timeline';
import {stateAt} from './timeline';
import type {Theme} from './types';
import {PointerView, Viewport} from './Viewport';

/**
 * Lays out one flow scene: device in its slot, captions beside / below it,
 * camera zoom on the device, entrance animation, per-step sound effects.
 */
export const FlowScene: React.FC<{c: CompiledScene; theme: Theme}> = ({c, theme}) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const spec = c.spec;
  const g = geometryFor(spec.device);
  const o = spec.device.frameImage
    ? {width: spec.device.frameImage.width, height: spec.device.frameImage.height}
    : outerSize(g);
  const s = stateAt(c, frame);

  const portrait = height > width;
  // side-by-side captions do not fit a portrait frame: fall back to captions below
  const asked = spec.captions ?? (portrait ? 'bottom' : 'side');
  const layout = portrait && asked === 'side' ? 'bottom' : asked;
  const u = width / 1920; // type scale unit (1 at 1080p landscape)
  const typeScale = portrait ? (width / 1080) * 1.05 : u;

  // Slots for device and captions.
  let slot = {x: 0, y: 0, w: width, h: height};
  let capBox = {x: 0, y: 0, w: 0, h: 0};
  const pad = Math.round(Math.min(width, height) * 0.07);
  if (layout === 'side') {
    const deviceW = width * 0.52;
    const left = (spec.deviceSide ?? 'left') === 'left';
    slot = {x: left ? 0 : width - deviceW, y: 0, w: deviceW, h: height};
    capBox = {x: left ? deviceW : pad * 1.2, y: 0, w: width - deviceW - pad * 2.2, h: height};
  } else if (layout === 'bottom') {
    const capH = height * 0.24;
    slot = {x: 0, y: 0, w: width, h: height - capH};
    capBox = {x: pad, y: height - capH, w: width - pad * 2, h: capH * 0.8};
  } else if (layout === 'top') {
    const capH = height * 0.24;
    slot = {x: 0, y: capH, w: width, h: height - capH};
    capBox = {x: pad, y: capH * 0.2, w: width - pad * 2, h: capH * 0.8};
  }

  const fill = layout === 'side' ? 0.88 : 0.84;
  const scale = Math.min((slot.w * fill) / o.width, (slot.h * fill) / o.height);
  const devW = o.width * scale;
  const devH = o.height * scale;
  const devX = slot.x + (slot.w - devW) / 2;
  const devY = slot.y + (slot.h - devH) / 2;

  // screen origin inside the device (design units) → stage px
  const [bt, , , bl] = g.bezel;
  const screenLeft = spec.device.frameImage ? spec.device.frameImage.screen.x : (o.width - outerSize(g).lidW) / 2 + bl;
  const screenTop = spec.device.frameImage ? spec.device.frameImage.screen.y : bt + g.toolbar;
  const vpScale = spec.device.frameImage ? spec.device.frameImage.screen.w / g.screen.width : 1;
  const focusStage = (x: number, y: number) => ({
    x: devX + (screenLeft + x * vpScale) * scale,
    y: devY + (screenTop + y * vpScale) * scale,
  });

  // Camera: keep the focus point steady while zooming toward the slot centre.
  const cam = s.camera;
  const focus = focusStage(cam.x, cam.y);
  const slotC = {x: slot.x + slot.w / 2, y: slot.y + slot.h / 2};
  // At zoom 1 the focus stays where it is; as the zoom grows it is pulled to the slot centre.
  const pull = Math.min(1, Math.max(0, (cam.z - 1) * 2));
  const anchor = {x: focus.x + (slotC.x - focus.x) * pull, y: focus.y + (slotC.y - focus.y) * pull};
  const camTransform = `translate(${anchor.x}px, ${anchor.y}px) scale(${cam.z}) translate(${-focus.x}px, ${-focus.y}px)`;

  // Entrance.
  const entrance = spec.device.entrance ?? 'rise';
  const ent = entrance === 'none' ? 1 : spring({frame, fps, config: {damping: 200, stiffness: 90}, durationInFrames: Math.round(0.9 * fps)});
  const rise = entrance === 'rise' ? (1 - ent) * 80 * u : 0;
  const tilt = spec.device.tilt ?? {};

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{transform: camTransform, transformOrigin: '0 0'}}>
        <div
          style={{
            position: 'absolute',
            left: devX,
            top: devY,
            width: devW,
            height: devH,
            opacity: entrance === 'none' ? 1 : ent,
            translate: `0 ${rise}px`,
            perspective: 2400,
          }}
        >
          <div
            style={{
              width: o.width,
              height: o.height,
              scale: `${scale}`,
              transformOrigin: '0 0',
              rotate: tilt.z ? `${tilt.z}deg` : undefined,
              transform: tilt.x || tilt.y ? `rotateX(${tilt.x ?? 0}deg) rotateY(${tilt.y ?? 0}deg)` : undefined,
              filter: `drop-shadow(0 ${30 / scale}px ${50 / scale}px rgba(0,0,0,0.35))`,
            }}
          >
            <DeviceFrame
              device={spec.device}
              g={g}
              overlay={<PointerOnly c={c} s={s} accent={theme.accent} />}
            >
              <Viewport c={c} s={s} accent={theme.accent} showPointer={false} />
            </DeviceFrame>
          </div>
        </div>
      </AbsoluteFill>

      {layout === 'bottom' || layout === 'top' ? (
        // keeps captions readable when a zoom pushes the device under them
        <div
          style={{
            position: 'absolute',
            left: 0,
            width,
            top: layout === 'bottom' ? capBox.y - capBox.h * 0.3 : 0,
            height: layout === 'bottom' ? height - capBox.y + capBox.h * 0.3 : capBox.y + capBox.h * 1.3,
            background: `linear-gradient(${layout === 'bottom' ? '180deg' : '0deg'}, transparent, ${theme.background}e6 40%)`,
            opacity: pull,
          }}
        />
      ) : null}
      {layout !== 'none' ? (
        <div
          style={{
            position: 'absolute',
            left: capBox.x,
            top: capBox.y,
            width: capBox.w,
            height: capBox.h,
            display: 'flex',
            alignItems: 'center',
            justifyContent: layout === 'side' ? 'flex-start' : 'center',
          }}
        >
          <CaptionBlock
            theme={theme}
            caption={s.caption}
            prev={s.prevCaption}
            since={s.captionSince}
            index={s.captionIndex}
            total={c.captionCount}
            showCounter={spec.stepCounter ?? layout === 'side'}
            align={layout === 'side' ? 'left' : 'center'}
            width={capBox.w}
            scale={typeScale}
          />
        </div>
      ) : null}

      {c.segments
        .filter((seg) => seg.step.sfx)
        .map((seg) => (
          <Sequence key={seg.index} from={seg.start} durationInFrames={Math.max(1, Math.round(2 * fps))}>
            <Audio src={staticFile(seg.step.sfx!)} volume={0.6} />
          </Sequence>
        ))}
    </AbsoluteFill>
  );
};

/** Pointer drawn outside the screen clip so a desktop cursor can sit on the edge. */
const PointerOnly: React.FC<{c: CompiledScene; s: FlowState; accent: string}> = (p) => <PointerView {...p} />;

/** Screen content only, no device, no background: feed for Blender textures or other editors. */
export const ScreenOnlyScene: React.FC<{c: CompiledScene; theme: Theme}> = ({c, theme}) => {
  const frame = useCurrentFrame();
  const {width} = useVideoConfig();
  const s = stateAt(c, frame);
  const k = width / c.viewport.width;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <div style={{width: c.viewport.width, height: c.viewport.height, scale: `${k}`, transformOrigin: '0 0', position: 'relative'}}>
        <Viewport c={c} s={{...s, intro: 1, camera: {z: 1, x: 0, y: 0}}} accent={theme.accent} />
      </div>
    </AbsoluteFill>
  );
};
