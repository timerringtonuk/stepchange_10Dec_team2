// MOCK. Turns plain-language edit requests into changes the prototype can simulate.

import type { RoomColors } from '../sampleRoom'

const COLOR_WORDS: Record<string, string> = {
  green: '#5E8C61',
  blue: '#4F7CAC',
  red: '#B5483A',
  yellow: '#E2B93B',
  orange: '#D9822B',
  pink: '#D98BA3',
  purple: '#7B5EA7',
  white: '#F2EFE9',
  black: '#2B2B2B',
  grey: '#8A8A8A',
  gray: '#8A8A8A',
  brown: '#7A5A3C',
  beige: '#D8C8AE',
  cream: '#F1E9D6',
  teal: '#3F8E8C',
  navy: '#2C3E63',
}

const TARGET_WORDS: [RegExp, keyof RoomColors, string][] = [
  [/\b(sofa|couch|settee)\b/, 'sofa', 'sofa'],
  [/\b(rug|carpet)\b/, 'rug', 'rug'],
  [/\bwalls?\b/, 'wall', 'walls'],
  [/\b(floor|flooring)\b/, 'floor', 'floor'],
  [/\b(plant|leaves)\b/, 'plant', 'plant'],
  [/\b(lamp|lampshade)\b/, 'lamp', 'lamp'],
  [/\bdoor\b/, 'door', 'door'],
  [/\b(coffee table|table)\b/, 'table', 'table'],
]

const LIGHT_WORDS: [RegExp, string, string][] = [
  [/\b(warm|warmer|cosy|cozy|golden|sunset|evening)\b/, 'sepia(0.3) saturate(1.1)', 'warmer lighting'],
  [/\b(cool|cooler|crisp|morning)\b/, 'hue-rotate(10deg) saturate(0.95) brightness(1.03)', 'cooler lighting'],
  [/\b(bright|brighter|lighter|sunny)\b/, 'brightness(1.15)', 'brighter'],
  [/\b(dark|darker|moody|dim)\b/, 'brightness(0.82) contrast(1.05)', 'darker'],
]

export interface EditPlan {
  colors: Partial<RoomColors>
  filters: string[]
  applied: string[]
  ignored: string[]
}

function findColor(text: string): string | undefined {
  return Object.keys(COLOR_WORDS).find((word) => new RegExp(`\\b${word}\\b`).test(text))
}

// "sofa green and rug blue" -> two clauses; "sofa and rug green" -> one clause with two targets.
function clausesOf(instruction: string): string[] {
  const rough = instruction.toLowerCase().split(/,|;|\bthen\b|\balso\b/)
  return rough.flatMap((part) => {
    const pieces = part.split(/\band\b/)
    return pieces.length > 1 && pieces.every((p) => findColor(p)) ? pieces : [part]
  })
}

export function planEdits(instructions: string[]): EditPlan {
  const colors: Partial<RoomColors> = {}
  const filters = new Set<string>()
  const applied: string[] = []
  const ignored: string[] = []

  for (const instruction of instructions) {
    let matched = false
    for (const clause of clausesOf(instruction)) {
      const colorWord = findColor(clause)
      const targets = TARGET_WORDS.filter(([pattern]) => pattern.test(clause))
      if (colorWord && targets.length > 0) {
        for (const [, key, label] of targets) {
          colors[key] = COLOR_WORDS[colorWord]
          applied.push(`${label} to ${colorWord}`)
        }
        matched = true
        continue
      }
      for (const [pattern, filter, label] of LIGHT_WORDS) {
        if (pattern.test(clause)) {
          filters.add(filter)
          applied.push(label)
          matched = true
        }
      }
    }
    if (!matched) ignored.push(instruction)
  }

  return { colors, filters: [...filters], applied, ignored }
}
