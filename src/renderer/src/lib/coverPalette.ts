import { useEffect, useState } from 'react'
import { coverUrl } from './format'

export type RGB = [number, number, number]

export interface CoverPalette {
  primary: RGB
  secondary: RGB
  accent: RGB
}

const paletteCache = new Map<string, CoverPalette | null>()
const pendingJobs = new Map<string, Promise<CoverPalette | null>>()

const SAMPLE_SIZE = 40
const KMEANS_ITERATIONS = 8

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)))
}

export function rgb(color: RGB): string {
  return `rgb(${color[0]}, ${color[1]}, ${color[2]})`
}

export function rgba(color: RGB, alpha: number): string {
  return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`
}

/** Mélange deux couleurs dans l'espace RVB (t = 0 → a, t = 1 → b). */
export function mixRgb(a: RGB, b: RGB, t: number): RGB {
  return [
    clampByte(a[0] + (b[0] - a[0]) * t),
    clampByte(a[1] + (b[1] - a[1]) * t),
    clampByte(a[2] + (b[2] - a[2]) * t)
  ]
}

function luma(color: RGB): number {
  return 0.299 * color[0] + 0.587 * color[1] + 0.114 * color[2]
}

function saturation(color: RGB): number {
  const max = Math.max(color[0], color[1], color[2])
  const min = Math.min(color[0], color[1], color[2])
  return max === 0 ? 0 : (max - min) / max
}

function distance(a: RGB, b: RGB): number {
  const dr = a[0] - b[0]
  const dg = a[1] - b[1]
  const db = a[2] - b[2]
  return Math.sqrt(dr * dr + dg * dg + db * db)
}

function nearestCenter(color: RGB, centers: RGB[]): number {
  let bestIndex = 0
  let bestDistance = Number.POSITIVE_INFINITY
  for (let i = 0; i < centers.length; i += 1) {
    const d = distance(color, centers[i])
    if (d < bestDistance) {
      bestDistance = d
      bestIndex = i
    }
  }
  return bestIndex
}

function paletteFromPixels(data: Uint8ClampedArray): CoverPalette | null {
  const pixels: RGB[] = []
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue
    // Les pixels presque blancs / noirs n'apportent pas de teinte : on les
    // garde seulement s'il n'y a rien d'autre (pochettes N&B).
    pixels.push([data[i], data[i + 1], data[i + 2]])
  }
  if (!pixels.length) return null

  const sorted = [...pixels].sort((a, b) => luma(a) - luma(b))
  let centers: RGB[] = [0.12, 0.37, 0.63, 0.88].map((quantile) => {
    const index = Math.min(sorted.length - 1, Math.floor(quantile * (sorted.length - 1)))
    return [...sorted[index]] as RGB
  })

  for (let iteration = 0; iteration < KMEANS_ITERATIONS; iteration += 1) {
    const sums = centers.map(() => [0, 0, 0, 0])
    for (const pixel of pixels) {
      const bucket = sums[nearestCenter(pixel, centers)]
      bucket[0] += pixel[0]
      bucket[1] += pixel[1]
      bucket[2] += pixel[2]
      bucket[3] += 1
    }
    centers = centers.map((center, index) => {
      const bucket = sums[index]
      if (bucket[3] === 0) return center
      return [
        clampByte(bucket[0] / bucket[3]),
        clampByte(bucket[1] / bucket[3]),
        clampByte(bucket[2] / bucket[3])
      ] as RGB
    })
  }

  const counts = centers.map(() => 0)
  const sums = centers.map(() => [0, 0, 0])
  for (const pixel of pixels) {
    const index = nearestCenter(pixel, centers)
    counts[index] += 1
    sums[index][0] += pixel[0]
    sums[index][1] += pixel[1]
    sums[index][2] += pixel[2]
  }

  const candidates = centers
    .map((center, index) => {
      const count = counts[index]
      const color: RGB =
        count > 0
          ? [clampByte(sums[index][0] / count), clampByte(sums[index][1] / count), clampByte(sums[index][2] / count)]
          : center
      const lum = luma(color) / 255
      const sat = saturation(color)
      const extremePenalty = lum < 0.06 || lum > 0.94 ? 0.4 : lum < 0.14 || lum > 0.86 ? 0.75 : 1
      const score = count * (0.3 + sat * 1.9) * extremePenalty
      return { color, score }
    })
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => b.score - a.score)

  if (!candidates.length) return null

  const primary = candidates[0].color
  const secondaryCandidate = candidates.find(
    (candidate, index) => index > 0 && distance(candidate.color, primary) > 42
  )
  const secondary = secondaryCandidate?.color ?? candidates[1]?.color ?? primary
  const accentCandidate = candidates.find(
    (candidate) =>
      distance(candidate.color, primary) > 42 && distance(candidate.color, secondary) > 42
  )
  const accent = accentCandidate?.color ?? candidates[2]?.color ?? secondary

  return { primary, secondary, accent }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Pochette illisible'))
    image.src = src
  })
}

/** Extrait les couleurs dominantes d'une pochette (avec cache par fichier). */
export function extractCoverPalette(coverFile: string): Promise<CoverPalette | null> {
  const cached = paletteCache.get(coverFile)
  if (cached !== undefined) return Promise.resolve(cached)
  const pending = pendingJobs.get(coverFile)
  if (pending) return pending

  const job = (async (): Promise<CoverPalette | null> => {
    try {
      const image = await loadImage(coverUrl(coverFile))
      const canvas = document.createElement('canvas')
      canvas.width = SAMPLE_SIZE
      canvas.height = SAMPLE_SIZE
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) {
        paletteCache.set(coverFile, null)
        return null
      }
      context.drawImage(image, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE)
      const pixels = context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data
      const palette = paletteFromPixels(pixels)
      paletteCache.set(coverFile, palette)
      return palette
    } catch (error) {
      console.warn('[JetMusic] Palette de pochette indisponible :', error)
      paletteCache.set(coverFile, null)
      return null
    } finally {
      pendingJobs.delete(coverFile)
    }
  })()

  pendingJobs.set(coverFile, job)
  return job
}

/** Palette réactive de la pochette courante (null pendant le chargement ou en cas d'échec). */
export function useCoverPalette(coverFile: string | null): CoverPalette | null {
  const [snapshot, setSnapshot] = useState<{ file: string | null; palette: CoverPalette | null }>(() => ({
    file: coverFile,
    palette: coverFile ? (paletteCache.get(coverFile) ?? null) : null
  }))

  useEffect(() => {
    let cancelled = false
    if (!coverFile) {
      setSnapshot({ file: null, palette: null })
      return
    }
    const cached = paletteCache.get(coverFile)
    if (cached !== undefined) {
      setSnapshot({ file: coverFile, palette: cached })
      return
    }
    setSnapshot({ file: coverFile, palette: null })
    void extractCoverPalette(coverFile).then((palette) => {
      if (!cancelled) setSnapshot({ file: coverFile, palette })
    })
    return () => {
      cancelled = true
    }
  }, [coverFile])

  return snapshot.file === coverFile ? snapshot.palette : null
}
