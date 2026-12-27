import {
  WATERMELON_MAX_TIER,
  WATERMELON_SPAWN_TIERS,
  WATERMELON_WORLD_HEIGHT,
  WATERMELON_WORLD_WIDTH,
  getWatermelonTier,
} from '@/games/watermelon/engine'

const PROGRESS_KEY = 'offline-games:watermelon:progress:v1'

export interface SavedWatermelonFruit {
  tier: number
  x: number
  y: number
  angle: number
  vx: number
  vy: number
  angularVelocity: number
}

export interface WatermelonProgress {
  score: number
  best: number
  currentTier: number
  nextTier: number
  gameOver: boolean
  achieved: boolean
  fruits: SavedWatermelonFruit[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isScore(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isSpawnTier(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    WATERMELON_SPAWN_TIERS.includes(value as (typeof WATERMELON_SPAWN_TIERS)[number])
  )
}

function parseFruit(value: unknown): SavedWatermelonFruit | null {
  if (!isRecord(value)) {
    return null
  }
  const { tier, x, y, angle, vx, vy, angularVelocity } = value
  if (
    typeof tier !== 'number' ||
    !Number.isInteger(tier) ||
    tier < 0 ||
    tier > WATERMELON_MAX_TIER ||
    !isFiniteNumber(x) ||
    !isFiniteNumber(y) ||
    !isFiniteNumber(angle) ||
    !isFiniteNumber(vx) ||
    !isFiniteNumber(vy) ||
    !isFiniteNumber(angularVelocity)
  ) {
    return null
  }

  const radius = getWatermelonTier(tier).radius
  if (
    x < -radius * 2 ||
    x > WATERMELON_WORLD_WIDTH + radius * 2 ||
    y < WATERMELON_WORLD_HEIGHT * -0.8 ||
    y > WATERMELON_WORLD_HEIGHT + radius * 2 ||
    Math.abs(vx) > 200 ||
    Math.abs(vy) > 200 ||
    Math.abs(angularVelocity) > 20
  ) {
    return null
  }

  return { tier, x, y, angle, vx, vy, angularVelocity }
}

export function parseWatermelonProgress(raw: string | null): WatermelonProgress | null {
  if (!raw) {
    return null
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (
      !isRecord(parsed) ||
      parsed.version !== 1 ||
      !isScore(parsed.score) ||
      !isScore(parsed.best) ||
      parsed.best < parsed.score ||
      !isSpawnTier(parsed.currentTier) ||
      !isSpawnTier(parsed.nextTier) ||
      typeof parsed.gameOver !== 'boolean' ||
      typeof parsed.achieved !== 'boolean' ||
      !Array.isArray(parsed.fruits) ||
      parsed.fruits.length > 240
    ) {
      return null
    }

    const fruits: SavedWatermelonFruit[] = []
    for (const fruit of parsed.fruits) {
      const parsedFruit = parseFruit(fruit)
      if (!parsedFruit) {
        return null
      }
      fruits.push(parsedFruit)
    }

    return {
      score: parsed.score,
      best: parsed.best,
      currentTier: parsed.currentTier,
      nextTier: parsed.nextTier,
      gameOver: parsed.gameOver,
      achieved: parsed.achieved,
      fruits,
    }
  } catch {
    return null
  }
}

export function loadWatermelonProgress(): WatermelonProgress | null {
  try {
    return parseWatermelonProgress(window.localStorage.getItem(PROGRESS_KEY))
  } catch {
    return null
  }
}

export function saveWatermelonProgress(progress: WatermelonProgress): void {
  try {
    window.localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ version: 1, ...progress }),
    )
  } catch {
    // Storage may be unavailable in private windows or when the quota is full.
  }
}
