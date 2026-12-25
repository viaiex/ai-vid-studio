import React from 'react';
import {
  type CalculateMetadataFunction,
  Composition,
  staticFile,
} from 'remotion';
import {EpisodeVideo, type EpisodeVideoProps} from './EpisodeVideo';
import {STYLE_DURATION_FRAMES, STYLE_FPS} from './styles/styleLabData';
import {Style1PaperNoir} from './styles/Style1PaperNoir';
import {Style2MascotPixel} from './styles/Style2MascotPixel';
import {Style3CyberDossier} from './styles/Style3CyberDossier';
import {Style4BrutalistPop} from './styles/Style4BrutalistPop';
import {Style5SakuraCyber} from './styles/Style5SakuraCyber';
import {
  EpisodeSchema,
  TimingFileSchema,
  WordsFileSchema,
  estimateTimingFromEpisode,
  estimateWordsFromTiming,
} from './schema/episode';

async function fetchOptionalJson(url: string): Promise<unknown | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

const calculateMetadata: CalculateMetadataFunction<EpisodeVideoProps> = async ({
  props,
}) => {
  const slug = props.episodeSlug || 'cursor-pilot';

  const episodeRes = await fetch(staticFile(`episodes/${slug}/episode.json`));
  if (!episodeRes.ok) {
    throw new Error(
      `Could not load public/episodes/${slug}/episode.json (HTTP ${episodeRes.status})`
    );
  }
  const episode = EpisodeSchema.parse(await episodeRes.json());

  const rawTiming = await fetchOptionalJson(
    staticFile(`episodes/${slug}/timing.json`)
  );
  const timing = rawTiming
    ? TimingFileSchema.parse(rawTiming)
    : estimateTimingFromEpisode(episode);

  const rawWords = await fetchOptionalJson(
    staticFile(`episodes/${slug}/words.json`)
  );
  const words = rawWords
    ? WordsFileSchema.parse(rawWords)
    : estimateWordsFromTiming(episode, timing);

  const fps = episode.fps;
  const durationInFrames = Math.max(
    fps,
    Math.ceil((timing.totalDurationMs / 1000) * fps) + Math.round(fps * 0.4)
  );

  return {
    fps,
    width: 1920,
    height: 1080,
    durationInFrames,
    props: {
      episodeSlug: slug,
      episode,
      timing,
      words,
    },
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="EpisodeVideo"
        component={EpisodeVideo}
        width={1920}
        height={1080}
        fps={30}
        durationInFrames={300}
        defaultProps={{
          episodeSlug: 'cursor-pilot',
          episode: null,
          timing: null,
          words: null,
        }}
        calculateMetadata={calculateMetadata}
      />
      <Composition
        id="Style1PaperNoir"
        component={Style1PaperNoir}
        width={1920}
        height={1080}
        fps={STYLE_FPS}
        durationInFrames={STYLE_DURATION_FRAMES}
      />
      <Composition
        id="Style2MascotPixel"
        component={Style2MascotPixel}
        width={1920}
        height={1080}
        fps={STYLE_FPS}
        durationInFrames={STYLE_DURATION_FRAMES}
      />
      <Composition
        id="Style3CyberDossier"
        component={Style3CyberDossier}
        width={1920}
        height={1080}
        fps={STYLE_FPS}
        durationInFrames={STYLE_DURATION_FRAMES}
      />
      <Composition
        id="Style4BrutalistPop"
        component={Style4BrutalistPop}
        width={1920}
        height={1080}
        fps={STYLE_FPS}
        durationInFrames={STYLE_DURATION_FRAMES}
      />
      <Composition
        id="Style5SakuraCyber"
        component={Style5SakuraCyber}
        width={1920}
        height={1080}
        fps={STYLE_FPS}
        durationInFrames={STYLE_DURATION_FRAMES}
      />
    </>
  );
};
