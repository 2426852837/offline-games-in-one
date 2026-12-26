import {
  PRESETS,
  findPreset,
  getNeighborIndices,
  validateConfig,
  type Cell,
  type Difficulty,
  type GameConfig,
  type GameState,
  type GameStatus,
} from '@/games/minesweeper/engine'

const SESSIONS_KEY = 'offline-games:minesweeper:sessions:v2'
const LEGACY_SESSION_KEY = 'offline-games:minesweeper:session:v1'

export interface SavedGameSlot {
  game: GameState
  elapsedSeconds: number
  paused: boolean
}

export interface SavedMinesweeperState {
  active: Difficulty
  slots: Partial<Record<Difficulty, SavedGameSlot>>
}

export interface SavedMinesweeperSessions extends SavedMinesweeperState {
  version: 2
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isDifficulty(value: unknown): value is Difficulty {
  return (
    value === 'beginner' ||
    value === 'intermediate' ||
    value === 'expert' ||
    value === 'custom'
  )
}

function parseConfig(value: unknown): GameConfig | null {
  if (!isRecord(value)) {
    return null
  }

  const { rows, cols, mines } = value
  if (typeof rows !== 'number' || typeof cols !== 'number' || typeof mines !== 'number') {
    return null
  }

  const config = { rows, cols, mines }
  return validateConfig(config) ? null : config
}

function parseCell(value: unknown): Cell | null {
  if (!isRecord(value)) {
    return null
  }

  const { mine, adjacent, state } = value
  if (
    typeof mine !== 'boolean' ||
    typeof adjacent !== 'number' ||
    !Number.isInteger(adjacent) ||
    adjacent < 0 ||
    adjacent > 8 ||
    (state !== 'hidden' && state !== 'revealed' && state !== 'flagged')
  ) {
    return null
  }

  return { mine, adjacent, state }
}

function parseGameState(value: unknown): GameState | null {
  if (!isRecord(value)) {
    return null
  }

  const { config: rawConfig, cells: rawCells, status, minesPlaced, explodedIndex } = value
  const config = parseConfig(rawConfig)
  if (!config) {
    return null
  }
  if (
    (status !== 'ready' && status !== 'playing' && status !== 'won' && status !== 'lost') ||
    typeof minesPlaced !== 'boolean' ||
    !Array.isArray(rawCells) ||
    rawCells.length !== config.rows * config.cols ||
    (explodedIndex !== null &&
      (typeof explodedIndex !== 'number' ||
        !Number.isInteger(explodedIndex) ||
        explodedIndex < 0 ||
        explodedIndex >= rawCells.length))
  ) {
    return null
  }

  const cells = rawCells.map(parseCell)
  if (cells.some((cell): cell is null => cell === null)) {
    return null
  }
  const parsedCells = cells as Cell[]
  const mineCount = parsedCells.filter((cell) => cell.mine).length
  const adjacentCountsAreValid = parsedCells.every(
    (cell, index) =>
      cell.adjacent ===
      getNeighborIndices(index, config.rows, config.cols).filter((neighbor) => parsedCells[neighbor]!.mine)
        .length,
  )
  if (!adjacentCountsAreValid) {
    return null
  }

  if (!minesPlaced) {
    if (
      status !== 'ready' ||
      explodedIndex !== null ||
      mineCount !== 0 ||
      parsedCells.some((cell) => cell.adjacent !== 0 || cell.state !== 'hidden')
    ) {
      return null
    }
  } else if (mineCount !== config.mines) {
    return null
  } else {
    if (status === 'ready') {
      return null
    }
    if (status === 'lost') {
      if (
        explodedIndex === null ||
        !parsedCells[explodedIndex]!.mine ||
        parsedCells[explodedIndex]!.state !== 'revealed'
      ) {
        return null
      }
    } else if (explodedIndex !== null) {
      return null
    }
    if (status === 'won') {
      const allSafeRevealed = parsedCells.every((cell) => cell.mine || cell.state === 'revealed')
      const allMinesFlagged = parsedCells.every((cell) => !cell.mine || cell.state === 'flagged')
      if (!allSafeRevealed || !allMinesFlagged) {
        return null
      }
    }
  }

  return {
    config,
    cells: parsedCells,
    status: status as GameStatus,
    minesPlaced,
    explodedIndex,
  }
}

function parseSlot(value: unknown, difficulty: Difficulty): SavedGameSlot | null {
  if (!isRecord(value)) {
    return null
  }

  const { game: rawGame, elapsedSeconds, paused } = value
  if (!isNonNegativeInteger(elapsedSeconds) || typeof paused !== 'boolean') {
    return null
  }

  const game = parseGameState(rawGame)
  if (!game) {
    return null
  }

  if (difficulty !== 'custom') {
    const preset = PRESETS.find((item) => item.id === difficulty)
    if (
      !preset ||
      preset.rows !== game.config.rows ||
      preset.cols !== game.config.cols ||
      preset.mines !== game.config.mines
    ) {
      return null
    }
  }

  if (paused && game.status !== 'playing') {
    return null
  }

  return { game, elapsedSeconds, paused }
}

export function parseSessions(raw: string | null): SavedMinesweeperState | null {
  if (!raw) {
    return null
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (
      !isRecord(parsed) ||
      parsed.version !== 2 ||
      !isDifficulty(parsed.active) ||
      !isRecord(parsed.slots)
    ) {
      return null
    }

    const slots: Partial<Record<Difficulty, SavedGameSlot>> = {}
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

interface LegacySavedSession {
  difficulty: Difficulty
  game: GameState
  elapsedSeconds: number
}

function parseLegacySession(raw: string | null): LegacySavedSession | null {
  if (!raw) {
    return null
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (
      !isRecord(parsed) ||
      parsed.version !== 1 ||
      !isDifficulty(parsed.difficulty) ||
      !isNonNegativeInteger(parsed.elapsedSeconds)
    ) {
      return null
    }

    const game = parseGameState(parsed.game)
    if (!game) {
      return null
    }

    return { difficulty: parsed.difficulty, game, elapsedSeconds: parsed.elapsedSeconds }
  } catch {
    return null
  }
}

export function migrateLegacySession(raw: string | null): SavedMinesweeperState | null {
  const legacy = parseLegacySession(raw)
  if (!legacy) {
    return null
  }

  let target: Difficulty = legacy.difficulty
  if (target !== 'custom' && findPreset(legacy.game.config) !== target) {
    target = 'custom'
  }

  return {
    active: target,
    slots: {
      [target]: {
        game: legacy.game,
        elapsedSeconds: legacy.elapsedSeconds,
        paused: false,
      },
    },
  }
}

export function loadSessions(): SavedMinesweeperState | null {
  try {
    const current = parseSessions(window.localStorage.getItem(SESSIONS_KEY))
    if (current) {
      return current
    }
    return migrateLegacySession(window.localStorage.getItem(LEGACY_SESSION_KEY))
  } catch {
    return null
  }
}

export function saveSessions(session: SavedMinesweeperState): void {
  try {
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify({ version: 2, ...session }))
  } catch {
    // Storage may be unavailable in private windows or when the quota is full.
  }
}
