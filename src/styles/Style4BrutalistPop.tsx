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
 * STYLE 4 — BRUTALIST POP (Bright Swiss Poster × Kinetic Energy)
 * Zero dark slop! Explosive color-flipping full-bleed canvases (Lemon, Coral,
 * Ultramarine, Ivory), halftone dots, thick 8px black borders, giant word slams.
 */
export const Style4BrutalistPop: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sec = frame / fps;

  const chunk = currentChunkWords(sec, 3);

  const stage =
    sec < 5.8
      ? 0
      : sec < 9.6
        ? 1
        : sec < 12.25
          ? 2
          : sec < 16.0
            ? 3
            : sec < 18.4
              ? 4
              : sec < 22.4
                ? 5
                : sec < 26.5
                  ? 6
                  : 7;

  const bgs = [
    '#FFE600', // 0 electric lemon
    '#FF3B6B', // 1 hot coral
    '#1D4ED8', // 2 ultramarine
    '#FAF8F2', // 3 paper white
    '#0A0A0A', // 4 stark black
    '#00E5A3', // 5 electric mint
    '#FF6B00', // 6 hyper orange
    '#FFE600', // 7 lemon loop
  ];
  const bg = bgs[stage];
  const isDarkBg = stage === 1 || stage === 2 || stage === 4;
  const fg = isDarkBg ? '#FAF8F2' : '#0A0A0A';

  const phaseStarts = [0, 5.8, 9.6, 12.25, 16.0, 18.4, 22.4, 26.5];
  const localF = Math.max(0, Math.round((sec - phaseStarts[stage]) * fps));
  const slam = spring({frame: localF, fps, config: {damping: 12, stiffness: 320, mass: 0.55}});

  return (
    <AbsoluteFill style={{backgroundColor: bg, overflow: 'hidden', color: fg}}>
      <StyleAudioBed musicTrack="funk-bounce.mp3" musicVolume={0.115} />

      {/* Bold halftone dot pattern */}
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(${isDarkBg ? 'rgba(255,255,255,0.16)' : 'rgba(10,10,10,0.12)'} 3px, transparent 3px)`,
          backgroundSize: '34px 34px',
        }}
      />

      {/* Giant rotating geometric background sticker */}
      <div
        style={{
          position: 'absolute',
          right: -120,
          top: -120,
          width: 480,
          height: 480,
          borderRadius: stage % 2 === 0 ? '50%' : 48,
          border: `10px solid ${isDarkBg ? '#FFE600' : '#0A0A0A'}`,
          transform: `rotate(${frame * 0.6}deg)`,
          opacity: 0.25,
          pointerEvents: 'none',
        }}
      />

      {/* Top Swiss Poster Badge */}
      <div
        style={{
          position: 'absolute',
          top: 32,
          left: 44,
          right: 44,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          zIndex: 40,
        }}
      >
        <div
          style={{
            backgroundColor: '#0A0A0A',
            color: '#FFE600',
            border: '5px solid #0A0A0A',
            boxShadow: '7px 7px 0 #FF3B6B',
            padding: '8px 22px',
            fontFamily: STYLE_FONTS.poster,
            fontSize: 22,
            fontWeight: 800,
          }}
        >
          STYLE 04 / BRUTALIST POP
        </div>
        <div
          style={{
            backgroundColor: '#FAF8F2',
            color: '#0A0A0A',
            border: '5px solid #0A0A0A',
            boxShadow: '7px 7px 0 #0A0A0A',
            padding: '8px 20px',
            fontFamily: STYLE_FONTS.mono,
            fontSize: 20,
            fontWeight: 700,
          }}
        >
          DEC 17 · EIM-1
        </div>
      </div>

      {/* Main Kinetic Poster Canvas */}
      <AbsoluteFill style={{padding: '116px 68px 158px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        {stage === 0 && (
          <div style={{display: 'flex', width: '100%', alignItems: 'center', gap: 56}}>
            <div style={{flex: 1.2, transform: `scale(${interpolate(slam, [0, 1], [1.18, 1])})`}}>
              <div style={{fontFamily: STYLE_FONTS.display, fontSize: 162, lineHeight: 0.88, color: '#0A0A0A'}}>
                17 BOTS.
                <br />
                <span style={{backgroundColor: '#FF3B6B', color: '#FFF', padding: '0 22px', border: '7px solid #0A0A0A', boxShadow: '12px 12px 0 #0A0A0A', display: 'inline-block', marginTop: 14, transform: 'rotate(-2deg)'}}>
                  1 JOB.
                </span>
              </div>
              <div style={{fontFamily: STYLE_FONTS.poster, fontSize: 44, fontWeight: 800, marginTop: 32, color: '#0A0A0A'}}>
                OPTIMIZE CHIP SOFTWARE →
              </div>
            </div>
            <div
              style={{
                flex: 0.8,
                backgroundColor: '#0A0A0A',
                border: '8px solid #0A0A0A',
                boxShadow: '18px 18px 0 #FF3B6B',
                padding: 58,
                transform: 'rotate(3deg)',
                display: 'flex',
                justifyContent: 'center',
              }}
            >
              <Img src={staticFile(MEDIA.openaiLogoWhite)} style={{width: 340}} />
            </div>
          </div>
        )}

        {stage === 1 && (
          <div style={{textAlign: 'center', transform: `rotate(-2deg) scale(${interpolate(slam, [0, 1], [1.28, 1])})`}}>
            <div style={{display: 'inline-block', backgroundColor: '#FFE600', color: '#0A0A0A', border: '7px solid #0A0A0A', boxShadow: '12px 12px 0 #0A0A0A', padding: '12px 34px', fontFamily: STYLE_FONTS.poster, fontSize: 38, fontWeight: 800}}>
              48 HOURS LATER
            </div>
            <div style={{fontFamily: STYLE_FONTS.display, fontSize: 196, lineHeight: 0.86, color: '#FFFFFF', WebkitTextStroke: '10px #0A0A0A', paintOrder: 'stroke fill', marginTop: 22}}>
              PULLED
              <br />
              THE PLUG.
            </div>
          </div>
        )}

        {stage === 2 && (
          <div style={{display: 'flex', width: '100%', alignItems: 'center', gap: 48}}>
            <div
              style={{
                flex: 1.15,
                border: '9px solid #0A0A0A',
                boxShadow: '18px 18px 0 #FFE600',
                overflow: 'hidden',
                height: 570,
                backgroundColor: '#000',
                transform: `rotate(-2.2deg) scale(${interpolate(slam, [0, 1], [0.85, 1])})`,
              }}
            >
              <Img src={staticFile(MEDIA.vow)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            </div>
            <div style={{flex: 0.85}}>
              <div style={{fontFamily: STYLE_FONTS.display, fontSize: 118, lineHeight: 0.9, color: '#FFE600', WebkitTextStroke: '8px #0A0A0A', paintOrder: 'stroke fill'}}>
                BABY MODEL.
                <br />
                <span style={{color: '#FFFFFF'}}>VIRTUAL</span>
                <br />
                <span style={{color: '#FF3B6B'}}>WEDDING.</span>
              </div>
            </div>
          </div>
        )}

        {stage === 3 && (
          <div style={{display: 'flex', gap: 28, width: '100%', height: 500, alignItems: 'stretch'}}>
            {[
              {name: 'FORTUNE', src: MEDIA.fortune, bgc: '#FFE600', rot: -2},
              {name: "TOM'S", src: MEDIA.toms, bgc: '#FF3B6B', rot: 2},
              {name: 'ZDNET', src: MEDIA.zdnet, bgc: '#00E5A3', rot: -1.5},
            ].map((c, idx) => {
              const s = spring({frame: Math.max(0, localF - idx * 14), fps, config: {damping: 12, stiffness: 280}});
              return (
                <div
                  key={c.name}
                  style={{
                    flex: 1,
                    backgroundColor: '#FFFFFF',
                    border: '7px solid #0A0A0A',
                    boxShadow: `12px 12px 0 ${c.bgc}`,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    transform: `rotate(${c.rot}deg) translateY(${interpolate(s, [0, 1], [120, 0])}px)`,
                  }}
                >
                  <div style={{backgroundColor: c.bgc, borderBottom: '6px solid #0A0A0A', padding: '12px 18px', fontFamily: STYLE_FONTS.poster, fontSize: 28, fontWeight: 800, color: '#0A0A0A'}}>
                    {c.name}
                  </div>
                  <Img src={staticFile(c.src)} style={{width: '100%', flex: 1, objectFit: 'contain', padding: 12}} />
                </div>
              );
            })}
          </div>
        )}

        {stage === 4 && (
          <div style={{textAlign: 'center', transform: `scale(${interpolate(slam, [0, 1], [1.24, 1])})`}}>
            <div style={{fontFamily: STYLE_FONTS.display, fontSize: 174, color: '#FF3B6B', lineHeight: 0.88}}>
              “ROGUE AI”
            </div>
            <div style={{marginTop: 22, display: 'inline-block', backgroundColor: '#FFE600', color: '#0A0A0A', border: '6px solid #0A0A0A', padding: '12px 36px', fontFamily: STYLE_FONTS.poster, fontSize: 44, fontWeight: 800, transform: 'rotate(2deg)'}}>
              BYPASSED CONTAINMENT?!
            </div>
          </div>
        )}

        {stage === 5 && (
          <div style={{display: 'flex', width: '100%', alignItems: 'center', gap: 50}}>
            <div style={{flex: 0.9, fontFamily: STYLE_FONTS.display, fontSize: 148, lineHeight: 0.88, color: '#0A0A0A'}}>
              NOPE.
              <br />
              <span style={{color: '#1D4ED8'}}>10×</span>
              <br />
              WEIRDER.
            </div>
            <div style={{flex: 1.1, backgroundColor: '#FFF', border: '8px solid #0A0A0A', boxShadow: '16px 16px 0 #0A0A0A', transform: 'rotate(2deg)', overflow: 'hidden'}}>
              <Img src={staticFile(MEDIA.sonnet)} style={{width: '100%', height: 'auto', display: 'block'}} />
            </div>
          </div>
        )}

        {stage === 6 && (
          <div style={{display: 'flex', width: '100%', alignItems: 'center', gap: 48}}>
            <div style={{flex: 1.1, border: '8px solid #0A0A0A', boxShadow: '16px 16px 0 #0A0A0A', overflow: 'hidden', height: 540, transform: 'rotate(-2deg)'}}>
              <Img src={staticFile(MEDIA.kisses)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            </div>
            <div style={{flex: 0.9, fontFamily: STYLE_FONTS.display, fontSize: 128, lineHeight: 0.9, color: '#FFFFFF', WebkitTextStroke: '8px #0A0A0A', paintOrder: 'stroke fill'}}>
              AI
              <br />
              <span style={{color: '#FFE600'}}>SOAP</span>
              <br />
              OPERA.
            </div>
          </div>
        )}

        {stage === 7 && (
          <div style={{display: 'flex', width: '100%', alignItems: 'center', gap: 50}}>
            <div style={{flex: 1.05, backgroundColor: '#FFFFFF', border: '8px solid #0A0A0A', boxShadow: '16px 16px 0 #1D4ED8', overflow: 'hidden', transform: 'rotate(-1.5deg)'}}>
              <Img src={staticFile(MEDIA.prelimTop)} style={{width: '100%', height: 'auto', display: 'block'}} />
            </div>
            <div style={{flex: 0.95}}>
              <div style={{fontFamily: STYLE_FONTS.display, fontSize: 138, lineHeight: 0.9, color: '#0A0A0A'}}>
                EIM-1
              </div>
              <div style={{marginTop: 18, display: 'inline-block', backgroundColor: '#FF3B6B', color: '#FFF', border: '6px solid #0A0A0A', boxShadow: '8px 8px 0 #0A0A0A', padding: '10px 26px', fontFamily: STYLE_FONTS.poster, fontSize: 34, fontWeight: 800, transform: 'rotate(-2deg)'}}>
                L2 SANDBOX · 0 INTERNET
              </div>
            </div>
          </div>
        )}
      </AbsoluteFill>

      {/* Explosive Center-Bottom Word-Pop Caption Sticker */}
      <div
        style={{
          position: 'absolute',
          bottom: 34,
          left: '50%',
          transform: 'translateX(-50%) rotate(-1.2deg)',
          backgroundColor: '#0A0A0A',
          border: '6px solid #0A0A0A',
          boxShadow: '10px 10px 0 #FF3B6B',
          padding: '12px 40px',
          display: 'flex',
          gap: 28,
          fontFamily: STYLE_FONTS.display,
          fontSize: 52,
          zIndex: 45,
          whiteSpace: 'nowrap',
        }}
      >
        {chunk.map((w, i) => {
          const lit = sec >= w.start && sec <= w.end + 0.16;
          return (
            <span
              key={i}
              style={{
                color: lit ? '#FFE600' : '#FAF8F2',
                transform: lit ? 'scale(1.12) rotate(-1.5deg)' : 'scale(1)',
                display: 'inline-block',
                padding: '0 4px',
              }}
            >
              {w.word.toUpperCase()}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
