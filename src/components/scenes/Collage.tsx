import React from 'react';
import {Video} from '@remotion/media';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {z} from 'zod';
import type {CollageVisualSchema} from '../../schema/episode';
import {FONTS} from '../../theme/fonts';

type Props = {
  visual: z.infer<typeof CollageVisualSchema>;
};

/**
 * Edge-to-edge full-bleed 2-up, 3-up, or 2x2 kinetic split collage.
 * Each panel slams in sequentially on beat so 100% of the 1920x1080 canvas is alive.
 */
export const Collage: React.FC<Props> = ({visual}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const resolveSrc = (s: string) =>
    s.startsWith('http') ? s : staticFile(s.replace(/^\/+/, ''));

  const gridStyle: React.CSSProperties =
    visual.layout === 'grid_4'
      ? {display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr'}
      : visual.layout === 'trio_3'
        ? {display: 'grid', gridTemplateColumns: '1fr 1fr 1fr'}
        : {display: 'grid', gridTemplateColumns: '1fr 1fr'};

  return (
    <AbsoluteFill
      style={{
        ...gridStyle,
        gap: 10,
        backgroundColor: '#000000',
        padding: 10,
      }}
    >
      {visual.panels.map((panel, idx) => {
        const startF = Math.round(panel.delayFrac * durationInFrames);
        const pop = spring({
          frame: Math.max(0, frame - startF),
          fps,
          config: {damping: 15, stiffness: 280, mass: 0.58},
        });
        const zoom = 1.02 + Math.min(0.08, Math.max(0, frame - startF) * 0.0012);
        const src = resolveSrc(panel.src);

        return (
          <div
            key={idx}
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              overflow: 'hidden',
              backgroundColor: '#11131a',
              border: '5px solid #000000',
              transform: `scale(${interpolate(pop, [0, 1], [1.12, 1])})`,
              opacity: Math.min(1, pop * 2.5),
            }}
          >
            {panel.mediaType === 'video' ? (
              <Video
                src={src}
                loop
                muted
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: panel.fit ?? 'cover',
                  objectPosition: panel.objectPosition ?? 'center center',
                  transform: `scale(${zoom})`,
                }}
              />
            ) : (
              <>
                {panel.fit === 'contain' && (
                  <Img
                    src={src}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      filter: 'blur(24px) brightness(0.45)',
                      transform: 'scale(1.16)',
                    }}
                  />
                )}
                <Img
                  src={src}
                  style={{
                    position: panel.fit === 'contain' ? 'relative' : 'static',
                    width: '100%',
                    height: '100%',
                    objectFit: panel.fit ?? 'cover',
                    objectPosition: panel.objectPosition ?? 'center center',
                    transform: `scale(${panel.fit === 'contain' ? Math.min(1.03, zoom) : zoom})`,
                  }}
                />
              </>
            )}

            {panel.label && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 26,
                  left: 24,
                  right: 24,
                  display: 'flex',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    backgroundColor: panel.accentColor,
                    color: '#000000',
                    border: '5px solid #000000',
                    boxShadow: '10px 10px 0 #000000',
                    padding: '8px 26px',
                    fontFamily: FONTS.display,
                    fontSize: visual.layout === 'trio_3' ? 42 : 52,
                    textTransform: 'uppercase',
                    letterSpacing: '0.02em',
                    transform: `rotate(${idx % 2 === 0 ? -1.4 : 1.4}deg)`,
                  }}
                >
                  {panel.label}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
