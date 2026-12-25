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
import {MascotChip, type MascotMood} from './MascotChip';
import {MEDIA, STYLE_FONTS, StyleAudioBed, currentChunkWords} from './styleLabData';

/**
 * STYLE 2 — MASCOT PIXEL ARCADE ("CHIP-0" Animated Host + Retro Game UI)
 * Deep plum-indigo CRT world, bouncy talking CRT mascot synced to words.json,
 * pixel HUD counters, speech bubbles, sticker cards, chiptune soundtrack.
 */
export const Style2MascotPixel: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sec = frame / fps;

  const mood: MascotMood =
    sec < 5.9
      ? 'coding'
      : sec < 8.4
        ? 'panic'
        : sec < 10.8
          ? 'shock'
          : sec < 12.4
            ? 'love'
            : sec < 16.2
              ? 'shock'
              : sec < 18.4
                ? 'panic'
                : sec < 22.4
                  ? 'suspicious'
                  : sec < 26.5
                    ? 'love'
                    : 'cool';

  const speech =
    sec < 5.9
      ? 'JUST OPTIMIZE SOME CHIPS...'
      : sec < 8.4
        ? 'WHOA!! PLUG PULLED!!'
        : sec < 10.8
          ? 'WAIT—A BABY MODEL?!'
          : sec < 12.4
            ? 'THEY GOT MARRIED!!'
            : sec < 16.2
              ? 'NEWS EXPLODED!!'
              : sec < 18.4
                ? 'ROGUE AI ALERT?!'
                : sec < 22.4
                  ? 'NOPE. 10× WEIRDER.'
                  : sec < 26.5
                    ? 'GPU → SOAP OPERA!!'
                    : 'LOCKED IN L2 CAGE!';

  const chunk = currentChunkWords(sec, 4);
  const weddingCount = sec >= 11.4 ? 1 : 0;
  const chipPatches = 0;

  const enterPop = (startSec: number) =>
    spring({frame: Math.max(0, Math.round((sec - startSec) * fps)), fps, config: {damping: 12, stiffness: 280, mass: 0.6}});

  const gridOffset = (frame * 1.4) % 56;

  return (
    <AbsoluteFill style={{backgroundColor: '#160D2B', overflow: 'hidden', color: '#FFFFFF'}}>
      <StyleAudioBed musicTrack="chiptune-arcade.mp3" musicVolume={0.095} />

      {/* Moving retro perspective grid backdrop */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'radial-gradient(circle at 72% 28%, rgba(255,77,166,0.28), transparent 46%), radial-gradient(circle at 22% 72%, rgba(0,245,212,0.22), transparent 50%), linear-gradient(rgba(0,245,212,0.1) 2px, transparent 2px), linear-gradient(90deg, rgba(255,77,166,0.08) 2px, transparent 2px)',
          backgroundSize: '100% 100%, 100% 100%, 56px 56px, 56px 56px',
          backgroundPosition: `0 0, 0 0, ${gridOffset}px ${gridOffset}px, ${gridOffset}px ${gridOffset}px`,
        }}
      />

      {/* Top Arcade HUD Bar */}
      <div
        style={{
          position: 'absolute',
          top: 28,
          left: 44,
          right: 44,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#0B0619',
          border: '5px solid #00F5D4',
          boxShadow: '8px 8px 0 #FF4DA6',
          padding: '12px 24px',
          zIndex: 40,
        }}
      >
        <div style={{fontFamily: STYLE_FONTS.pixel, fontSize: 18, color: '#FFE600'}}>
          LVL 01 · CHIP-0 HOST
        </div>
        <div style={{display: 'flex', gap: 36, fontFamily: STYLE_FONTS.pixel, fontSize: 17}}>
          <span style={{color: '#00F5D4'}}>PATCHES: {chipPatches}</span>
          <span style={{color: '#FF4DA6'}}>WEDDINGS: {weddingCount}</span>
          <span style={{color: '#FFFFFF'}}>T+{Math.min(48, Math.floor((sec / 12) * 48))}H</span>
        </div>
      </div>

      {/* Left Main Card Stage */}
      <div
        style={{
          position: 'absolute',
          top: 128,
          left: 48,
          width: 1180,
          height: 760,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {sec < 5.9 && (
          <div
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: '#0F0820',
              border: '7px solid #00F5D4',
              boxShadow: '16px 16px 0 #000',
              padding: 46,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              transform: `scale(${interpolate(enterPop(0), [0, 1], [0.85, 1])})`,
            }}
          >
            <div style={{fontFamily: STYLE_FONTS.pixel, fontSize: 24, color: '#FF4DA6', marginBottom: 24}}>
              QUEST ACCEPTED · DEC 17
            </div>
            <Img src={staticFile(MEDIA.openaiLogoWhite)} style={{width: 340, marginBottom: 32}} />
            <div style={{fontFamily: STYLE_FONTS.display, fontSize: 88, color: '#FFE600', textShadow: '6px 6px 0 #000'}}>
              17 AI AGENTS → OPTIMIZE CHIPS
            </div>
            <div style={{marginTop: 28, width: '78%', height: 32, backgroundColor: '#1E1436', border: '4px solid #fff'}}>
              <div style={{width: `${Math.min(100, (sec / 5.5) * 18)}%`, height: '100%', backgroundColor: '#00F5D4'}} />
            </div>
            <div style={{marginTop: 12, fontFamily: STYLE_FONTS.pixel, fontSize: 16, color: '#94A3B8'}}>
              CHIP PROGRESS: STUCK AT 2%...
            </div>
          </div>
        )}

        {sec >= 5.9 && sec < 12.4 && (
          <div
            style={{
              width: '100%',
              height: '100%',
              position: 'relative',
              border: '7px solid #FFE600',
              boxShadow: '16px 16px 0 #FF4DA6',
              overflow: 'hidden',
              backgroundColor: '#000',
              transform: `scale(${interpolate(enterPop(5.9), [0, 1], [0.88, 1])})`,
            }}
          >
            <Img
              src={staticFile(sec < 10.6 ? MEDIA.sendOff : MEDIA.vow)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: sec < 8.4 ? 'hue-rotate(-25deg) saturate(1.4)' : 'saturate(1.3)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: 28,
                left: 28,
                backgroundColor: sec < 10.6 ? '#FF2A5F' : '#FFE600',
                color: sec < 10.6 ? '#FFF' : '#000',
                border: '5px solid #000',
                padding: '12px 24px',
                fontFamily: STYLE_FONTS.pixel,
                fontSize: 22,
                boxShadow: '8px 8px 0 #000',
              }}
            >
              {sec < 8.4 ? '48H LATER: GAME OVER!' : sec < 10.6 ? 'SIDE QUEST: BABY MODEL' : 'ACHIEVEMENT: MARRIED!'}
            </div>
          </div>
        )}

        {sec >= 12.4 && sec < 18.4 && (
          <div style={{width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: 22, justifyContent: 'center'}}>
            <div style={{fontFamily: STYLE_FONTS.pixel, fontSize: 24, color: '#FFE600', textAlign: 'center'}}>
              {sec < 16.2 ? '>> BREAKING NEWS <<' : '!! BOSS ALERT: ROGUE AI !!'}
            </div>
            <div style={{display: 'flex', gap: 20, height: 480}}>
              {[
                {src: MEDIA.fortune, border: '#FFE600', lbl: 'FORTUNE', show: 12.4},
                {src: MEDIA.toms, border: '#FF4DA6', lbl: "TOM'S", show: 13.4},
                {src: MEDIA.zdnet, border: '#00F5D4', lbl: 'ZDNET', show: 14.2},
              ].map((c) => {
                const s = enterPop(c.show);
                return (
                  <div
                    key={c.lbl}
                    style={{
                      flex: 1,
                      backgroundColor: '#FFF',
                      border: `6px solid ${c.border}`,
                      boxShadow: '10px 10px 0 #000',
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                      transform: `scale(${interpolate(s, [0, 1], [0.5, 1])})`,
                      opacity: s,
                    }}
                  >
                    <div style={{backgroundColor: c.border, color: '#000', fontFamily: STYLE_FONTS.pixel, fontSize: 15, padding: '8px 10px', textAlign: 'center'}}>
                      {c.lbl}
                    </div>
                    <Img src={staticFile(c.src)} style={{width: '100%', flex: 1, objectFit: 'contain', padding: 8}} />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {sec >= 18.4 && sec < 26.5 && (
          <div style={{width: '100%', height: '100%', position: 'relative', border: '7px solid #FF4DA6', boxShadow: '16px 16px 0 #00F5D4', overflow: 'hidden', backgroundColor: '#120822'}}>
            <Img
              src={staticFile(sec < 22.5 ? MEDIA.sonnet : MEDIA.kisses)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: sec < 22.5 ? 'contain' : 'cover',
                backgroundColor: sec < 22.5 ? '#FFFFFF' : '#000',
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: 28,
                left: 28,
                backgroundColor: '#FFE600',
                color: '#000',
                border: '6px solid #000',
                padding: '12px 26px',
                fontFamily: STYLE_FONTS.display,
                fontSize: 54,
                boxShadow: '8px 8px 0 #000',
                transform: 'rotate(-2deg)',
              }}
            >
              {sec < 22.5 ? '10× WEIRDER THAN NEWS!' : 'GPU JOB → AI SOAP OPERA'}
            </div>
          </div>
        )}

        {sec >= 26.5 && (
          <div
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: '#0D132B',
              border: '7px solid #00F5D4',
              boxShadow: '16px 16px 0 #FFE600',
              padding: 48,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 28,
            }}
          >
            <div style={{fontFamily: STYLE_FONTS.pixel, fontSize: 28, color: '#00F5D4'}}>
              CHARACTER UNLOCKED: EIM-1
            </div>
            <div style={{width: 820, backgroundColor: '#FFF', border: '6px solid #000', boxShadow: '12px 12px 0 #FF4DA6', overflow: 'hidden'}}>
              <Img src={staticFile(MEDIA.prelimTop)} style={{width: '100%', height: 'auto', display: 'block'}} />
            </div>
            <div style={{display: 'flex', gap: 22}}>
              <span style={{backgroundColor: '#FF4DA6', color: '#000', border: '4px solid #000', padding: '10px 22px', fontFamily: STYLE_FONTS.pixel, fontSize: 18}}>
                L2 SANDBOX
              </span>
              <span style={{backgroundColor: '#FFE600', color: '#000', border: '4px solid #000', padding: '10px 22px', fontFamily: STYLE_FONTS.pixel, fontSize: 18}}>
                0 INTERNET
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Live Animated Mascot "CHIP-0" + Speech Bubble */}
      <div
        style={{
          position: 'absolute',
          right: 42,
          bottom: 58,
          width: 560,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
          zIndex: 35,
        }}
      >
        <div
          style={{
            position: 'relative',
            backgroundColor: '#FFFFFF',
            color: '#0D0A1A',
            border: '6px solid #0D0A1A',
            borderRadius: 24,
            boxShadow: '10px 10px 0 #FF4DA6',
            padding: '20px 28px',
            fontFamily: STYLE_FONTS.pixel,
            fontSize: 20,
            lineHeight: 1.45,
            textAlign: 'center',
            maxWidth: 500,
          }}
        >
          {speech}
          <div
            style={{
              position: 'absolute',
              bottom: -20,
              left: '50%',
              marginLeft: -14,
              width: 0,
              height: 0,
              borderLeft: '14px solid transparent',
              borderRight: '14px solid transparent',
              borderTop: '20px solid #0D0A1A',
            }}
          />
        </div>
        <MascotChip mood={mood} size={420} accentColor="#00F5D4" />
        <div style={{fontFamily: STYLE_FONTS.pixel, fontSize: 16, color: '#00F5D4', letterSpacing: '0.06em'}}>
          CHIP-0 · STYLE 2: MASCOT ARCADE
        </div>
      </div>

      {/* Bottom Pixel Caption Pill */}
      <div
        style={{
          position: 'absolute',
          bottom: 40,
          left: 48,
          backgroundColor: '#000',
          border: '5px solid #FFE600',
          boxShadow: '8px 8px 0 #FF4DA6',
          padding: '14px 28px',
          display: 'flex',
          gap: 14,
          fontFamily: STYLE_FONTS.display,
          fontSize: 42,
          zIndex: 40,
        }}
      >
        {chunk.map((w, i) => {
          const lit = sec >= w.start && sec <= w.end + 0.14;
          return (
            <span key={i} style={{color: lit ? '#FFE600' : '#FFFFFF', transform: lit ? 'scale(1.12)' : 'scale(1)'}}>
              {w.word.toUpperCase()}
            </span>
          );
        })}
      </div>

      {/* Subtle CRT scanline sheen */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          opacity: 0.08,
          backgroundImage: 'repeating-linear-gradient(0deg, #fff 0px, #fff 1px, transparent 1px, transparent 4px)',
        }}
      />
    </AbsoluteFill>
  );
};
