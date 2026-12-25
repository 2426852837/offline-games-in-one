import { describe, expect, it } from 'vitest'
import {
  applyMove,
  continueAfterWin,
  createInitialState,
  getEmptyCells,
  hasAvailableMove,
  spawnRandomTile,
  type GameState,
  type Tile,
} from '@/games/2048/engine'

function sequence(values: number[]): () => number {
  let index = 0
  return () => values[Math.min(index++, values.length - 1)] ?? 0
}

function makeState(rows: number[][], overrides: Partial<GameState> = {}): GameState {
  const tiles: Tile[] = []
  let nextId = 1

  rows.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      if (value > 0) {
        tiles.push({ id: nextId++, value, row: rowIndex, col: colIndex })
      }
    })
  })

  return {
    tiles,
    score: 0,
    moves: 0,
    nextId,
    status: 'playing',
    hasWon: false,
    ...overrides,
  }
}

function valuesAt(tiles: readonly Tile[], row: number, col: number): number | undefined {
  return tiles.find((tile) => tile.row === row && tile.col === col)?.value
}

function withoutSpawn(state: GameState, spawnedId: number | null): Tile[] {
  return state.tiles.filter((tile) => tile.id !== spawnedId)
}

const EMPTY_ROW = [0, 0, 0, 0]

describe('spawning', () => {
  it('creates a new game with two tiles in empty cells', () => {
    const state = createInitialState(sequence([0, 0, 0, 0.95]))

    expect(state.tiles).toEqual([
      { id: 1, value: 2, row: 0, col: 0 },
      { id: 2, value: 4, row: 0, col: 1 },
    ])
    expect(state).toMatchObject({
      score: 0,
      moves: 0,
      nextId: 3,
      status: 'playing',
      hasWon: false,
    })
  })

  it('places a 4 ten percent of the time and respects the random boundary', () => {
    const two = spawnRandomTile([], 7, sequence([0, 0.899]))
    const four = spawnRandomTile([], 7, sequence([0, 0.9]))

    expect(two?.tile.value).toBe(2)
    expect(four?.tile.value).toBe(4)
  })

  it('picks the last empty cell when random returns its upper boundary', () => {
    const tileAtOrigin: Tile = { id: 1, value: 2, row: 0, col: 0 }
    const spawned = spawnRandomTile([tileAtOrigin], 2, sequence([0.999, 0.5]))

    expect(spawned?.tile).toMatchObject({ id: 2, value: 2, row: 3, col: 3 })
    expect(getEmptyCells([tileAtOrigin])).toHaveLength(15)
  })

  it('returns null when the board is full', () => {
    const full = makeState([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 8],
    ])

    expect(getEmptyCells(full.tiles)).toEqual([])
    expect(spawnRandomTile(full.tiles, full.nextId)).toBeNull()
  })
})

