import React from 'react';
import {Img, staticFile} from 'remotion';
import type {DeviceGeometry} from './devices';
import {frameColor, outerSize} from './devices';
import type {DeviceSpec} from './types';

/**
 * Draws a generic device around `children` (the screen content, in design units).
 * The returned element is sized in design units; the caller scales it.
 */
export const DeviceFrame: React.FC<{
  device: DeviceSpec;
  g: DeviceGeometry;
  children: React.ReactNode;
  /** rendered above the screen but not clipped (pointer) */
  overlay?: React.ReactNode;
}> = ({device, g, children, overlay}) => {
  const o = outerSize(g);
  const [bt, , , bl] = g.bezel;
  const col = frameColor(device.color);
  const W = g.screen.width;
  const H = g.screen.height;
  const screenLeft = (o.width - o.lidW) / 2 + bl;
  const screenTop = bt + g.toolbar;

  const screen = (
    <div
      style={{
        position: 'absolute',
        left: screenLeft,
        top: screenTop,
        width: W,
        height: H,
        borderRadius: g.screenRadius,
        overflow: 'hidden',
        background: '#000',
        // keeps rounded clipping during transforms
        isolation: 'isolate',
      }}
    >
      {children}
    </div>
  );
  const pointerLayer = (
    <div style={{position: 'absolute', left: screenLeft, top: screenTop, width: W, height: H}}>{overlay}</div>
  );

  if (device.frameImage) {
    const f = device.frameImage;
    return (
      <div style={{position: 'relative', width: f.width, height: f.height}}>
        <div
          style={{
            position: 'absolute',
            left: f.screen.x,
            top: f.screen.y,
            width: f.screen.w,
            height: f.screen.h,
            overflow: 'hidden',
            borderRadius: g.screenRadius,
          }}
        >
          <div style={{width: W, height: H, scale: `${f.screen.w / W}`, transformOrigin: '0 0'}}>{children}</div>
        </div>
        <Img
          src={staticFile(f.src)}
          style={{position: 'absolute', inset: 0, width: f.width, height: f.height, pointerEvents: 'none'}}
        />
        <div
          style={{
            position: 'absolute',
            left: f.screen.x,
            top: f.screen.y,
            width: W,
            height: H,
            scale: `${f.screen.w / W}`,
            transformOrigin: '0 0',
          }}
        >
          {overlay}
        </div>
      </div>
    );
  }

  switch (device.type) {
    case 'iphone':
    case 'android':
    case 'ipad': {
      const isIphone = device.type === 'iphone';
      const btn = (side: 'l' | 'r', top: number, h: number) => (
        <div
          style={{
            position: 'absolute',
            [side === 'l' ? 'left' : 'right']: -3,
            top,
            width: 4,
            height: h,
            borderRadius: 2,
            background: col.edge,
          }}
        />
      );
      return (
        <div style={{position: 'relative', width: o.width, height: o.height}}>
          {device.type !== 'ipad' ? (
            <>
              {isIphone ? btn('l', 150, 32) : null}
              {btn(isIphone ? 'l' : 'r', isIphone ? 210 : 180, 62)}
              {isIphone ? btn('l', 285, 62) : null}
              {btn('r', isIphone ? 240 : 300, isIphone ? 96 : 54)}
            </>
          ) : null}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: g.frameRadius,
              background: col.body,
              boxShadow: `inset 0 0 0 2px ${col.edge}, inset 0 0 0 5px ${col.inner}`,
            }}
          />
          {screen}
          {isIphone ? (
            <div
              style={{
                position: 'absolute',
                left: screenLeft + W / 2 - 62,
                top: screenTop + 11,
                width: 124,
                height: 36,
                borderRadius: 18,
                background: '#000',
              }}
            />
          ) : null}
          {device.type === 'android' ? (
            <div
              style={{
                position: 'absolute',
                left: screenLeft + W / 2 - 10,
                top: screenTop + 12,
                width: 20,
                height: 20,
                borderRadius: 10,
                background: '#000',
                boxShadow: 'inset 0 0 0 3px #1c1c1e',
              }}
            />
          ) : null}
          {device.type === 'ipad' ? (
            <div
              style={{
                position: 'absolute',
                left: o.width / 2 - 4,
                top: bt / 2 - 4,
                width: 8,
                height: 8,
                borderRadius: 4,
                background: '#222',
              }}
            />
          ) : null}
          {pointerLayer}
        </div>
      );
    }
    case 'macbook': {
      const lidLeft = (o.width - o.lidW) / 2;
      return (
        <div style={{position: 'relative', width: o.width, height: o.height}}>
          <div
            style={{
              position: 'absolute',
              left: lidLeft,
              top: 0,
              width: o.lidW,
              height: o.lidH,
              borderRadius: `${g.frameRadius}px ${g.frameRadius}px 8px 8px`,
              background: '#0b0b0d',
              boxShadow: `inset 0 0 0 2px ${frameColor(device.color ?? 'silver').edge}`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: o.width / 2 - 4,
              top: bt / 2 - 4,
              width: 8,
              height: 8,
              borderRadius: 4,
              background: '#1d1f24',
            }}
          />
          {screen}
          {/* base */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: o.lidH - 2,
              width: o.width,
              height: g.baseHeight,
              borderRadius: `4px 4px ${g.baseHeight}px ${g.baseHeight}px / 4px 4px ${g.baseHeight * 0.7}px ${
                g.baseHeight * 0.7
              }px`,
              background: 'linear-gradient(180deg, #e9eaed 0%, #c9cbcf 55%, #9a9ca1 100%)',
              boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.7)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: o.width / 2 - 110,
              top: o.lidH - 2,
              width: 220,
              height: 12,
              borderRadius: '0 0 12px 12px',
              background: 'linear-gradient(180deg, #a9abb0, #c4c6ca)',
            }}
          />
          {pointerLayer}
        </div>
      );
    }
    case 'browser': {
      return (
        <div
          style={{
            position: 'relative',
            width: o.width,
            height: o.height,
            borderRadius: g.frameRadius,
            overflow: 'hidden',
            background: '#f3f4f6',
            boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.12)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: o.width,
              height: g.toolbar,
              display: 'flex',
              alignItems: 'center',
              padding: '0 20px',
              gap: 9,
              borderBottom: '1px solid rgba(0,0,0,0.08)',
            }}
          >
            {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
              <div key={c} style={{width: 13, height: 13, borderRadius: 7, background: c}} />
            ))}
            <div
              style={{
                margin: '0 auto',
                width: Math.min(620, o.width * 0.45),
                height: 32,
                borderRadius: 9,
                background: '#ffffff',
                boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 15,
                color: '#555',
                fontFamily: 'system-ui, -apple-system, sans-serif',
              }}
            >
              {device.url ?? 'app.example.com'}
            </div>
            <div style={{width: 60}} />
          </div>
          {screen}
          {pointerLayer}
        </div>
      );
    }
    case 'none':
    default:
      return (
        <div style={{position: 'relative', width: o.width, height: o.height}}>
          {screen}
          {pointerLayer}
        </div>
      );
  }
};
