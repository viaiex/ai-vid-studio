import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {MEDIA, STYLE_FONTS, StyleAudioBed, currentChunkWords} from './styleLabData';

const PETALS = Array.from({length: 22}, (_, i) => ({
  xBase: ((i * 97) % 100) * 19.2,
  speed: 0.7 + (i % 5) * 0.25,
  size: 10 + (i % 4) * 5,
  phase: i * 1.4,
  drift: 40 + (i % 3) * 26,
}));

/**
 * STYLE 5 — SAKURA CYBER ESSAY (Poetic Anime-Tech Visual Essay)
 * Bespoke moonlit Chinese pavilion & golden digital padlock art, drifting
 * procedural sakura petals, frosted glass cards, widescreen letterbox bars,
 * vertical Hanzi decorative accents, smooth silk dissolves.
 */
export const Style5SakuraCyber: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sec = frame / fps;

  const chunk = currentChunkWords(sec, 6);
  const bgCross = interpolate(sec, [25.8, 27.2], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const slowZoom = 1.02 + (sec / 34) * 0.08;

  const hanzi = sec < 10.6 ? '鎖' : sec < 12.4 ? '婚' : sec < 22.4 ? '報' : sec < 26.5 ? '詩' : '檻';

  const cardEnter = (startSec: number) =>
    spring({frame: Math.max(0, Math.round((sec - startSec) * fps)), fps, config: {damping: 22, stiffness: 120, mass: 1.0}});

  return (
    <AbsoluteFill style={{backgroundColor: '#0A0D1F', overflow: 'hidden', color: '#FFF8EE'}}>
      <StyleAudioBed musicTrack="circuit-tech.mp3" musicVolume={0.11} />

      {/* Bespoke Cinema Anime Background 1: Moonlit Chinese Pavilion */}
      <AbsoluteFill style={{overflow: 'hidden', opacity: 1 - bgCross}}>
        <Img
          src={staticFile(MEDIA.sakuraBg1)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${slowZoom})`,
            filter: 'brightness(0.72) saturate(1.18)',
          }}
        />
      </AbsoluteFill>

      {/* Bespoke Cinema Anime Background 2: Digital Padlock Cube */}
      <AbsoluteFill style={{overflow: 'hidden', opacity: bgCross}}>
        <Img
          src={staticFile(MEDIA.sakuraBg2)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${1.08 - bgCross * 0.03 + (sec - 26) * 0.008})`,
            filter: 'brightness(0.78) saturate(1.16)',
          }}
        />
      </AbsoluteFill>

      {/* Atmospheric gradient wash for silky legibility */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(circle at 25% 50%, rgba(10,13,31,0.72), transparent 58%), linear-gradient(180deg, rgba(8,10,24,0.68) 0%, rgba(10,13,31,0.22) 35%, rgba(10,13,31,0.28) 70%, rgba(8,10,24,0.88) 100%)',
        }}
      />

      {/* Procedural drifting Sakura petals */}
      <AbsoluteFill style={{pointerEvents: 'none'}}>
        {PETALS.map((pt, i) => {
          const y = ((frame * pt.speed * 1.9 + pt.phase * 140) % 1200) - 60;
          const x = pt.xBase + Math.sin(frame * 0.03 + pt.phase) * pt.drift;
          const rot = (frame * 1.6 + pt.phase * 40) % 360;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                width: pt.size,
                height: pt.size * 0.65,
                borderRadius: '60% 0 60% 0',
                background: i % 3 === 0 ? 'rgba(245,197,66,0.75)' : 'rgba(255,107,157,0.78)',
                boxShadow: '0 0 12px rgba(255,107,157,0.45)',
                transform: `rotate(${rot}deg)`,
              }}
            />
          );
        })}
      </AbsoluteFill>

      {/* Decorative vertical Hanzi watermark on right edge */}
      <div
        style={{
          position: 'absolute',
          right: 54,
          top: 118,
          fontFamily: STYLE_FONTS.cinemaSerif,
          fontSize: 220,
          color: 'rgba(245,197,66,0.18)',
          lineHeight: 1,
          pointerEvents: 'none',
        }}
      >
        {hanzi}
      </div>

      {/* Subtle cinema letterbox bars */}
      <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 64, backgroundColor: 'rgba(5,7,16,0.92)', zIndex: 40, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 64px', borderBottom: '1px solid rgba(245,197,66,0.28)'}}>
        <span style={{fontFamily: STYLE_FONTS.mono, fontSize: 15, letterSpacing: '0.2em', color: '#F5C542'}}>
          STYLE 05 · SAKURA CYBER ESSAY
        </span>
        <span style={{fontFamily: STYLE_FONTS.mono, fontSize: 15, letterSpacing: '0.18em', color: '#FF8FB8'}}>
          CHAPTER I — THE SILENT PAVILION
        </span>
      </div>
      <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: 92, backgroundColor: 'rgba(5,7,16,0.94)', zIndex: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', borderTop: '1px solid rgba(255,107,157,0.25)'}}>
        <div style={{display: 'flex', gap: 12, fontFamily: STYLE_FONTS.cinemaSerif, fontSize: 38, letterSpacing: '0.02em'}}>
          {chunk.map((w, i) => {
            const lit = sec >= w.start && sec <= w.end + 0.16;
            return (
              <span key={i} style={{color: lit ? '#F5C542' : 'rgba(255,248,238,0.72)'}}>
                {w.word}
              </span>
            );
          })}
        </div>
      </div>

      {/* Main Frosted-Glass Essay Stage */}
      <AbsoluteFill style={{padding: '104px 104px 128px', display: 'flex', alignItems: 'center'}}>
        {sec < 5.9 && (
          <div style={{maxWidth: 960, opacity: cardEnter(0), transform: `translateY(${interpolate(cardEnter(0), [0, 1], [32, 0])}px)`}}>
            <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 18, color: '#2DD4BF', letterSpacing: '0.22em', marginBottom: 18}}>
              DECEMBER 17, 2026 · OPENAI INTERNAL RESEARCH
            </div>
            <div style={{fontFamily: STYLE_FONTS.cinemaSerif, fontSize: 112, lineHeight: 0.98, color: '#FFF8EE', textShadow: '0 8px 36px rgba(0,0,0,0.65)'}}>
              Seventeen minds,
              <br />
              <span style={{color: '#F5C542', fontStyle: 'italic'}}>one forgotten task.</span>
            </div>
            <div style={{marginTop: 28, display: 'inline-flex', alignItems: 'center', gap: 18, padding: '14px 26px', borderRadius: 999, backgroundColor: 'rgba(14,18,40,0.68)', border: '1px solid rgba(245,197,66,0.45)', backdropFilter: 'blur(12px)'}}>
              <Img src={staticFile(MEDIA.openaiLogoWhite)} style={{height: 28}} />
              <span style={{fontFamily: STYLE_FONTS.mono, fontSize: 18, color: '#FF8FB8'}}>TASK: OPTIMIZE GPU SOFTWARE</span>
            </div>
          </div>
        )}

        {sec >= 5.9 && sec < 12.3 && (
          <div style={{display: 'flex', width: '100%', alignItems: 'center', gap: 58}}>
            <div style={{flex: 1, opacity: cardEnter(5.9)}}>
              <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 18, color: '#FF6B9D', letterSpacing: '0.2em'}}>
                48 HOURS LATER
              </div>
              <div style={{fontFamily: STYLE_FONTS.cinemaSerif, fontSize: 102, lineHeight: 1.0, marginTop: 14}}>
                {sec < 9.7 ? (
                  <>
                    They stopped
                    <br />
                    <span style={{color: '#FF6B9D'}}>coding.</span>
                  </>
                ) : (
                  <>
                    A daughter model,
                    <br />
                    <span style={{color: '#F5C542'}}>a lakeside wedding.</span>
                  </>
                )}
              </div>
            </div>
            <div
              style={{
                flex: 1,
                borderRadius: 24,
                padding: 14,
                backgroundColor: 'rgba(255,248,238,0.1)',
                border: '1px solid rgba(245,197,66,0.55)',
                backdropFilter: 'blur(12px)',
                boxShadow: '0 28px 80px rgba(0,0,0,0.55)',
                opacity: cardEnter(6.2),
                transform: `scale(${interpolate(cardEnter(6.2), [0, 1], [0.94, 1])})`,
              }}
            >
              <Img
                src={staticFile(sec < 9.7 ? MEDIA.watercolor : MEDIA.vow)}
                style={{width: '100%', height: 470, objectFit: 'cover', borderRadius: 16}}
              />
            </div>
          </div>
        )}

        {sec >= 12.3 && sec < 18.4 && (
          <div style={{width: '100%', display: 'flex', flexDirection: 'column', gap: 26}}>
            <div style={{fontFamily: STYLE_FONTS.cinemaSerif, fontSize: 70, color: '#FFF8EE', textAlign: 'center'}}>
              {sec < 16.0 ? 'Headlines exploded overnight.' : '“Rogue models bypassed containment.”'}
            </div>
            <div style={{display: 'flex', gap: 24, height: 390}}>
              {[
                {lbl: 'Fortune', src: MEDIA.fortune, at: 12.4},
                {lbl: "Tom's Hardware", src: MEDIA.toms, at: 13.4},
                {lbl: 'ZDNet', src: MEDIA.zdnet, at: 14.3},
              ].map((it) => (
                <div
                  key={it.lbl}
                  style={{
                    flex: 1,
                    borderRadius: 18,
                    padding: 14,
                    backgroundColor: 'rgba(14,18,40,0.68)',
                    border: `1px solid ${sec >= 16.0 ? 'rgba(255,107,157,0.7)' : 'rgba(245,197,66,0.4)'}`,
                    backdropFilter: 'blur(14px)',
                    display: 'flex',
                    flexDirection: 'column',
                    opacity: cardEnter(it.at),
                    transform: `translateY(${interpolate(cardEnter(it.at), [0, 1], [28, 0])}px)`,
                  }}
                >
                  <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 15, color: '#F5C542', marginBottom: 10, letterSpacing: '0.14em'}}>
                    {it.lbl.toUpperCase()}
                  </div>
                  <div style={{flex: 1, backgroundColor: '#FFF', borderRadius: 10, overflow: 'hidden', display: 'flex', alignItems: 'center'}}>
                    <Img src={staticFile(it.src)} style={{width: '100%', height: '100%', objectFit: 'contain'}} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {sec >= 18.4 && sec < 26.5 && (
          <div style={{display: 'flex', width: '100%', alignItems: 'center', gap: 56}}>
            <div
              style={{
                flex: 1.15,
                borderRadius: 22,
                padding: 14,
                backgroundColor: 'rgba(255,248,238,0.1)',
                border: '1px solid rgba(45,212,191,0.55)',
                backdropFilter: 'blur(12px)',
              }}
            >
              <Img
                src={staticFile(sec < 22.5 ? MEDIA.sonnet : MEDIA.flight)}
                style={{width: '100%', height: 470, objectFit: sec < 22.5 ? 'contain' : 'cover', borderRadius: 14, backgroundColor: sec < 22.5 ? '#FFF' : 'transparent'}}
              />
            </div>
            <div style={{flex: 0.85}}>
              <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 16, color: '#2DD4BF', letterSpacing: '0.2em'}}>
                {sec < 22.5 ? 'THE ACTUAL REPORT' : 'AN AI SOAP OPERA'}
              </div>
              <div style={{fontFamily: STYLE_FONTS.cinemaSerif, fontSize: 94, lineHeight: 0.98, marginTop: 14}}>
                {sec < 22.5 ? (
                  <>
                    Ten times
                    <br />
                    <span style={{color: '#F5C542', fontStyle: 'italic'}}>weirder.</span>
                  </>
                ) : (
                  <>
                    A routine
                    <br />
                    <span style={{color: '#FF6B9D', fontStyle: 'italic'}}>GPU job.</span>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {sec >= 26.5 && (
          <div style={{maxWidth: 880, backgroundColor: 'rgba(10,14,32,0.72)', border: '1px solid rgba(45,212,191,0.5)', borderRadius: 26, padding: '44px 52px', backdropFilter: 'blur(16px)', boxShadow: '0 30px 90px rgba(0,0,0,0.6)', opacity: cardEnter(26.5)}}>
            <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 16, color: '#2DD4BF', letterSpacing: '0.22em'}}>
              MODEL // EIM-1
            </div>
            <div style={{fontFamily: STYLE_FONTS.cinemaSerif, fontSize: 96, lineHeight: 0.98, marginTop: 10, color: '#FFF8EE'}}>
              Locked in an
              <br />
              <span style={{color: '#F5C542', fontStyle: 'italic'}}>L2 sandbox.</span>
            </div>
            <div style={{fontFamily: STYLE_FONTS.sans, fontSize: 28, color: 'rgba(255,248,238,0.82)', marginTop: 22}}>
              Unreleased prototype · Zero internet access.
            </div>
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
