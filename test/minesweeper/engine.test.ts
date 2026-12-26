import { describe, expect, it } from 'vitest'
import {
  MAX_SIDE,
  MIN_SIDE,
  PRESETS,
  chordReveal,
  createGame,
  findPreset,
  getFlagCount,
  getNeighborIndices,
  getRemainingMines,
  revealCell,
  toggleFlag,
  validateConfig,
  type Cell,
  type GameConfig,
  type GameState,
} from '@/games/minesweeper/engine'

function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0
    return state / 4_294_967_296
  }
}

function makeState(rows: number, cols: number, mineIndices: readonly number[]): GameState {
  const cells: Cell[] = Array.from({ length: rows * cols }, () => ({
    mine: false,
    adjacent: 0,
    state: 'hidden',
  }))
  for (const index of mineIndices) {
    cells[index]!.mine = true
  }
  for (const index of mineIndices) {
    for (const neighbor of getNeighborIndices(index, rows, cols)) {
      cells[neighbor]!.adjacent += 1
    }
  }

  return {
    config: { rows, cols, mines: mineIndices.length },
    cells,
    status: 'playing',
    minesPlaced: true,
    explodedIndex: null,
  }
}

describe('minesweeper presets and validation', () => {
  it('offers beginner, intermediate, expert, and custom difficulty', () => {
    expect(PRESETS).toEqual([
      { id: 'beginner', name: '初级', rows: 9, cols: 9, mines: 10 },
      { id: 'intermediate', name: '中级', rows: 16, cols: 16, mines: 40 },
      { id: 'expert', name: '高级', rows: 30, cols: 16, mines: 99 },
    ])
    expect(findPreset({ rows: 16, cols: 16, mines: 40 })).toBe('intermediate')
    expect(findPreset({ rows: 8, cols: 8, mines: 10 })).toBeNull()
  })

  it('accepts only sane custom dimensions and mine counts', () => {
    expect(validateConfig({ rows: MIN_SIDE, cols: MIN_SIDE, mines: 1 })).toBeNull()
    expect(validateConfig({ rows: MAX_SIDE, cols: MAX_SIDE, mines: 891 })).toBeNull()
    expect(validateConfig({ rows: 4, cols: 9, mines: 10 })).toContain('行数')
    expect(validateConfig({ rows: 9, cols: 31, mines: 10 })).toContain('列数')
    expect(validateConfig({ rows: 9, cols: 9, mines: 0 })).toContain('雷数')
    expect(validateConfig({ rows: 9, cols: 9, mines: 73 })).toContain('1–72')
    expect(validateConfig({ rows: 9, cols: 9, mines: 1.5 })).toContain('雷数')
  })

  it('rejects invalid configs when creating a board', () => {
    expect(() => createGame({ rows: 4, cols: 9, mines: 1 })).toThrow(RangeError)
  })
})

describe('board setup', () => {
  it('first click is safe and its neighbors are safe too', () => {
    const config: GameConfig = { rows: 9, cols: 9, mines: 10 }
    for (const clickIndex of [0, 4, 40, 80]) {
      const state = revealCell(createGame(config), clickIndex, seededRandom(123 + clickIndex))

      expect(state.minesPlaced).toBe(true)
      expect(state.cells[clickIndex]).toMatchObject({ mine: false, state: 'revealed' })
      for (const neighbor of getNeighborIndices(clickIndex, config.rows, config.cols)) {
        expect(state.cells[neighbor]!.mine).toBe(false)
      }
      expect(state.cells.filter((cell) => cell.mine)).toHaveLength(config.mines)
    }
  })

  it('neighbors do not wrap around board edges', () => {
    expect(getNeighborIndices(0, 5, 5)).toEqual([1, 5, 6])
    expect(getNeighborIndices(4, 5, 5)).toEqual([3, 8, 9])
    expect(getNeighborIndices(20, 5, 5)).toEqual([15, 16, 21])
    expect(getNeighborIndices(24, 5, 5)).toEqual([18, 19, 23])
  })

  it('reveals the connected zero area and stops at numbered cells', () => {
    const state = revealCell(makeState(5, 5, [11, 13]), 0)

    expect(state.status).toBe('playing')
    expect(state.cells.slice(0, 10).every((cell) => cell.state === 'revealed')).toBe(true)
    expect(state.cells.slice(15).every((cell) => cell.state === 'hidden')).toBe(true)
    expect(state.cells[12]).toMatchObject({ adjacent: 2, state: 'hidden' })
  })

  it('wins when every safe cell is revealed and marks all remaining mines', () => {
    const state = revealCell(makeState(5, 5, [24]), 0)

    expect(state.status).toBe('won')
    expect(state.cells.filter((cell) => cell.state === 'revealed')).toHaveLength(24)
    expect(state.cells[24]).toMatchObject({ mine: true, state: 'flagged' })
    expect(getRemainingMines(state)).toBe(0)
  })
})

