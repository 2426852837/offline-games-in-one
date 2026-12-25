export const BOARD_SIZE = 4
export const WIN_VALUE = 2048

export type Direction = 'up' | 'down' | 'left' | 'right'
export type GameStatus = 'playing' | 'won' | 'over'

export interface Tile {
  id: number
  value: number
  row: number
  col: number
}

export interface GameState {
  tiles: Tile[]
  score: number
  moves: number
  nextId: number
  status: GameStatus
  /** True once the player has chosen to keep going after reaching 2048. */
  hasWon: boolean
}

/** A merged tile on its way from its old cell to the merge destination. */
export interface Ghost {
  id: number
  value: number
  fromRow: number
  fromCol: number
  row: number
  col: number
}

export interface MoveOutcome {
  state: GameState
  ghosts: Ghost[]
  gained: number
  spawnedId: number | null
  mergedIds: number[]
}

interface Position {
  row: number
  col: number
}

type Random = () => number

function coordinates(direction: Direction, line: number): Position[] {
  const forward = [0, 1, 2, 3] as const
  const backward = [3, 2, 1, 0] as const

  switch (direction) {
    case 'left':
      return forward.map((col) => ({ row: line, col }))
    case 'right':
      return backward.map((col) => ({ row: line, col }))
    case 'up':
      return forward.map((row) => ({ row, col: line }))
    case 'down':
      return backward.map((row) => ({ row, col: line }))
  }
}

function cellKey(row: number, col: number): number {
  return row * BOARD_SIZE + col
}

function clampRandom(random: Random): number {
  return Math.max(0, Math.min(1, random()))
}

export function getEmptyCells(tiles: readonly Tile[]): Position[] {
  const occupied = new Set(tiles.map((tile) => cellKey(tile.row, tile.col)))
  const empty: Position[] = []

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (!occupied.has(cellKey(row, col))) {
        empty.push({ row, col })
      }
    }
  }

  return empty
}

export function spawnRandomTile(
  tiles: readonly Tile[],
  nextId: number,
  random: Random = Math.random,
): { tile: Tile; nextId: number } | null {
  const empty = getEmptyCells(tiles)
  if (empty.length === 0) {
    return null
  }

  const index = Math.min(empty.length - 1, Math.floor(clampRandom(random) * empty.length))
  const position = empty[index]!
  const value = clampRandom(random) < 0.9 ? 2 : 4

  return {
    tile: { id: nextId, value, row: position.row, col: position.col },
    nextId: nextId + 1,
  }
}

export function createInitialState(random: Random = Math.random, firstId = 1): GameState {
  const tiles: Tile[] = []
  let nextId = firstId

  for (let count = 0; count < 2; count += 1) {
    const spawned = spawnRandomTile(tiles, nextId, random)
    if (!spawned) {
      break
    }
    tiles.push(spawned.tile)
    nextId = spawned.nextId
  }

  return {
    tiles,
    score: 0,
    moves: 0,
    nextId,
    status: 'playing',
    hasWon: false,
  }
}

export function hasAvailableMove(tiles: readonly Tile[]): boolean {
  if (tiles.length < BOARD_SIZE * BOARD_SIZE) {
    return true
  }

  const grid: Array<Array<number | undefined>> = Array.from(
    { length: BOARD_SIZE },
    () => Array<number | undefined>(BOARD_SIZE).fill(undefined),
  )

  for (const tile of tiles) {
    grid[tile.row]![tile.col] = tile.value
  }

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const value = grid[row]![col]
      if (col + 1 < BOARD_SIZE && value === grid[row]![col + 1]) {
        return true
      }
      if (row + 1 < BOARD_SIZE && value === grid[row + 1]![col]) {
        return true
      }
    }
  }

  return false
}

/**
 * Slides and merges every line in the requested direction. Each tile merges
 * at most once per move, so [2, 2, 4, 0] becomes [4, 4, 0, 0], never [8, 0, 0, 0].
 */
export function applyMove(
  state: GameState,
  direction: Direction,
  random: Random = Math.random,
): MoveOutcome | null {
  if (state.status !== 'playing') {
    return null
  }

  const byCell = new Map<number, Tile>()
  for (const tile of state.tiles) {
    byCell.set(cellKey(tile.row, tile.col), tile)
  }

  const nextTiles: Tile[] = []
  const ghosts: Ghost[] = []
  const mergedIds: number[] = []
  let nextId = state.nextId
  let gained = 0
  let moved = false

  for (let line = 0; line < BOARD_SIZE; line += 1) {
    const cells = coordinates(direction, line)
    const items: Tile[] = []
    for (const cell of cells) {
      const tile = byCell.get(cellKey(cell.row, cell.col))
      if (tile) {
        items.push(tile)
      }
    }

    let outIndex = 0
    let index = 0

    while (index < items.length) {
      const first = items[index]!
      const second = items[index + 1]
      const target = cells[outIndex]!

      if (second && second.value === first.value) {
        const value = first.value * 2
        moved = true
        gained += value

        ghosts.push(
          {
            id: first.id,
            value: first.value,
            fromRow: first.row,
            fromCol: first.col,
            row: target.row,
            col: target.col,
          },
          {
            id: second.id,
            value: second.value,
            fromRow: second.row,
            fromCol: second.col,
            row: target.row,
            col: target.col,
          },
        )

        const mergedTile: Tile = {
          id: nextId,
          value,
          row: target.row,
          col: target.col,
        }
        nextId += 1
        nextTiles.push(mergedTile)
        mergedIds.push(mergedTile.id)
        index += 2
      } else {
        if (first.row !== target.row || first.col !== target.col) {
          moved = true
        }
        nextTiles.push({
          id: first.id,
          value: first.value,
          row: target.row,
          col: target.col,
        })
        index += 1
      }

      outIndex += 1
    }
  }

  if (!moved) {
    return null
  }

  const spawned = spawnRandomTile(nextTiles, nextId, random)
  if (spawned) {
    nextTiles.push(spawned.tile)
    nextId = spawned.nextId
  }

  const score = state.score + gained
  let status: GameStatus = 'playing'
  if (!state.hasWon && nextTiles.some((tile) => tile.value >= WIN_VALUE)) {
    status = 'won'
  } else if (!hasAvailableMove(nextTiles)) {
    status = 'over'
  }

  return {
    state: {
      tiles: nextTiles,
      score,
      moves: state.moves + 1,
      nextId,
      status,
      hasWon: state.hasWon,
    },
    ghosts,
    gained,
    spawnedId: spawned?.tile.id ?? null,
    mergedIds,
  }
}

export function continueAfterWin(state: GameState): GameState {
  if (state.status !== 'won') {
    return state
  }

  return {
    ...state,
    hasWon: true,
    status: hasAvailableMove(state.tiles) ? 'playing' : 'over',
  }
}

export function getLargestTile(tiles: readonly Tile[]): number {
  return tiles.reduce((largest, tile) => Math.max(largest, tile.value), 0)
}
