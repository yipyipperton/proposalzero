import { Font } from '@react-pdf/renderer'

const FAMILIES: Array<{ family: string; slug: string; weights: number[] }> = [
  { family: 'Manrope', slug: 'manrope', weights: [400, 500, 600, 700] },
  { family: 'Source Serif 4', slug: 'source-serif-4', weights: [400, 600, 700] },
  { family: 'IBM Plex Sans', slug: 'ibm-plex-sans', weights: [400, 500, 600, 700] },
  { family: 'Libre Baskerville', slug: 'libre-baskerville', weights: [400, 700] },
  { family: 'Space Grotesk', slug: 'space-grotesk', weights: [400, 500, 600, 700] },
  { family: 'DM Sans', slug: 'dm-sans', weights: [400, 500, 700] },
  { family: 'Fraunces', slug: 'fraunces', weights: [400, 600, 700] },
  { family: 'Outfit', slug: 'outfit', weights: [400, 500, 600, 700] },
]

let registered = false

export function registerPdfFonts() {
  if (registered) return
  for (const item of FAMILIES) {
    Font.register({
      family: item.family,
      fonts: item.weights.map((weight) => ({
        src: `/fonts/${item.slug}-${weight}.ttf`,
        fontWeight: weight,
      })),
    })
  }
  Font.registerHyphenationCallback((word) => [word])
  registered = true
}

export function pdfFont(family: string, fallback: string): string {
  return FAMILIES.some((item) => item.family === family) ? family : fallback
}
