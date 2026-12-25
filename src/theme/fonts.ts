import {loadFont as loadAnton} from '@remotion/google-fonts/Anton';
import {loadFont as loadJetBrainsMono} from '@remotion/google-fonts/JetBrainsMono';
import {loadFont as loadSpaceGrotesk} from '@remotion/google-fonts/SpaceGrotesk';

const anton = loadAnton('normal', {weights: ['400'], subsets: ['latin']});
const spaceGrotesk = loadSpaceGrotesk('normal', {
  weights: ['500', '700'],
  subsets: ['latin'],
});
const jetBrainsMono = loadJetBrainsMono('normal', {
  weights: ['500', '700'],
  subsets: ['latin'],
});

/**
 * Full CJK + Unicode fallback stack (Traditional + Simplified Chinese, Japanese, Korean).
 * Paired with `fonts-noto-cjk` in Linux CI/Colab renders and pre-installed Microsoft
 * JhengHei/YaHei on Windows so non-Latin glyphs NEVER render as empty tofu boxes.
 */
const CJK_FALLBACK =
  '"Noto Sans CJK TC", "Noto Sans CJK SC", "Noto Sans TC", "Noto Sans SC", "PingFang TC", "PingFang SC", "Microsoft JhengHei", "Microsoft YaHei", "Hiragino Sans", "Malgun Gothic"';

export const FONTS = {
  display: `${anton.fontFamily}, Impact, "Arial Black", ${CJK_FALLBACK}, sans-serif`,
  sans: `${spaceGrotesk.fontFamily}, Inter, "Segoe UI", ${CJK_FALLBACK}, system-ui, sans-serif`,
  mono: `${jetBrainsMono.fontFamily}, Consolas, ${CJK_FALLBACK}, monospace`,
} as const;
