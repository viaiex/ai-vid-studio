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

export const FONTS = {
  display: `${anton.fontFamily}, Impact, "Arial Black", sans-serif`,
  sans: `${spaceGrotesk.fontFamily}, Inter, "Segoe UI", system-ui, sans-serif`,
  mono: `${jetBrainsMono.fontFamily}, Consolas, monospace`,
} as const;