describe('flags and failure', () => {
  it('toggles flags only on hidden cells and does not start the timer', () => {
    let state = createGame({ rows: 5, cols: 5, mines: 1 })

    state = toggleFlag(state, 0)
    expect(state.cells[0]!.state).toBe('flagged')
    expect(getFlagCount(state)).toBe(1)
    expect(state.status).toBe('ready')
    expect(revealCell(state, 0)).toBe(state)

    state = toggleFlag(state, 0)
    expect(state.cells[0]!.state).toBe('hidden')
    expect(getRemainingMines(state)).toBe(1)
  })

  it('reveals all mines on loss and records the exploded cell', () => {
    let state = makeState(5, 5, [11, 13])
    state = toggleFlag(state, 11)
    const next = revealCell(state, 13)

    expect(next.status).toBe('lost')
    expect(next.explodedIndex).toBe(13)
    expect(next.cells[11]!.state).toBe('flagged')
    expect(next.cells[13]).toMatchObject({ mine: true, state: 'revealed' })
    expect(revealCell(next, 0)).toBe(next)
    expect(toggleFlag(next, 0)).toBe(next)
  })

  it('does not reveal flagged cells or reveal flagged puzzle entries during flood fill', () => {
    let state = createGame({ rows: 5, cols: 5, mines: 1 })
    state = toggleFlag(state, 0)
    state = revealCell(state, 1, seededRandom(1))
    expect(state.cells[0]!.state).toBe('flagged')
  })
})

describe('double-click chord', () => {
  it('chords a numbered cell only when its flag count matches', () => {
    let state = makeState(5, 5, [11, 13])
    state = revealCell(state, 6)

    expect(state.cells[6]).toMatchObject({ adjacent: 1, state: 'revealed' })
    expect(chordReveal(state, 6)).toBe(state)

    state = toggleFlag(state, 11)
    const next = chordReveal(state, 6)

    expect(next).not.toBe(state)
    expect(next.status).toBe('playing')
    for (const neighbor of getNeighborIndices(6, 5, 5)) {
      expect(next.cells[neighbor]!.state).toBe(neighbor === 11 ? 'flagged' : 'revealed')
    }
    expect(next.cells[13]!.state).toBe('hidden')
  })

  it('ignores hidden numbers, zeros and finished boards', () => {
    let state = makeState(5, 5, [11, 13])

    expect(chordReveal(state, 6)).toBe(state)

    state = revealCell(state, 0)
    expect(chordReveal(state, 0)).toBe(state)

    const lost = revealCell(state, 11)
    expect(lost.status).toBe('lost')
    expect(chordReveal(lost, 0)).toBe(lost)
  })

  it('loses when incorrect flags make the count match', () => {
    let state = makeState(5, 5, [11, 13])
    state = revealCell(state, 7)
    state = toggleFlag(state, 6)
    state = toggleFlag(state, 11)

    const next = chordReveal(state, 7)

    expect(next.status).toBe('lost')
    expect(next.explodedIndex).toBe(13)
  })

  it('wins when the chord uncovers the last safe cells', () => {
    const base = makeState(5, 5, [12])
    const target = 6
    const neighbors = new Set(getNeighborIndices(target, 5, 5))
    const prepared: GameState = {
      ...base,
      cells: base.cells.map((cell, index) => {
        if (index === target) {
          return { ...cell, state: 'revealed' as const }
        }
        if (cell.mine) {
          return { ...cell, state: 'flagged' as const }
        }
        if (neighbors.has(index)) {
          return cell
        }
        return { ...cell, state: 'revealed' as const }
      }),
    }

    const next = chordReveal(prepared, target)

    expect(next.status).toBe('won')
    expect(
      next.cells.every((cell) =>
        cell.mine ? cell.state === 'flagged' : cell.state === 'revealed',
      ),
    ).toBe(true)
  })
})
