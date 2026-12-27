import { describe, expect, it } from 'vitest'
import {
  parseWatermelonProgress,
  type WatermelonProgress,
} from '@/games/watermelon/storage'

function makeProgress(): WatermelonProgress {
  return {
    score: 123,
    best: 456,
    currentTier: 2,
    nextTier: 4,
    gameOver: false,
    achieved: false,
    fruits: [
      {
        tier: 5,
        x: 120,
        y: 430,
        angle: 0.4,
        vx: 0.1,
        vy: -0.2,
        angularVelocity: 0.01,
      },
      {
        tier: 10,
        x: 280,
        y: 390,
        angle: -0.2,
        vx: 0,
        vy: 0,
        angularVelocity: 0,
      },
    ],
  }
}

function encode(progress: unknown): string {
  return JSON.stringify({ version: 1, ...(progress as object) })
}

describe('watermelon saved progress', () => {
  it('round-trips a board with moving fruits and best score', () => {
    const progress = makeProgress()
    expect(parseWatermelonProgress(encode(progress))).toEqual(progress)
    const gameOver = { ...progress, gameOver: true, achieved: true }
    expect(parseWatermelonProgress(encode(gameOver))).toEqual(gameOver)
  })

  it('rejects missing or malformed base data', () => {
    const progress = makeProgress()
    expect(parseWatermelonProgress(null)).toBeNull()
    expect(parseWatermelonProgress('not json')).toBeNull()
    expect(
      parseWatermelonProgress(JSON.stringify({ version: 2, ...progress })),
    ).toBeNull()
    expect(parseWatermelonProgress(encode({ ...progress, score: -1 }))).toBeNull()
    expect(parseWatermelonProgress(encode({ ...progress, score: 1.5 }))).toBeNull()
    expect(
      parseWatermelonProgress(encode({ ...progress, best: 100, score: 123 })),
    ).toBeNull()
    expect(parseWatermelonProgress(encode({ ...progress, currentTier: 5 }))).toBeNull()
    expect(parseWatermelonProgress(encode({ ...progress, nextTier: -1 }))).toBeNull()
    expect(parseWatermelonProgress(encode({ ...progress, gameOver: 'no' }))).toBeNull()
    expect(parseWatermelonProgress(encode({ ...progress, fruits: 'none' }))).toBeNull()
  })

  it('rejects invalid fruit tiers, positions, velocities and oversized lists', () => {
    const progress = makeProgress()
    const withFruit = (fruit: Record<string, unknown>) =>
      encode({ ...progress, fruits: [fruit] })
    const fruit = progress.fruits[0]!

    expect(parseWatermelonProgress(withFruit({ ...fruit, tier: 11 }))).toBeNull()
    expect(parseWatermelonProgress(withFruit({ ...fruit, tier: 1.5 }))).toBeNull()
    expect(parseWatermelonProgress(withFruit({ ...fruit, x: Number.NaN }))).toBeNull()
    expect(parseWatermelonProgress(withFruit({ ...fruit, x: 9999 }))).toBeNull()
    expect(parseWatermelonProgress(withFruit({ ...fruit, y: -9999 }))).toBeNull()
    expect(parseWatermelonProgress(withFruit({ ...fruit, vx: 999 }))).toBeNull()
    expect(
      parseWatermelonProgress(withFruit({ ...fruit, angularVelocity: 99 })),
    ).toBeNull()

    const tooMany = {
      ...progress,
      fruits: Array.from({ length: 241 }, () => ({ ...fruit })),
    }
    expect(parseWatermelonProgress(encode(tooMany))).toBeNull()
  })
})
