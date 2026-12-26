export const MIN_SIDE = 5
export const MAX_SIDE = 30
export const MINES_SAFE_AREA = 9

export const PRESETS = [
  { id: 'beginner', name: '初级', rows: 9, cols: 9, mines: 10 },
  { id: 'intermediate', name: '中级', rows: 16, cols: 16, mines: 40 },
  { id: 'expert', name: '高级', rows: 30, cols: 16, mines: 99 },
] as const

export type PresetId = (typeof PRESETS)[number]['id']
export type Difficulty = PresetId | 'custom'
export type GameStatus = 'ready' | 'playing' | 'won' | 'lost'
export type CellState = 'hidden' | 'revealed' | 'flagged'

export interface GameConfig {
  rows: number
  cols: number
  mines: number
}

export interface Cell {
  mine: boolean
  adjacent: number
  state: CellState
}

export interface GameState {
  config: GameConfig
  cells: Cell[]
  status: GameStatus
  minesPlaced: boolean
  explodedIndex: number | null
}

type Random = () => number

function clampRandom(random: Random): number {
  return Math.max(0, Math.min(1, random()))
}

function randomIndex(random: Random, length: number): number {
  return Math.min(length - 1, Math.floor(clampRandom(random) * length))
}

export function validateConfig(config: GameConfig): string | null {
  const { rows, cols, mines } = config

  if (!Number.isInteger(rows) || rows < MIN_SIDE || rows > MAX_SIDE) {
    return `行数需为 ${MIN_SIDE}–${MAX_SIDE} 的整数`
  }
  if (!Number.isInteger(cols) || cols < MIN_SIDE || cols > MAX_SIDE) {
    return `列数需为 ${MIN_SIDE}–${MAX_SIDE} 的整数`
  }

  const maxMines = rows * cols - MINES_SAFE_AREA
  if (!Number.isInteger(mines) || mines < 1 || mines > maxMines) {
    return `雷数需为 1–${maxMines} 的整数`
  }

  return null
}

export function findPreset(config: GameConfig): PresetId | null {
  const preset = PRESETS.find(
    (item) => item.rows === config.rows && item.cols === config.cols && item.mines === config.mines,
  )
  return preset?.id ?? null
}

export function getNeighborIndices(index: number, rows: number, cols: number): number[] {
  const row = Math.floor(index / cols)
  const col = index % cols
  const neighbors: number[] = []

  for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
    for (let colOffset = -1; colOffset <= 1; colOffset += 1) {
      if (rowOffset === 0 && colOffset === 0) {
        continue
      }
      const nextRow = row + rowOffset
      const nextCol = col + colOffset
      if (nextRow >= 0 && nextRow < rows && nextCol >= 0 && nextCol < cols) {
        neighbors.push(nextRow * cols + nextCol)
      }
    }
  }

  return neighbors
}

function createEmptyCells(rows: number, cols: number): Cell[] {
  return Array.from({ length: rows * cols }, () => ({
    mine: false,
    adjacent: 0,
    state: 'hidden',
  }))
}

export function createGame(config: GameConfig): GameState {
  const error = validateConfig(config)
  if (error) {
    throw new RangeError(error)
  }

  return {
    config: { rows: config.rows, cols: config.cols, mines: config.mines },
    cells: createEmptyCells(config.rows, config.cols),
    status: 'ready',
    minesPlaced: false,
    explodedIndex: null,
  }
}

function placeMines(cells: readonly Cell[], config: GameConfig, safeIndex: number, random: Random): Cell[] {
  const nextCells = cells.map((cell) => ({ ...cell }))
  const safeIndices = new Set([safeIndex, ...getNeighborIndices(safeIndex, config.rows, config.cols)])
  const candidates: number[] = []

  for (let index = 0; index < nextCells.length; index += 1) {
    if (!safeIndices.has(index)) {
      candidates.push(index)
    }
  }

  for (let index = 0; index < config.mines; index += 1) {
    const swapIndex = index + randomIndex(random, candidates.length - index)
    const current = candidates[index]
    candidates[index] = candidates[swapIndex]!
    candidates[swapIndex] = current!
  }

  const mineIndices = candidates.slice(0, config.mines)
  for (const index of mineIndices) {
    nextCells[index]!.mine = true
  }
  for (const index of mineIndices) {
    for (const neighbor of getNeighborIndices(index, config.rows, config.cols)) {
      nextCells[neighbor]!.adjacent += 1
    }
  }

  return nextCells
}

