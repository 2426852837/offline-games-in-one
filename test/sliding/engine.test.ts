import { describe, expect, it } from 'vitest'
import {
  SLIDING_MAX_SIZE,
  SLIDING_MIN_SIZE,
  SLIDING_PRESETS,
  createSolvedBoard,
  getMovableIndices,
  isSolvable,
  isSolved,
  isValidBoard,
  moveBoardByDirection,
  moveTile,
  shuffleBoard,
  validateCustomSize,
} from '@/games/sliding/engine'

function seeded(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0
    return state / 4_294_967_296
  }
}

describe('sliding puzzle presets and sizes', () => {
  it('uses 3x3, 5x5 and 7x7 presets and accepts custom sides from 2 to 10', () => {
    expect(SLIDING_PRESETS.map((preset) => preset.size)).toEqual([3, 5, 7])
    expect(SLIDING_PRESETS.map((preset) => preset.id)).toEqual(['3x3', '5x5', '7x7'])
    expect(SLIDING_MIN_SIZE).toBe(2)
    expect(SLIDING_MAX_SIZE).toBe(10)

    for (let size = SLIDING_MIN_SIZE; size <= SLIDING_MAX_SIZE; size += 1) {
      expect(validateCustomSize(size)).toBeNull()
    }
    for (const size of [1, 0, -1, 11, 4.5, Number.NaN]) {
      expect(validateCustomSize(size)).toContain('2–10')
    }
  })
})

describe('sliding puzzle solved state', () => {
  it('builds the ordered 1..N-1 board with the blank at the bottom-right', () => {
    expect(createSolvedBoard(3)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 0])
    expect(createSolvedBoard(2)).toEqual([1, 2, 3, 0])
    const board = createSolvedBoard(5)
    expect(board).toHaveLength(25)
    expect(board.slice(-2)).toEqual([24, 0])
    expect(isSolved(board, 5)).toBe(true)
  })

  it('rejects a changed board as solved', () => {
    const board = createSolvedBoard(3)
    board[0] = 2
    board[1] = 1
    expect(isSolved(board, 3)).toBe(false)
    expect(isSolved([1, 2, 3], 3)).toBe(false)
    expect(isSolved([1, 1, 3, 0], 2)).toBe(false)
  })
})

describe('sliding puzzle solvability', () => {
  it('uses inversion parity for odd boards', () => {
    expect(isSolvable(createSolvedBoard(3), 3)).toBe(true)
    expect(isSolvable([2, 1, 3, 4, 5, 6, 7, 8, 0], 3)).toBe(false)
    expect(isSolvable(moveTile(createSolvedBoard(3), 3, 7)!, 3)).toBe(true)
  })

  it('uses inversions plus the blank row for even boards', () => {
    expect(isSolvable(createSolvedBoard(2), 2)).toBe(true)
    expect(isSolvable([2, 1, 3, 0], 2)).toBe(false)
    expect(isSolvable([1, 2, 0, 3], 2)).toBe(true)

    const solved4 = createSolvedBoard(4)
    const swapped4 = [...solved4]
    swapped4[0] = 2
    swapped4[1] = 1
    expect(isSolvable(swapped4, 4)).toBe(false)
    expect(isSolvable(moveBoardByDirection(solved4, 4, 'down')!, 4)).toBe(true)
  })

  it('returns false for an invalid board or invalid size', () => {
    expect(isSolvable([1, 1, 2, 3, 0], 2)).toBe(false)
    expect(isSolvable([1, 2, 3, 0, 4], 2)).toBe(false)
    expect(isSolvable(createSolvedBoard(3), 1)).toBe(false)
    expect(isValidBoard(createSolvedBoard(3), 3)).toBe(true)
  })
})

describe('sliding puzzle shuffling', () => {
  it('shuffles to solvable, unsolved permutations for every supported size', () => {
    for (const size of [2, 3, 4, 5, 7, 10]) {
      for (let seed = 1; seed <= 12; seed += 1) {
        const board = shuffleBoard(size, seeded(seed))
        expect(board).toHaveLength(size * size)
        expect(isValidBoard(board, size)).toBe(true)
        expect(isSolvable(board, size)).toBe(true)
        expect(isSolved(board, size)).toBe(false)
      }
    }
  })

  it('is deterministic for a seeded random source', () => {
    expect(shuffleBoard(5, seeded(42))).toEqual(shuffleBoard(5, seeded(42)))
    expect(shuffleBoard(3, seeded(3))).not.toEqual(shuffleBoard(3, seeded(4)))
  })

  it('rejects unsupported sizes', () => {
    expect(() => shuffleBoard(1)).toThrow(RangeError)
    expect(() => shuffleBoard(11)).toThrow(RangeError)
    expect(() => shuffleBoard(3.5)).toThrow(RangeError)
  })
})

describe('sliding puzzle moves', () => {
  it('lists only orthogonal tiles next to the blank as movable', () => {
    expect(getMovableIndices(createSolvedBoard(3), 3).sort((a, b) => a - b)).toEqual([5, 7])
    const centerBlank = createSolvedBoard(3)
    centerBlank[4] = 0
    centerBlank[8] = 5
    expect(getMovableIndices(centerBlank, 3).sort((a, b) => a - b)).toEqual([1, 3, 5, 7])
    expect(getMovableIndices([1, 2], 3)).toEqual([])
  })

  it('moves an adjacent tile into the blank without mutating the source board', () => {
    const solved = createSolvedBoard(3)
    const moved = moveTile(solved, 3, 5)
    expect(moved).toEqual([1, 2, 3, 4, 5, 0, 7, 8, 6])
    expect(solved).toEqual(createSolvedBoard(3))
    expect(moveTile(moved!, 3, 8)).toEqual(solved)
  })

  it('rejects non-adjacent tiles, blanks and invalid indices', () => {
    const solved = createSolvedBoard(3)
    expect(moveTile(solved, 3, 0)).toBeNull()
    expect(moveTile(solved, 3, 4)).toBeNull()
    expect(moveTile(solved, 3, 8)).toBeNull()
    expect(moveTile(solved, 3, 9)).toBeNull()
    expect(moveTile(solved, 3, -1)).toBeNull()
    expect(moveTile(solved, 3, 5.5)).toBeNull()
    expect(moveTile([1, 2, 3], 3, 1)).toBeNull()
  })

  it('supports tile-direction keyboard moves without wrapping around rows', () => {
    const solved = createSolvedBoard(3)
    const afterDown = moveBoardByDirection(solved, 3, 'down')
    expect(afterDown).toEqual(moveTile(solved, 3, 5))
    expect(moveBoardByDirection(afterDown!, 3, 'up')).toEqual(solved)
    expect(moveBoardByDirection(solved, 3, 'right')).toEqual(moveTile(solved, 3, 7))
    expect(moveBoardByDirection(solved, 3, 'up')).toBeNull()
    expect(moveBoardByDirection(solved, 3, 'left')).toBeNull()

    const blankAtRowEnd = createSolvedBoard(3)
    blankAtRowEnd[2] = 0
    blankAtRowEnd[8] = 3
    expect(moveBoardByDirection(blankAtRowEnd, 3, 'left')).toBeNull()
    expect(moveBoardByDirection(blankAtRowEnd, 3, 'down')).toBeNull()
  })
})
