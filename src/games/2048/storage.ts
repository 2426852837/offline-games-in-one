import type { GameState, GameStatus, Tile } from '@/games/2048/engine'

const SESSION_KEY = 'offline-games:2048:session:v1'
const BEST_KEY = 'offline-games:2048:best:v1'
export const MAX_HISTORY = 50

export interface SavedSession {
  state: GameState
  history: GameState[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isPowerOfTwo(value: number): boolean {
  return value >= 2 && Number.isSafeInteger(value) && Number.isInteger(Math.log2(value))
}

function parseTile(value: unknown): Tile | null {
  if (!isRecord(value)) {
    return null
  }

  const { id, value: tileValue, row, col } = value
  if (
    typeof id !== 'number' ||
    !Number.isSafeInteger(id) ||
    id < 1 ||
    typeof tileValue !== 'number' ||
    !isPowerOfTwo(tileValue) ||
    typeof row !== 'number' ||
    !Number.isInteger(row) ||
    row < 0 ||
    row > 3 ||
    typeof col !== 'number' ||
    !Number.isInteger(col) ||
    col < 0 ||
    col > 3
  ) {
    return null
  }

  return { id, value: tileValue, row, col }
}

export function parseGameState(value: unknown): GameState | null {
  if (!isRecord(value)) {
    return null
  }

  const { tiles, score, moves, nextId, status, hasWon } = value
  if (
    !Array.isArray(tiles) ||
    tiles.length < 2 ||
    tiles.length > 16 ||
    !isNonNegativeInteger(score) ||
    !isNonNegativeInteger(moves) ||
    typeof nextId !== 'number' ||
    !Number.isSafeInteger(nextId) ||
    nextId < 1 ||
    (status !== 'playing' && status !== 'won' && status !== 'over') ||
    typeof hasWon !== 'boolean'
  ) {
    return null
  }

  const parsedTiles: Tile[] = []
  const occupiedCells = new Set<string>()
  const tileIds = new Set<number>()

  for (const item of tiles) {
    const tile = parseTile(item)
    if (!tile) {
      return null
    }

    const position = `${tile.row}:${tile.col}`
    if (occupiedCells.has(position) || tileIds.has(tile.id)) {
      return null
    }

    occupiedCells.add(position)
    tileIds.add(tile.id)
    parsedTiles.push(tile)
  }

  if (parsedTiles.some((tile) => tile.id >= nextId)) {
    return null
  }

  return {
    tiles: parsedTiles,
    score,
    moves,
    nextId,
    status: status as GameStatus,
    hasWon,
  }
}

export function parseSession(raw: string | null): SavedSession | null {
  if (!raw) {
    return null
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.version !== 1) {
      return null
    }

    const state = parseGameState(parsed.state)
    if (!state) {
      return null
    }

    const history = Array.isArray(parsed.history)
      ? parsed.history
          .map(parseGameState)
          .filter((item): item is GameState => item !== null)
          .slice(-MAX_HISTORY)
      : []

    return { state, history }
  } catch {
    return null
  }
}

export function loadSession(): SavedSession | null {
  try {
    return parseSession(window.localStorage.getItem(SESSION_KEY))
  } catch {
    return null
  }
}

export function saveSession(state: GameState, history: readonly GameState[]): void {
  try {
    window.localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ version: 1, state, history: history.slice(-MAX_HISTORY) }),
    )
  } catch {
    // Storage can be unavailable in private windows or when the quota is full.
  }
}

export function loadBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BEST_KEY)
    if (!raw) {
      return 0
    }
    const value = Number(raw)
    return Number.isSafeInteger(value) && value > 0 ? value : 0
  } catch {
    return 0
  }
}

export function saveBestScore(score: number): void {
  try {
    window.localStorage.setItem(BEST_KEY, String(score))
  } catch {
    // See saveSession above.
  }
}
