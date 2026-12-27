import { getWatermelonCollisionShape } from '@/games/watermelon/collision-shapes'

export const WATERMELON_WORLD_WIDTH = 400
export const WATERMELON_WORLD_HEIGHT = 500
export const WATERMELON_DANGER_LINE = 86
export const WATERMELON_DROP_Y = 44
export const WATERMELON_WALL = 28

export const WATERMELON_TIERS = [
  { name: '樱桃', radius: 14 },
  { name: '草莓', radius: 17 },
  { name: '葡萄', radius: 21 },
  { name: '柠檬', radius: 25 },
  { name: '橘子', radius: 30 },
  { name: '猕猴桃', radius: 36 },
  { name: '番茄', radius: 43 },
  { name: '水蜜桃', radius: 51 },
  { name: '菠萝', radius: 60 },
  { name: '椰子', radius: 71 },
  { name: '大西瓜', radius: 85 },
] as const

export const WATERMELON_MAX_TIER = WATERMELON_TIERS.length - 1
export const WATERMELON_SPAWN_TIERS = [0, 1, 2, 3, 4] as const

export function getWatermelonTier(tier: number) {
  return WATERMELON_TIERS[tier] ?? WATERMELON_TIERS[0]
}

export function getWatermelonAimExtent(tier: number): number {
  const shape = getWatermelonCollisionShape(tier)
  const radius = getWatermelonTier(tier).radius
  return (Math.max(...shape.vertices.map(([x]) => Math.abs(x))) / 50) * radius
}

export function getWatermelonTopExtent(tier: number): number {
  const shape = getWatermelonCollisionShape(tier)
  const radius = getWatermelonTier(tier).radius
  return (Math.max(...shape.vertices.map(([, y]) => -y)) / 50) * radius
}

export function getNextWatermelonTier(tier: number): number | null {
  return tier < WATERMELON_MAX_TIER ? tier + 1 : null
}

export function getWatermelonMergeScore(tier: number): number {
  if (tier >= WATERMELON_MAX_TIER) {
    return 120
  }
  return ((tier + 1) * (tier + 2)) / 2
}

export function randomWatermelonSpawnTier(random: () => number = Math.random): number {
  const value = Math.max(0, Math.min(0.999_999_999, random()))
  return WATERMELON_SPAWN_TIERS[Math.floor(value * WATERMELON_SPAWN_TIERS.length)] ?? 0
}

export function clampWatermelonAimX(
  x: number,
  tier: number,
  margin = 1,
): number {
  const extent = getWatermelonAimExtent(tier)
  const min = extent + margin
  const max = WATERMELON_WORLD_WIDTH - extent - margin
  if (!Number.isFinite(x)) {
    return WATERMELON_WORLD_WIDTH / 2
  }
  return Math.max(min, Math.min(max, x))
}
