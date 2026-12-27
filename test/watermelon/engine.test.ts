import { describe, expect, it } from 'vitest'
import {
  WATERMELON_DANGER_LINE,
  WATERMELON_DROP_Y,
  WATERMELON_MAX_TIER,
  WATERMELON_SPAWN_TIERS,
  WATERMELON_TIERS,
  WATERMELON_WORLD_HEIGHT,
  WATERMELON_WORLD_WIDTH,
  clampWatermelonAimX,
  getNextWatermelonTier,
  getWatermelonAimExtent,
  getWatermelonMergeScore,
  getWatermelonTier,
  getWatermelonTopExtent,
  randomWatermelonSpawnTier,
} from '@/games/watermelon/engine'

function seeded(seed: number): () => number {
  let value = seed >>> 0
  return () => {
    value = (value * 1_664_525 + 1_013_904_223) >>> 0
    return value / 4_294_967_296
  }
}

describe('watermelon fruit tiers', () => {
  it('defines eleven increasingly large fruits ending in a watermelon', () => {
    expect(WATERMELON_TIERS).toHaveLength(11)
    expect(WATERMELON_MAX_TIER).toBe(10)
    expect(WATERMELON_TIERS[0]?.name).toBe('樱桃')
    expect(WATERMELON_TIERS[WATERMELON_MAX_TIER]?.name).toBe('大西瓜')
    for (let tier = 1; tier < WATERMELON_TIERS.length; tier += 1) {
      expect(WATERMELON_TIERS[tier]!.radius).toBeGreaterThan(
        WATERMELON_TIERS[tier - 1]!.radius,
      )
    }
    expect(WATERMELON_TIERS[WATERMELON_MAX_TIER]!.radius * 2).toBeLessThan(
      WATERMELON_WORLD_WIDTH,
    )
  })

  it('only spawns the five smallest tiers', () => {
    expect(WATERMELON_SPAWN_TIERS).toEqual([0, 1, 2, 3, 4])
    const random = seeded(891)
    const seen = new Set<number>()
    for (let index = 0; index < 200; index += 1) {
      seen.add(randomWatermelonSpawnTier(random))
    }
    expect([...seen].sort((left, right) => left - right)).toEqual([0, 1, 2, 3, 4])
  })

  it('marks the end of the merge chain at the watermelon', () => {
    expect(getNextWatermelonTier(0)).toBe(1)
    expect(getNextWatermelonTier(9)).toBe(10)
    expect(getNextWatermelonTier(10)).toBeNull()
    expect(getNextWatermelonTier(11)).toBeNull()
  })

  it('increases merge score with tier and gives a bonus for two watermelons', () => {
    expect(getWatermelonMergeScore(0)).toBe(1)
    expect(getWatermelonMergeScore(1)).toBe(3)
    expect(getWatermelonMergeScore(5)).toBe(21)
    expect(getWatermelonMergeScore(9)).toBe(55)
    expect(getWatermelonMergeScore(10)).toBe(120)
    for (let tier = 1; tier <= 9; tier += 1) {
      expect(getWatermelonMergeScore(tier)).toBeGreaterThan(
        getWatermelonMergeScore(tier - 1),
      )
    }
  })
})

describe('watermelon drop geometry', () => {
  it('keeps the drop area above the danger line', () => {
    expect(WATERMELON_DROP_Y).toBeLessThan(WATERMELON_DANGER_LINE)
    expect(WATERMELON_DANGER_LINE).toBeLessThan(WATERMELON_WORLD_HEIGHT)
  })

  it('clamps the aiming position by the visible fruit silhouette', () => {
    for (let tier = 0; tier <= WATERMELON_MAX_TIER; tier += 1) {
      const extent = getWatermelonAimExtent(tier)
      const topExtent = getWatermelonTopExtent(tier)
      expect(extent).toBeGreaterThan(0)
      expect(extent).toBeLessThan(getWatermelonTier(tier).radius)
      expect(topExtent).toBeGreaterThan(0)
      expect(topExtent).toBeLessThan(getWatermelonTier(tier).radius)
      expect(clampWatermelonAimX(-100, tier)).toBeCloseTo(extent + 1)
      expect(clampWatermelonAimX(999, tier)).toBeCloseTo(
        WATERMELON_WORLD_WIDTH - extent - 1,
      )
    }
    expect(clampWatermelonAimX(Number.NaN, 4)).toBe(WATERMELON_WORLD_WIDTH / 2)
    expect(clampWatermelonAimX(200, 4)).toBe(200)
  })
})
