import {
  SLIDING_MAX_SIZE,
  SLIDING_MIN_SIZE,
  SLIDING_PRESETS,
  isSolvable,
  isValidBoard,
  type SlidingDifficulty,
} from '@/games/sliding/engine'

const SESSIONS_KEY = 'offline-games:sliding:sessions:v1'

export interface SavedSlidingSlot {
  size: number
  board: number[]
  moves: number
  elapsedSeconds: number
}

export interface SlidingSessionsState {
  active: SlidingDifficulty
  slots: Partial<Record<SlidingDifficulty, SavedSlidingSlot>>
}

interface SavedSlidingSessions extends SlidingSessionsState {
  version: 1
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDifficulty(value: unknown): value is SlidingDifficulty {
  return (
    value === 'custom' ||
    SLIDING_PRESETS.some((preset) => preset.id === value)
  )
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function presetSizeFor(difficulty: SlidingDifficulty): number | null {
  if (difficulty === 'custom') {
    return null
  }
  return SLIDING_PRESETS.find((preset) => preset.id === difficulty)?.size ?? null
}

function parseSlot(value: unknown, difficulty: SlidingDifficulty): SavedSlidingSlot | null {
  if (!isRecord(value)) {
    return null
  }

  const { size, board, moves, elapsedSeconds } = value
  if (
    typeof size !== 'number' ||
    !Number.isInteger(size) ||
    size < SLIDING_MIN_SIZE ||
    size > SLIDING_MAX_SIZE ||
    !Array.isArray(board) ||
    !isNonNegativeInteger(moves) ||
    !isNonNegativeInteger(elapsedSeconds)
  ) {
    return null
  }

  const presetSize = presetSizeFor(difficulty)
  if (presetSize !== null && presetSize !== size) {
    return null
  }

  const numbers: number[] = board.filter(
    (cell): cell is number => typeof cell === 'number',
  )
  if (
    numbers.length !== board.length ||
    !isValidBoard(numbers, size) ||
    !isSolvable(numbers, size)
  ) {
    return null
  }

  return {
    size,
    board: [...numbers],
    moves,
    elapsedSeconds,
  }
}

export function parseSessions(raw: string | null): SlidingSessionsState | null {
  if (!raw) {
    return null
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (
      !isRecord(parsed) ||
      parsed.version !== 1 ||
      !isDifficulty(parsed.active) ||
      !isRecord(parsed.slots)
    ) {
      return null
    }

    const slots: Partial<Record<SlidingDifficulty, SavedSlidingSlot>> = {}
    for (const [key, value] of Object.entries(parsed.slots)) {
      if (!isDifficulty(key)) {
        return null
      }
      const slot = parseSlot(value, key)
      if (!slot) {
        return null
      }
      slots[key] = slot
    }
    if (!slots[parsed.active]) {
      return null
    }

    return { active: parsed.active, slots }
  } catch {
    return null
  }
}

export function loadSessions(): SlidingSessionsState | null {
  try {
    return parseSessions(window.localStorage.getItem(SESSIONS_KEY))
  } catch {
    return null
  }
}

export function saveSessions(session: SlidingSessionsState): void {
  try {
    const saved: SavedSlidingSessions = { version: 1, ...session }
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(saved))
  } catch {
    // Storage may be unavailable in private windows or when the quota is full.
  }
}
