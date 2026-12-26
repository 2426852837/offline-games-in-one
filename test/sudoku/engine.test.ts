import { describe, expect, it } from 'vitest'
import {
  SUDOKU_CELL_COUNT,
  SUDOKU_LEVELS,
  countSolutions,
  generatePuzzle,
  generateSolution,
  getConflictIndices,
  getEmptyCellCount,
  getPeerIndices,
  isSolved,
  type SudokuDifficulty,
} from '@/games/sudoku/engine'

function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0
    return state / 4_294_967_296
  }
}

const emptyBoard = () => Array.from({ length: SUDOKU_CELL_COUNT }, () => 0)

describe('sudoku difficulty presets', () => {
  it('offers easy, medium and hard levels with descending clue counts', () => {
    expect(SUDOKU_LEVELS).toEqual([
      { id: 'easy', name: '简单', clues: 40 },
      { id: 'medium', name: '中等', clues: 32 },
      { id: 'hard', name: '困难', clues: 26 },
    ])
  })
})

describe('sudoku generation', () => {
  it('generates a valid, complete 9×9 solution', () => {
    const solution = generateSolution(seededRandom(7))

    expect(solution).toHaveLength(SUDOKU_CELL_COUNT)
    expect(solution.every((value) => Number.isInteger(value) && value >= 1 && value <= 9)).toBe(true)
    expect(isSolved(solution)).toBe(true)
    expect(countSolutions(solution)).toBe(1)
  })

  it('generates uniquely solvable puzzles with the requested clue counts', () => {
    for (const level of SUDOKU_LEVELS) {
      for (const seed of [3, 29, 411]) {
        const puzzle = generatePuzzle(level.id, seededRandom(seed))
        expect(puzzle.clues).toBe(level.clues)
        expect(puzzle.puzzle.filter((value) => value !== 0)).toHaveLength(level.clues)
        expect(getEmptyCellCount(puzzle.puzzle)).toBe(SUDOKU_CELL_COUNT - level.clues)
        expect(countSolutions(puzzle.puzzle, 2)).toBe(1)
        expect(isSolved(puzzle.solution)).toBe(true)
        expect(puzzle.puzzle.every((value, index) => value === 0 || value === puzzle.solution[index])).toBe(true)
      }
    }
  })

  it('is deterministic for the same seeded random source', () => {
    const first = generatePuzzle('medium', seededRandom(555))
    const second = generatePuzzle('medium', seededRandom(555))

    expect(second).toEqual(first)
  })
})

describe('sudoku validation', () => {
  it('finds the 20 row, column and box peers of a cell without including itself', () => {
    const peers = getPeerIndices(40)
    expect(peers).toHaveLength(20)
    expect(new Set(peers).size).toBe(20)
    expect(peers).not.toContain(40)
    expect(peers).toContain(4)
    expect(peers).toContain(76)
    expect(peers).toContain(42)
  })

  it('counts multiple solutions, stops at the requested limit, and rejects broken boards', () => {
    expect(countSolutions(emptyBoard(), 2)).toBe(2)
    expect(countSolutions(emptyBoard(), 1)).toBe(1)
    expect(countSolutions(emptyBoard().slice(0, 80), 2)).toBe(0)

    const invalid = emptyBoard()
    invalid[0] = 5
    invalid[1] = 5
    expect(countSolutions(invalid, 2)).toBe(0)
  })

  it('marks every participating cell of a row, column or box conflict', () => {
    const values = emptyBoard()
    values[0] = 5
    values[1] = 5
    values[9] = 5
    values[10] = 5

    expect(getConflictIndices(values)).toEqual([0, 1, 9, 10])
  })

  it('recognises a solved board only when it is full and conflict-free', () => {
    const solution = generateSolution(seededRandom(99))
    expect(isSolved(solution)).toBe(true)

    const incomplete = [...solution]
    incomplete[80] = 0
    expect(isSolved(incomplete)).toBe(false)

    const conflicting = [...solution]
    conflicting[1] = conflicting[0]!
    expect(isSolved(conflicting)).toBe(false)
    expect(getConflictIndices(conflicting).length).toBeGreaterThanOrEqual(2)
  })
})

describe('sudoku level helpers', () => {
  it('reports the number of empty cells', () => {
    const values = generatePuzzle('easy', seededRandom(1)).puzzle
    expect(getEmptyCellCount(values)).toBe(SUDOKU_CELL_COUNT - 40)
    expect(getEmptyCellCount(generateSolution(seededRandom(2)))).toBe(0)
  })

  it('supports all difficulty ids', () => {
    const ids: SudokuDifficulty[] = ['easy', 'medium', 'hard']
    expect(ids.map((id) => SUDOKU_LEVELS.find((level) => level.id === id)?.name)).toEqual([
      '简单',
      '中等',
      '困难',
    ])
  })
})
