import {
  SUDOKU_CELL_COUNT,
  countSolutions,
  isSolved,
  type SudokuDifficulty,
} from '@/games/sudoku/engine'

const SESSIONS_KEY = 'offline-games:sudoku:sessions:v1'
const NOTE_MASK_LIMIT = (1 << 9) - 1

export interface SavedSudokuSlot {
  initial: number[]
  solution: number[]
  values: number[]
  notes: number[]
  elapsedSeconds: number
}

export interface SudokuSessionsState {
  active: SudokuDifficulty
  slots: Partial<Record<SudokuDifficulty, SavedSudokuSlot>>
}

interface SavedSudokuSessions extends SudokuSessionsState {
  version: 1
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDifficulty(value: unknown): value is SudokuDifficulty {
  return value === 'easy' || value === 'medium' || value === 'hard'
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isDigitArray(value: unknown, min: number, max: number): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === SUDOKU_CELL_COUNT &&
    value.every(
      (cell) =>
        typeof cell === 'number' &&
        Number.isInteger(cell) &&
        cell >= min &&
        cell <= max,
    )
  )
}

function parseSlot(value: unknown): SavedSudokuSlot | null {
  if (!isRecord(value)) {
    return null
  }

  const { initial, solution, values, notes, elapsedSeconds } = value
  if (
    !isDigitArray(initial, 0, 9) ||
    !isDigitArray(solution, 1, 9) ||
    !isDigitArray(values, 0, 9) ||
    !Array.isArray(notes) ||
    notes.length !== SUDOKU_CELL_COUNT ||
    !isNonNegativeInteger(elapsedSeconds)
  ) {
    return null
  }

  if (
    notes.some(
      (note) =>
        typeof note !== 'number' ||
        !Number.isInteger(note) ||
        note < 0 ||
        note > NOTE_MASK_LIMIT,
    ) ||
    !isSolved(solution) ||
    initial.some((valueAtCell, index) => valueAtCell !== 0 && valueAtCell !== solution[index]) ||
    initial.some((valueAtCell, index) => valueAtCell !== 0 && values[index] !== valueAtCell) ||
    values.some((valueAtCell, index) => valueAtCell !== 0 && notes[index] !== 0)
  ) {
    return null
  }

  if (countSolutions(initial, 2) !== 1) {
    return null
  }

  return {
    initial: [...initial],
    solution: [...solution],
    values: [...values],
    notes: [...notes] as number[],
    elapsedSeconds,
  }
}

export function parseSessions(raw: string | null): SudokuSessionsState | null {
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

    const slots: Partial<Record<SudokuDifficulty, SavedSudokuSlot>> = {}
    for (const [key, value] of Object.entries(parsed.slots)) {
      if (!isDifficulty(key)) {
        return null
      }
      const slot = parseSlot(value)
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

export function loadSessions(): SudokuSessionsState | null {
  try {
    return parseSessions(window.localStorage.getItem(SESSIONS_KEY))
  } catch {
    return null
  }
}

export function saveSessions(session: SudokuSessionsState): void {
  try {
    const saved: SavedSudokuSessions = { version: 1, ...session }
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(saved))
  } catch {
    // Storage may be unavailable in private windows or when the quota is full.
  }
}