function revealSafeArea(cells: readonly Cell[], start: number, rows: number, cols: number): Cell[] {
  const nextCells = cells.map((cell) => ({ ...cell }))
  const stack = [start]
  const queued = new Set([start])

  while (stack.length > 0) {
    const index = stack.pop()!
    const cell = nextCells[index]!
    if (cell.state !== 'hidden' || cell.mine) {
      continue
    }

    cell.state = 'revealed'
    if (cell.adjacent > 0) {
      continue
    }

    for (const neighbor of getNeighborIndices(index, rows, cols)) {
      const nextCell = nextCells[neighbor]!
      if (nextCell.state === 'hidden' && !nextCell.mine && !queued.has(neighbor)) {
        queued.add(neighbor)
        stack.push(neighbor)
      }
    }
  }

  return nextCells
}

function countRevealedSafeCells(cells: readonly Cell[]): number {
  return cells.reduce(
    (total, cell) => total + (cell.state === 'revealed' && !cell.mine ? 1 : 0),
    0,
  )
}

export function revealCell(state: GameState, index: number, random: Random = Math.random): GameState {
  if (
    (state.status !== 'ready' && state.status !== 'playing') ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= state.cells.length
  ) {
    return state
  }

  const cells = state.minesPlaced
    ? state.cells
    : placeMines(state.cells, state.config, index, random)
  const selected = cells[index]!
  if (selected.state !== 'hidden') {
    return state
  }

  if (selected.mine) {
    const lostCells = cells.map((cell, cellIndex) => {
      if (cellIndex === index || (cell.mine && cell.state === 'hidden')) {
        return { ...cell, state: 'revealed' as const }
      }
      return cell
    })
    return {
      ...state,
      cells: lostCells,
      status: 'lost',
      minesPlaced: true,
      explodedIndex: index,
    }
  }

  const revealedCells = revealSafeArea(cells, index, state.config.rows, state.config.cols)
  const safeCellCount = state.cells.length - state.config.mines
  if (countRevealedSafeCells(revealedCells) === safeCellCount) {
    const wonCells = revealedCells.map((cell) =>
      cell.mine && cell.state === 'hidden' ? { ...cell, state: 'flagged' as const } : cell,
    )
    return {
      ...state,
      cells: wonCells,
      status: 'won',
      minesPlaced: true,
      explodedIndex: null,
    }
  }

  return {
    ...state,
    cells: revealedCells,
    status: 'playing',
    minesPlaced: true,
    explodedIndex: null,
  }
}

export function chordReveal(state: GameState, index: number): GameState {
  if (
    state.status !== 'playing' ||
    !state.minesPlaced ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= state.cells.length
  ) {
    return state
  }

  const selected = state.cells[index]!
  if (selected.state !== 'revealed' || selected.mine || selected.adjacent <= 0) {
    return state
  }

  const neighbors = getNeighborIndices(index, state.config.rows, state.config.cols)
  const flaggedCount = neighbors.reduce(
    (total, neighbor) => total + (state.cells[neighbor]!.state === 'flagged' ? 1 : 0),
    0,
  )
  if (flaggedCount !== selected.adjacent) {
    return state
  }

  let next = state
  for (const neighbor of neighbors) {
    if (next.cells[neighbor]!.state !== 'hidden') {
      continue
    }
    next = revealCell(next, neighbor)
    if (next.status === 'won' || next.status === 'lost') {
      break
    }
  }
  return next
}

export function toggleFlag(state: GameState, index: number): GameState {
  if (
    (state.status !== 'ready' && state.status !== 'playing') ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= state.cells.length
  ) {
    return state
  }

  const cell = state.cells[index]!
  if (cell.state === 'revealed') {
    return state
  }

  const cells = state.cells.map((current, cellIndex) =>
    cellIndex === index
      ? { ...current, state: current.state === 'flagged' ? ('hidden' as const) : ('flagged' as const) }
      : current,
  )
  return { ...state, cells }
}

export function getFlagCount(state: GameState): number {
  return state.cells.reduce((total, cell) => total + (cell.state === 'flagged' ? 1 : 0), 0)
}

export function getRemainingMines(state: GameState): number {
  return state.config.mines - getFlagCount(state)
}

export function getRevealedSafeCount(state: GameState): number {
  return countRevealedSafeCells(state.cells)
}
