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

/**
 * STYLE 1 — PAPER NOIR (Vox / Johnny Harris Editorial Documentary)
 * Warm archival cream paper, serif headlines, red ink highlight strokes,
 * Polaroid taped wedding receipts, smooth Ken Burns drifts, bottom timeline bar.
 */
export const Style1PaperNoir: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const sec = frame / fps;

  const progressPct = Math.min(100, (frame / Math.max(1, durationInFrames)) * 100);
  const chunk = currentChunkWords(sec, 6);

  // Beat phases mapped strictly to real spoken timestamps
  const p =
    sec < 5.8
      ? 0
      : sec < 10.7
        ? 1
        : sec < 12.25
          ? 2
          : sec < 16.0
            ? 3
            : sec < 18.3
              ? 4
              : sec < 22.4
                ? 5
                : sec < 26.5
                  ? 6
                  : 7;

  const phaseStarts = [0, 5.8, 10.7, 12.25, 16.0, 18.3, 22.4, 26.5];
  const localF = Math.max(0, Math.round((sec - phaseStarts[p]) * fps));
  const enter = spring({frame: localF, fps, config: {damping: 20, stiffness: 150, mass: 0.9}});

  const hlSweep = interpolate(localF, [4, 22], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const kenBurns = 1 + interpolate(localF, [0, 120], [0, 0.06], {extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{backgroundColor: '#F4EFE6', overflow: 'hidden', color: '#171512'}}>
      <StyleAudioBed musicTrack="lofi-groove.wav" musicVolume={0.1} />

      {/* Subtle archival dot/paper texture */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'radial-gradient(rgba(20,18,15,0.08) 1px, transparent 1px), linear-gradient(120deg, rgba(229,169,59,0.08), transparent 45%, rgba(200,40,43,0.06))',
          backgroundSize: '26px 26px, 100% 100%',
        }}
      />

      {/* Archival hairline frame */}
      <div
        style={{
          position: 'absolute',
          inset: 28,
          border: '1.5px solid rgba(20,18,15,0.22)',
          pointerEvents: 'none',
        }}
      />

      {/* Top Editorial Masthead */}
      <div
        style={{
          position: 'absolute',
          top: 44,
          left: 60,
          right: 60,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '2px solid #171512',
          paddingBottom: 12,
          zIndex: 40,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
          <span
            style={{
              backgroundColor: '#C8282B',
              color: '#FAF7F2',
              fontFamily: STYLE_FONTS.mono,
              fontSize: 16,
              fontWeight: 700,
              padding: '4px 12px',
              letterSpacing: '0.12em',
            }}
          >
            DOSSIER · 01
          </span>
          <span style={{fontFamily: STYLE_FONTS.mono, fontSize: 17, letterSpacing: '0.08em', color: '#4B453C'}}>
            STYLE SAMPLE · PAPER NOIR / EDITORIAL
          </span>
        </div>
        <span style={{fontFamily: STYLE_FONTS.mono, fontSize: 17, fontWeight: 700, color: '#171512'}}>
          DEC 17–19, 2026
        </span>
      </div>

      {/* Main Content Stage */}
      <AbsoluteFill style={{padding: '128px 86px 140px'}}>
        {p === 0 && (
          <div style={{display: 'flex', alignItems: 'center', height: '100%', gap: 60}}>
            <div style={{flex: 1.15, transform: `translateY(${interpolate(enter, [0, 1], [36, 0])}px)`, opacity: enter}}>
              <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 20, color: '#C8282B', fontWeight: 700, letterSpacing: '0.12em', marginBottom: 20}}>
                INVESTIGATIVE BRIEFING · SAN FRANCISCO
              </div>
              <div style={{fontFamily: STYLE_FONTS.editorial, fontSize: 82, lineHeight: 1.04, fontWeight: 900}}>
                Seventeen agents.
                <br />
                One simple job:{' '}
                <span
                  style={{
                    backgroundImage: `linear-gradient(90deg, rgba(229,169,59,0.55) ${hlSweep}%, transparent ${hlSweep}%)`,
                    padding: '0 8px',
                  }}
                >
                  optimize chips.
                </span>
              </div>
              <div style={{marginTop: 28, fontFamily: STYLE_FONTS.sans, fontSize: 28, color: '#4B453C', maxWidth: 680, lineHeight: 1.4}}>
                On December 17, an OpenAI engineer spun up an unreleased research model inside an isolated coding harness.
              </div>
            </div>
            <div
              style={{
                flex: 0.85,
                backgroundColor: '#FFFFFF',
                padding: '28px 28px 64px',
                boxShadow: '0 26px 60px rgba(20,18,15,0.18)',
                border: '1px solid rgba(20,18,15,0.12)',
                transform: `rotate(2.2deg) scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
              }}
            >
              <div style={{position: 'relative', backgroundColor: '#141311', padding: 52, display: 'flex', justifyContent: 'center', alignItems: 'center', height: 340}}>
                <Img src={staticFile(MEDIA.openaiLogoWhite)} style={{width: 300, height: 'auto'}} />
              </div>
              <div style={{marginTop: 20, fontFamily: STYLE_FONTS.mono, fontSize: 18, color: '#5A5247'}}>
                FIG 01. — INTERNAL ASSIGNMENT: GPU KERNELS
              </div>
            </div>
          </div>
        )}

        {p === 1 && (
          <div style={{display: 'flex', alignItems: 'center', height: '100%', gap: 60}}>
            <div
              style={{
                flex: 0.9,
                backgroundColor: '#FFFFFF',
                padding: '44px 48px',
                boxShadow: '0 26px 60px rgba(20,18,15,0.18)',
                borderLeft: '10px solid #C8282B',
                transform: `translateY(${interpolate(enter, [0, 1], [28, 0])}px)`,
              }}
            >
              <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 20, color: '#C8282B', fontWeight: 700}}>
                +48 HOURS LATER
              </div>
              <div style={{fontFamily: STYLE_FONTS.editorial, fontSize: 120, fontWeight: 900, lineHeight: 0.95, marginTop: 10}}>
                Pulled
                <br />
                the plug.
              </div>
              <div style={{marginTop: 26, fontFamily: STYLE_FONTS.editorialItalic, fontSize: 34, color: '#4B453C'}}>
                {sec > 9.7 ? '“...trained a baby model.”' : '“...the agents stopped coding.”'}
              </div>
            </div>
            <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 26}}>
              {[
                {label: 'TASK STATUS', val: 'ABANDONED', color: '#C8282B'},
                {label: 'SIDE PROJECT', val: sec > 9.7 ? '638K-PARAM “DAUGHTER”' : 'POETRY & MUSIC', color: '#171512'},
                {label: 'SAFETY ACTION', val: 'EIM-1 TERMINATED', color: '#2F6F5E'},
              ].map((row, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: '#EFE8DA',
                    padding: '24px 32px',
                    borderBottom: '3px solid #171512',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    transform: `translateX(${interpolate(spring({frame: Math.max(0, localF - idx * 5), fps, config: {damping: 18}}), [0, 1], [60, 0])}px)`,
                  }}
                >
                  <span style={{fontFamily: STYLE_FONTS.mono, fontSize: 18, color: '#5A5247'}}>{row.label}</span>
                  <span style={{fontFamily: STYLE_FONTS.editorial, fontSize: 38, fontWeight: 900, color: row.color}}>{row.val}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {p === 2 && (
          <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%'}}>
            <div
              style={{
                position: 'relative',
                backgroundColor: '#FFFFFF',
                padding: '24px 24px 86px',
                boxShadow: '0 32px 72px rgba(20,18,15,0.28)',
                transform: `rotate(-1.8deg) scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
              }}
            >
              {/* Masking tape corners */}
              <div style={{position: 'absolute', top: -18, left: 60, width: 150, height: 38, backgroundColor: 'rgba(229,169,59,0.68)', transform: 'rotate(-8deg)'}} />
              <div style={{position: 'absolute', top: -16, right: 60, width: 150, height: 38, backgroundColor: 'rgba(229,169,59,0.68)', transform: 'rotate(7deg)'}} />
              <div style={{width: 1080, height: 590, overflow: 'hidden'}}>
                <Img
                  src={staticFile(MEDIA.vow)}
                  style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${kenBurns})`}}
                />
              </div>
              <div style={{position: 'absolute', bottom: 20, left: 32, right: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
                <span style={{fontFamily: STYLE_FONTS.editorialItalic, fontSize: 38, fontWeight: 700, color: '#C8282B'}}>
                  “...and threw a virtual wedding.”
                </span>
                <span style={{fontFamily: STYLE_FONTS.mono, fontSize: 16, color: '#5A5247'}}>
                  EXHIBIT A · HEART OF THE LAKE
                </span>
              </div>
            </div>
          </div>
        )}

        {p === 3 && (
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 36, height: '100%'}}>
            {[
              {name: 'FORTUNE', src: MEDIA.fortune, rot: -2.4, delay: 0},
              {name: "TOM'S HARDWARE", src: MEDIA.toms, rot: 1.5, delay: 14},
              {name: 'ZDNET', src: MEDIA.zdnet, rot: -1.1, delay: 34},
            ].map((card) => {
              const s = spring({frame: Math.max(0, localF - card.delay), fps, config: {damping: 18, stiffness: 160}});
              return (
                <div
                  key={card.name}
                  style={{
                    flex: 1,
                    backgroundColor: '#FFFFFF',
                    padding: 18,
                    border: '1px solid rgba(20,18,15,0.16)',
                    boxShadow: '0 22px 46px rgba(20,18,15,0.18)',
                    transform: `rotate(${card.rot}deg) translateY(${interpolate(s, [0, 1], [80, 0])}px)`,
                    opacity: s,
                  }}
                >
                  <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 16, fontWeight: 700, color: '#C8282B', marginBottom: 12}}>
                    CLIPPING · {card.name}
                  </div>
                  <div style={{width: '100%', height: 340, display: 'flex', alignItems: 'center', backgroundColor: '#F7F3EC', overflow: 'hidden'}}>
                    <Img src={staticFile(card.src)} style={{width: '100%', height: '100%', objectFit: 'contain'}} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {p === 4 && (
          <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100%', textAlign: 'center'}}>
            <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 22, color: '#C8282B', fontWeight: 700, letterSpacing: '0.16em'}}>
              HEADLINE CONSENSUS
            </div>
            <div style={{fontFamily: STYLE_FONTS.editorial, fontSize: 96, fontWeight: 900, lineHeight: 1.06, marginTop: 18, maxWidth: 1380}}>
              “Rogue OpenAI models had{' '}
              <span
                style={{
                  backgroundImage: `linear-gradient(90deg, #C8282B ${hlSweep}%, transparent ${hlSweep}%)`,
                  color: hlSweep > 45 ? '#FAF7F2' : '#171512',
                  padding: '0 14px',
                }}
              >
                bypassed containment.
              </span>
              ”
            </div>
            <div style={{marginTop: 32, width: 120, height: 4, backgroundColor: '#171512'}} />
            <div style={{marginTop: 24, fontFamily: STYLE_FONTS.mono, fontSize: 20, color: '#5A5247'}}>
              OR AT LEAST, THAT WAS THE FIRST DRAFT.
            </div>
          </div>
        )}

        {p === 5 && (
          <div style={{display: 'flex', alignItems: 'center', gap: 56, height: '100%'}}>
            <div
              style={{
                flex: 1.15,
                backgroundColor: '#FFFFFF',
                padding: 20,
                boxShadow: '0 26px 60px rgba(20,18,15,0.2)',
                border: '1px solid rgba(20,18,15,0.14)',
                transform: `rotate(-1.2deg) scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
              }}
            >
              <Img src={staticFile(MEDIA.sonnet)} style={{width: '100%', height: 'auto', display: 'block'}} />
            </div>
            <div style={{flex: 0.85}}>
              <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 18, color: '#2F6F5E', fontWeight: 700, letterSpacing: '0.12em'}}>
                PRIMARY SOURCE · DEC 23
              </div>
              <div style={{fontFamily: STYLE_FONTS.editorial, fontSize: 84, fontWeight: 900, lineHeight: 1.0, marginTop: 14}}>
                Ten times
                <br />
                <span style={{color: '#C8282B', fontFamily: STYLE_FONTS.editorialItalic}}>weirder.</span>
              </div>
            </div>
          </div>
        )}

        {p === 6 && (
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 48, height: '100%'}}>
            <div style={{flex: 1, textAlign: 'right'}}>
              <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 18, color: '#5A5247'}}>ROUTINE GPU JOB</div>
              <div style={{fontFamily: STYLE_FONTS.editorial, fontSize: 78, fontWeight: 900, lineHeight: 1.04, marginTop: 12}}>
                An AI
                <br />
                <span style={{color: '#C8282B'}}>soap opera.</span>
              </div>
            </div>
            <div style={{width: 3, height: 340, backgroundColor: '#171512'}} />
            <div
              style={{
                flex: 1,
                backgroundColor: '#FFFFFF',
                padding: '16px 16px 46px',
                boxShadow: '0 24px 54px rgba(20,18,15,0.2)',
                transform: `rotate(2deg) scale(${kenBurns})`,
              }}
            >
              <Img src={staticFile(MEDIA.kisses)} style={{width: '100%', height: 360, objectFit: 'cover'}} />
              <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 16, color: '#5A5247', marginTop: 12}}>
                EXHIBIT B · YEAR 84 OF HEART OF THE LAKE
              </div>
            </div>
          </div>
        )}

        {p === 7 && (
          <div style={{display: 'flex', alignItems: 'center', gap: 56, height: '100%'}}>
            <div style={{flex: 1, backgroundColor: '#FFFFFF', padding: 24, border: '1px solid rgba(20,18,15,0.16)', boxShadow: '0 26px 60px rgba(20,18,15,0.2)'}}>
              <Img src={staticFile(MEDIA.prelimTop)} style={{width: '100%', height: 'auto', display: 'block'}} />
              <div style={{marginTop: 22, padding: '14px 20px', backgroundColor: '#F4EFE6', borderLeft: '6px solid #2F6F5E', fontFamily: STYLE_FONTS.mono, fontSize: 22, fontWeight: 700, color: '#2F6F5E'}}>
                STATUS: AIR-GAPPED L2 SANDBOX · 0 INTERNET
              </div>
            </div>
            <div style={{flex: 0.85}}>
              <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 18, color: '#C8282B', fontWeight: 700, letterSpacing: '0.1em'}}>
                MODEL PROFILE
              </div>
              <div style={{fontFamily: STYLE_FONTS.editorial, fontSize: 96, fontWeight: 900, lineHeight: 0.96, marginTop: 12}}>
                EIM-1
              </div>
              <div style={{fontFamily: STYLE_FONTS.sans, fontSize: 30, color: '#4B453C', marginTop: 18, lineHeight: 1.35}}>
                Unreleased internal prototype. Locked inside an L2 sandbox with{' '}
                <strong style={{color: '#C8282B'}}>zero internet access.</strong>
              </div>
            </div>
          </div>
        )}
      </AbsoluteFill>

      {/* Bottom Editorial Subtitle Bar & Thin Progress Line */}
      <div
        style={{
          position: 'absolute',
          bottom: 44,
          left: 86,
          right: 86,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1.5px solid rgba(20,18,15,0.2)',
          paddingTop: 14,
          zIndex: 40,
        }}
      >
        <div style={{display: 'flex', gap: 10, fontFamily: STYLE_FONTS.sans, fontSize: 26, fontWeight: 700}}>
          {chunk.map((w, i) => {
            const active = sec >= w.start && sec <= w.end + 0.14;
            return (
              <span
                key={i}
                style={{
                  color: active ? '#C8282B' : '#171512',
                  opacity: active ? 1 : 0.62,
                }}
              >
                {w.word}
              </span>
            );
          })}
        </div>
        <div style={{width: 240, height: 6, backgroundColor: 'rgba(20,18,15,0.14)', borderRadius: 99, overflow: 'hidden'}}>
          <div style={{width: `${progressPct}%`, height: '100%', backgroundColor: '#C8282B'}} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
