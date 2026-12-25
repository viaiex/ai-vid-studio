/**
 * Normalizes plain ASCII arrows inside on-screen display copy into proper Unicode glyphs.
 */
export function normalizeTypography(text: string): string {
  return text.replace(/\s*->\s*/g, ' → ');
}
