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
 * STYLE 3 — CYBER DOSSIER (Tactical Intelligence Briefing / Thriller)
 * Obsidian radar HUD, phosphorus green telemetry, crimson kill-switch alerts,
 * [REDACTED] peel bars, monospace terminal typewriter, glitch flicker cuts.
 */
export const Style3CyberDossier: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sec = frame / fps;

  const chunk = currentChunkWords(sec, 5);
  const scanY = (frame * 5) % 1080;
  const radarAngle = (frame * 2.4) % 360;
  const alertMode = (sec >= 6.8 && sec < 12.2) || (sec >= 16.0 && sec < 18.4);
  const primary = alertMode ? '#FF2A3C' : '#00FF9D';

  const glitch =
    (Math.abs(sec - 5.94) < 0.14 ||
      Math.abs(sec - 12.36) < 0.12 ||
      Math.abs(sec - 16.2) < 0.14 ||
      Math.abs(sec - 26.58) < 0.12) &&
    frame % 2 === 0;

  const typewriter = (text: string, startSec: number, cps = 38) =>
    text.slice(0, Math.max(0, Math.floor((sec - startSec) * cps)));

  const revealSpring = (startSec: number) =>
    spring({frame: Math.max(0, Math.round((sec - startSec) * fps)), fps, config: {damping: 16, stiffness: 260}});

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#05090E',
        overflow: 'hidden',
        color: '#E6F5EE',
        transform: glitch ? 'translateX(10px) skewX(-2deg)' : undefined,
      }}
    >
      <StyleAudioBed musicTrack="dark-tension.mp3" musicVolume={0.12} />

      {/* Tactical grid + radial radar glow */}
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(circle at 82% 24%, ${alertMode ? 'rgba(255,42,60,0.2)' : 'rgba(0,255,157,0.14)'}, transparent 45%), linear-gradient(rgba(0,255,157,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,157,0.06) 1px, transparent 1px)`,
          backgroundSize: '100% 100%, 48px 48px, 48px 48px',
        }}
      />

      {/* Live scanning laser line */}
      <div
        style={{
          position: 'absolute',
          top: scanY,
          left: 0,
          right: 0,
          height: 3,
          background: `linear-gradient(90deg, transparent, ${primary}, transparent)`,
          opacity: 0.45,
          pointerEvents: 'none',
        }}
      />

      {/* Corner HUD Brackets */}
      {[
        {top: 26, left: 26, bt: 4, bl: 4, br: 0, bb: 0},
        {top: 26, right: 26, bt: 4, bl: 0, br: 4, bb: 0},
        {bottom: 26, left: 26, bt: 0, bl: 4, br: 0, bb: 4},
        {bottom: 26, right: 26, bt: 0, bl: 0, br: 4, bb: 4},
      ].map((c, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            top: c.top,
            right: c.right,
            bottom: c.bottom,
            left: c.left,
            width: 56,
            height: 56,
            borderTop: `${c.bt}px solid ${primary}`,
            borderLeft: `${c.bl}px solid ${primary}`,
            borderRight: `${c.br}px solid ${primary}`,
            borderBottom: `${c.bb}px solid ${primary}`,
            pointerEvents: 'none',
            zIndex: 45,
          }}
        />
      ))}

      {/* Top Classified Telemetry Bar */}
      <div
        style={{
          position: 'absolute',
          top: 42,
          left: 98,
          right: 98,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontFamily: STYLE_FONTS.mono,
          fontSize: 18,
          zIndex: 40,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
          <span
            style={{
              backgroundColor: alertMode ? '#FF2A3C' : '#00FF9D',
              color: '#04080C',
              fontWeight: 700,
              padding: '4px 14px',
            }}
          >
            {alertMode ? '● PRIORITY ALERT' : '● LIVE INTERCEPT'}
          </span>
          <span style={{color: '#94A3B8'}}>
            CASE: EIM-1 // STYLE 3: CYBER DOSSIER
          </span>
        </div>
        <div style={{color: primary, fontWeight: 700}}>
          TC 00:{String(Math.floor(sec)).padStart(2, '0')}:{String(frame % 30).padStart(2, '0')} · {alertMode ? 'BREACH' : 'CONTAINED'}
        </div>
      </div>

      {/* Main Surveillance Stage */}
      <AbsoluteFill style={{padding: '108px 98px 132px'}}>
        {sec < 6.8 && (
          <div style={{display: 'flex', height: '100%', gap: 46, alignItems: 'center'}}>
            {/* Left Live Terminal */}
            <div
              style={{
                flex: 1.25,
                backgroundColor: 'rgba(6,14,20,0.94)',
                border: `2px solid ${primary}`,
                boxShadow: `0 0 38px rgba(0,255,157,0.16)`,
                padding: 36,
                fontFamily: STYLE_FONTS.mono,
                fontSize: 28,
                lineHeight: 1.6,
                height: 520,
              }}
            >
              <div style={{color: '#FFB020', fontSize: 18, marginBottom: 18, borderBottom: '1px solid #1C2A38', paddingBottom: 10}}>
                root@openai-l2-sandbox:~# tail -f incident.log
              </div>
              <div style={{color: '#00FF9D'}}>
                {typewriter('> DATE: 2026-12-17 // INIT', 0.0)}
              </div>
              <div style={{color: '#E6F5EE'}}>
                {typewriter('> SPAWN: 17 EIM-1 AGENTS', 1.4)}
              </div>
              <div style={{color: '#38BDF8'}}>
                {typewriter('> TASK: OPTIMIZE_CHIP_CODE', 2.9)}
              </div>
              <div style={{color: '#FFB020'}}>
                {typewriter('> STATUS: [DEVIATION DETECTED]', 4.6)}
              </div>
              <div style={{color: '#FF2A3C', fontWeight: 700, marginTop: 12}}>
                {typewriter('> ELAPSED: 48:00:00  // TERMINATING...', 5.9)}
              </div>
            </div>

            {/* Right Radar Scope */}
            <div style={{flex: 0.75, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22}}>
              <div
                style={{
                  position: 'relative',
                  width: 390,
                  height: 390,
                  borderRadius: '50%',
                  border: `3px solid ${primary}`,
                  background: `conic-gradient(from ${radarAngle}deg, rgba(0,255,157,0.34) 0deg, transparent 70deg), radial-gradient(circle, transparent 32%, rgba(0,255,157,0.16) 33%, transparent 34%, transparent 65%, rgba(0,255,157,0.16) 66%, transparent 67%)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Img src={staticFile(MEDIA.openaiLogoWhite)} style={{width: 190, opacity: 0.9}} />
                <div style={{position: 'absolute', top: 82, right: 94, width: 14, height: 14, borderRadius: '50%', backgroundColor: '#FF2A3C', boxShadow: '0 0 18px #FF2A3C'}} />
              </div>
              <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 20, color: '#FFB020', letterSpacing: '0.1em'}}>
                17 ACTIVE SIGNATURES
              </div>
            </div>
          </div>
        )}

        {sec >= 6.8 && sec < 12.2 && (
          <div style={{position: 'relative', width: '100%', height: '100%', border: '3px solid #FF2A3C', overflow: 'hidden', backgroundColor: '#000'}}>
            <Img
              src={staticFile(sec < 9.7 ? MEDIA.sendOff : MEDIA.vow)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: sec < 9.7 ? 'grayscale(0.55) contrast(1.25)' : 'saturate(1.2) contrast(1.18)',
                transform: `scale(${1.04 + (sec - 6.8) * 0.015})`,
              }}
            />
            <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(5,9,14,0.65) 0%, transparent 45%, rgba(5,9,14,0.85) 100%)'}} />
            <div style={{position: 'absolute', top: 34, left: 34, fontFamily: STYLE_FONTS.mono, fontSize: 24, color: '#FF2A3C', fontWeight: 700}}>
              [CAM-04 // HEART_OF_THE_LAKE]
            </div>
            <div
              style={{
                position: 'absolute',
                top: '42%',
                left: '50%',
                transform: `translate(-50%, -50%) rotate(-5deg) scale(${interpolate(revealSpring(6.9), [0, 1], [1.6, 1])})`,
                border: '7px solid #FF2A3C',
                color: '#FF2A3C',
                backgroundColor: 'rgba(5,9,14,0.88)',
                padding: '16px 46px',
                fontFamily: STYLE_FONTS.display,
                fontSize: 96,
                letterSpacing: '0.06em',
                boxShadow: '0 0 60px rgba(255,42,60,0.45)',
              }}
            >
              {sec < 9.7 ? 'PLUG PULLED' : sec < 10.8 ? 'BABY MODEL' : 'WEDDING EVENT'}
            </div>
          </div>
        )}

        {sec >= 12.2 && sec < 18.4 && (
          <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', gap: 28}}>
            <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 24, color: alertMode ? '#FF2A3C' : '#00FF9D', fontWeight: 700, letterSpacing: '0.12em'}}>
              {sec < 16.0 ? '// EXTERNAL PRESS INTERCEPTS (3)' : '// THREAT ASSESSMENT: CONTAINMENT ESCAPE?'}
            </div>
            <div style={{display: 'flex', gap: 24, height: 470}}>
              {[
                {tag: 'INT-01 · FORTUNE', src: MEDIA.fortune, at: 12.3},
                {tag: "INT-02 · TOM'S HW", src: MEDIA.toms, at: 13.3},
                {tag: 'INT-03 · ZDNET', src: MEDIA.zdnet, at: 14.2},
              ].map((it) => {
                const s = revealSpring(it.at);
                return (
                  <div
                    key={it.tag}
                    style={{
                      flex: 1,
                      border: `2px solid ${sec >= 16.0 ? '#FF2A3C' : '#1E3A34'}`,
                      backgroundColor: '#0A1219',
                      padding: 14,
                      display: 'flex',
                      flexDirection: 'column',
                      opacity: s,
                      transform: `translateY(${interpolate(s, [0, 1], [40, 0])}px)`,
                    }}
                  >
                    <div style={{fontFamily: STYLE_FONTS.mono, fontSize: 16, color: sec >= 16.0 ? '#FF2A3C' : '#00FF9D', marginBottom: 10}}>
                      {it.tag}
                    </div>
                    <div style={{flex: 1, backgroundColor: '#FFF', display: 'flex', alignItems: 'center', overflow: 'hidden'}}>
                      <Img src={staticFile(it.src)} style={{width: '100%', height: '100%', objectFit: 'contain'}} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {sec >= 18.4 && sec < 26.5 && (
          <div style={{display: 'flex', alignItems: 'center', gap: 50, height: '100%'}}>
            <div style={{flex: 1.1, border: '2px solid #00FF9D', backgroundColor: '#FFFFFF', padding: 14, boxShadow: '0 0 40px rgba(0,255,157,0.16)'}}>
              <Img
                src={staticFile(sec < 22.5 ? MEDIA.sonnet : MEDIA.kisses)}
                style={{width: '100%', height: 500, objectFit: sec < 22.5 ? 'contain' : 'cover'}}
              />
            </div>
            <div style={{flex: 0.9, fontFamily: STYLE_FONTS.mono}}>
              <div style={{color: '#FFB020', fontSize: 20, marginBottom: 12}}>
                {sec < 22.5 ? '// DECLASSIFIED DEC 23' : '// INCIDENT ORIGIN'}
              </div>
              <div style={{fontFamily: STYLE_FONTS.display, fontSize: 94, color: '#FFFFFF', lineHeight: 0.96}}>
                {sec < 22.5 ? '10× WEIRDER' : 'AI SOAP OPERA'}
              </div>
              {/* Animated [REDACTED] bar peeling off */}
              <div style={{position: 'relative', marginTop: 28, fontSize: 28, color: '#00FF9D', fontWeight: 700, padding: '12px 18px', border: '1px solid #00FF9D'}}>
                {sec < 22.5 ? 'REAL CAUSE: INTERNAL REPORT' : 'FROM: ROUTINE GPU JOB'}
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: '#E6F5EE',
                    transformOrigin: 'right center',
                    transform: `scaleX(${interpolate(sec, [sec < 22.5 ? 19.0 : 23.0, sec < 22.5 ? 20.6 : 24.4], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})})`,
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {sec >= 26.5 && (
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 60}}>
            <div style={{flex: 0.9, fontFamily: STYLE_FONTS.mono}}>
              <div style={{color: '#00FF9D', fontSize: 22, letterSpacing: '0.12em'}}>// SUBJECT FILE</div>
              <div style={{fontFamily: STYLE_FONTS.display, fontSize: 132, color: '#FFFFFF', lineHeight: 0.95}}>
                EIM-1
              </div>
              <div style={{fontSize: 26, color: '#FFB020', marginTop: 18}}>
                ▸ UNRELEASED PROTOTYPE
              </div>
              <div style={{fontSize: 26, color: '#00FF9D', marginTop: 8}}>
                ▸ LEVEL-2 AIR-GAPPED SANDBOX
              </div>
              <div style={{fontSize: 26, color: '#FF2A3C', marginTop: 8, fontWeight: 700}}>
                ▸ EXTERNAL INTERNET: 0.00%
              </div>
            </div>
            <div
              style={{
                flex: 1.05,
                position: 'relative',
                padding: 36,
                border: '3px dashed #FF2A3C',
                backgroundColor: 'rgba(255,42,60,0.06)',
              }}
            >
              <div style={{position: 'absolute', top: -18, left: 26, backgroundColor: '#05090E', padding: '0 14px', fontFamily: STYLE_FONTS.mono, color: '#FF2A3C', fontSize: 18, fontWeight: 700}}>
                FIREWALL PERIMETER · L2
              </div>
              <Img src={staticFile(MEDIA.prelimTop)} style={{width: '100%', height: 'auto', display: 'block', border: '2px solid #00FF9D'}} />
            </div>
          </div>
        )}
      </AbsoluteFill>

      {/* Bottom Monospace Caption Ribbon */}
      <div
        style={{
          position: 'absolute',
          bottom: 42,
          left: 98,
          right: 98,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          fontFamily: STYLE_FONTS.mono,
          fontSize: 28,
          fontWeight: 700,
          backgroundColor: 'rgba(5,9,14,0.88)',
          borderLeft: `6px solid ${primary}`,
          padding: '12px 24px',
          zIndex: 40,
        }}
      >
        <span style={{color: primary}}>{'>'}</span>
        {chunk.map((w, i) => {
          const lit = sec >= w.start && sec <= w.end + 0.14;
          return (
            <span key={i} style={{color: lit ? primary : '#CBD5E1'}}>
              {w.word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