describe('moving and merging', () => {
  it('merges a pair once without chaining into the next tile', () => {
    const state = makeState([[2, 2, 4, 0], EMPTY_ROW, EMPTY_ROW, EMPTY_ROW])
    const outcome = applyMove(state, 'left', sequence([0, 0]))

    expect(outcome).not.toBeNull()
    const stable = withoutSpawn(outcome!.state, outcome!.spawnedId)
    expect(stable.map(({ value, row, col }) => ({ value, row, col }))).toEqual([
      { value: 4, row: 0, col: 0 },
      { value: 4, row: 0, col: 1 },
    ])
    expect(outcome!.gained).toBe(4)
    expect(outcome!.state.score).toBe(4)
    expect(outcome!.state.moves).toBe(1)
  })

  it('merges all pairs independently in a full row', () => {
    const state = makeState([[2, 2, 2, 2], EMPTY_ROW, EMPTY_ROW, EMPTY_ROW])
    const outcome = applyMove(state, 'left', () => 0)!
    const stable = withoutSpawn(outcome.state, outcome.spawnedId)

    expect(stable.map(({ value, col }) => ({ value, col }))).toEqual([
      { value: 4, col: 0 },
      { value: 4, col: 1 },
    ])
    expect(outcome.gained).toBe(8)
    expect(outcome.mergedIds).toHaveLength(2)
    expect(outcome.ghosts).toHaveLength(4)
  })

  it('stops after the first pair when the leftover is a different tile', () => {
    const state = makeState([[2, 2, 4, 4], EMPTY_ROW, EMPTY_ROW, EMPTY_ROW])
    const outcome = applyMove(state, 'left', () => 0)!
    const stable = withoutSpawn(outcome.state, outcome.spawnedId)

    expect(stable.map(({ value, col }) => ({ value, col }))).toEqual([
      { value: 4, col: 0 },
      { value: 8, col: 1 },
    ])
    expect(outcome.gained).toBe(12)
  })

  it('slides tiles without merging when no pair matches', () => {
    const state = makeState([[0, 2, 0, 4], EMPTY_ROW, EMPTY_ROW, EMPTY_ROW])
    const outcome = applyMove(state, 'left', () => 0)!
    const stable = withoutSpawn(outcome.state, outcome.spawnedId)

    expect(stable.map(({ value, col }) => ({ value, col }))).toEqual([
      { value: 2, col: 0 },
      { value: 4, col: 1 },
    ])
    expect(outcome.gained).toBe(0)
    expect(outcome.ghosts).toEqual([])
    expect(outcome.mergedIds).toEqual([])
    expect(outcome.state.moves).toBe(1)
    expect(outcome.state.score).toBe(0)
  })

  it('keeps tile identity when a tile only slides and replaces merged tiles', () => {
    const state = makeState([[2, 2, 4, 0], EMPTY_ROW, EMPTY_ROW, EMPTY_ROW])
    const original = state.tiles
    const outcome = applyMove(state, 'left', () => 0)!
    const stable = withoutSpawn(outcome.state, outcome.spawnedId)
    const merged = stable.find((tile) => tile.col === 0)!
    const untouched = stable.find((tile) => tile.col === 1)!

    expect(outcome.ghosts.map((ghost) => ghost.id).sort()).toEqual([original[0]!.id, original[1]!.id].sort())
    expect(outcome.mergedIds).toEqual([merged.id])
    expect([original[0]!.id, original[1]!.id]).not.toContain(merged.id)
    expect(untouched.id).toBe(original[2]!.id)
    expect(outcome.spawnedId).not.toBeNull()
    expect(original.map((tile) => tile.id)).not.toContain(outcome.spawnedId)
  })

  it('moves and merges in every direction', () => {
    const right = applyMove(
      makeState([[2, 2, 4, 0], EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]),
      'right',
      () => 0,
    )!
    const rightTiles = withoutSpawn(right.state, right.spawnedId).sort((a, b) => a.col - b.col)
    expect(rightTiles.map(({ value, col }) => ({ value, col }))).toEqual([
      { value: 4, col: 2 },
      { value: 4, col: 3 },
    ])

    const upState = makeState([
      [2, 0, 0, 0],
      [2, 0, 0, 0],
      [4, 0, 0, 0],
      EMPTY_ROW,
    ])
    const up = applyMove(upState, 'up', () => 0)!
    expect(withoutSpawn(up.state, up.spawnedId).map(({ value, row }) => ({ value, row }))).toEqual([
      { value: 4, row: 0 },
      { value: 4, row: 1 },
    ])

    const downState = makeState([
      [2, 0, 0, 0],
      [2, 0, 0, 0],
      [4, 0, 0, 0],
      EMPTY_ROW,
    ])
    const down = applyMove(downState, 'down', () => 0)!
    const downTiles = withoutSpawn(down.state, down.spawnedId).sort((a, b) => a.row - b.row)
    expect(downTiles.map(({ value, row }) => ({ value, row }))).toEqual([
      { value: 4, row: 2 },
      { value: 4, row: 3 },
    ])
  })

  it('reports ghost destinations and preserves unique tile ids', () => {
    const state = makeState([[2, 2, 4, 0], EMPTY_ROW, EMPTY_ROW, EMPTY_ROW])
    const outcome = applyMove(state, 'left', () => 0)!
    const ids = outcome.state.tiles.map((tile) => tile.id)

    expect(new Set(ids).size).toBe(ids.length)
    expect(Math.max(...ids)).toBe(outcome.state.nextId - 1)
    expect(outcome.ghosts[0]).toMatchObject({
      id: state.tiles[0]!.id,
      value: 2,
      fromRow: 0,
      fromCol: 0,
      row: 0,
      col: 0,
    })
    expect(outcome.ghosts[1]).toMatchObject({
      id: state.tiles[1]!.id,
      fromRow: 0,
      fromCol: 1,
      row: 0,
      col: 0,
    })
  })

  it('adds a new tile after every valid move', () => {
    const state = makeState([[0, 2, 0, 4], EMPTY_ROW, EMPTY_ROW, EMPTY_ROW])
    const outcome = applyMove(state, 'left', sequence([0, 0.9]))!
    const spawned = outcome.state.tiles.find((tile) => tile.id === outcome.spawnedId)

    expect(spawned).toBeDefined()
    expect(spawned?.value).toBe(4)
    expect(getEmptyCells(outcome.state.tiles)).toHaveLength(13)
  })

  it('rejects a move that changes nothing', () => {
    const packedTopLeft = makeState([[2, 4, 8, 16], EMPTY_ROW, EMPTY_ROW, EMPTY_ROW])
    const packedBottomRight = makeState([EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, [2, 4, 8, 16]])
    const dead = makeState([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 8],
    ])

    expect(applyMove(packedTopLeft, 'left')).toBeNull()
    expect(applyMove(packedTopLeft, 'up')).toBeNull()
    expect(applyMove(packedBottomRight, 'right')).toBeNull()
    expect(applyMove(packedBottomRight, 'down')).toBeNull()
    for (const direction of ['left', 'right', 'up', 'down'] as const) {
      expect(applyMove(dead, direction)).toBeNull()
    }
    expect(applyMove(makeState([EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]), 'left')).toBeNull()
  })

  it('rejects moves while a result dialog is open', () => {
    const state = makeState([[2, 2, 0, 0], EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], { status: 'over' })
    const won = { ...state, status: 'won' as const }

    expect(applyMove(state, 'left')).toBeNull()
    expect(applyMove(won, 'left')).toBeNull()
  })
})

describe('game status', () => {
  it('marks a full board with no matching neighbours as over', () => {
    const dead = makeState([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 8],
    ])
    expect(hasAvailableMove(dead.tiles)).toBe(false)

    const beforeLosingMove = makeState([
      [4, 4, 2, 4],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
    ])
    const outcome = applyMove(beforeLosingMove, 'left', sequence([0, 0]))!

    expect(outcome.state.status).toBe('over')
    expect(valuesAt(outcome.state.tiles, 0, 0)).toBe(8)
    expect(valuesAt(outcome.state.tiles, 0, 3)).toBe(2)
    expect(outcome.state.tiles).toHaveLength(16)
    expect(hasAvailableMove(outcome.state.tiles)).toBe(false)
  })

  it('detects available moves when the board has an empty cell or an equal neighbour', () => {
    expect(hasAvailableMove([])).toBe(true)

    const fullWithPair = makeState([
      [2, 2, 4, 8],
      [4, 8, 2, 4],
      [2, 4, 8, 2],
      [4, 2, 4, 8],
    ])
    expect(hasAvailableMove(fullWithPair.tiles)).toBe(true)
  })

  it('announces a win once, then keeps playing after continuing', () => {
    const state = makeState([
      [1024, 1024, 2, 4],
      EMPTY_ROW,
      EMPTY_ROW,
      EMPTY_ROW,
    ])
    const outcome = applyMove(state, 'left', () => 0)!

    expect(outcome.state.status).toBe('won')
    expect(outcome.state.hasWon).toBe(false)
    expect(valuesAt(outcome.state.tiles, 0, 0)).toBe(2048)
    expect(applyMove(outcome.state, 'down')).toBeNull()

    const continued = continueAfterWin(outcome.state)
    expect(continued).toMatchObject({ status: 'playing', hasWon: true })

    const next = applyMove(continued, 'down', () => 0)!
    expect(next.state.status).toBe('playing')
    expect(next.state.hasWon).toBe(true)
  })

  it('does not trigger the win dialog a second time', () => {
    const state = makeState([[1024, 1024, 2, 4], EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], {
      hasWon: true,
    })
    const outcome = applyMove(state, 'left', () => 0)!

    expect(outcome.state.status).toBe('playing')
    expect(valuesAt(outcome.state.tiles, 0, 0)).toBe(2048)
  })

  it('turns straight into game over after continuing if no move remains', () => {
    const dead = makeState(
      [
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 8],
      ],
      { status: 'won' },
    )

    expect(continueAfterWin(dead)).toMatchObject({ status: 'over', hasWon: true })
  })

  it('accumulates score and move count across turns', () => {
    const state = makeState([[2, 2, 4, 0], EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], {
      score: 100,
      moves: 8,
      hasWon: true,
    })
    const outcome = applyMove(state, 'left', () => 0)!

    expect(outcome.state.score).toBe(104)
    expect(outcome.state.moves).toBe(9)
    expect(outcome.state.hasWon).toBe(true)
  })
})
