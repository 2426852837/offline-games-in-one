import { describe, expect, it } from 'vitest'
import { generatePuzzle, type SudokuDifficulty } from '@/games/sudoku/engine'
import {
  parseSessions,
  type SavedSudokuSlot,
  type SudokuSessionsState,
} from '@/games/sudoku/storage'

function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0
    return state / 4_294_967_296
  }
}

function makeSlot(seed: number, difficulty: SudokuDifficulty): SavedSudokuSlot {
  const puzzle = generatePuzzle(difficulty, seededRandom(seed))
  return {
    initial: puzzle.puzzle,
    solution: puzzle.solution,
    values: [...puzzle.puzzle],
    notes: Array.from({ length: 81 }, () => 0),
    elapsedSeconds: 12,
  }
}

function encode(active: unknown, slots: unknown): string {
  return JSON.stringify({ version: 1, active, slots })
}

function makeState(difficulty: SudokuDifficulty = 'easy'): SudokuSessionsState {
  return {
    active: difficulty,
    slots: { [difficulty]: makeSlot(50, difficulty) },
  }
}

describe('sudoku saved sessions', () => {
  it('round-trips multiple difficulty slots with notes and timing', () => {
    const easy = makeSlot(1, 'easy')
    const hard = makeSlot(2, 'hard')
    const editable = easy.initial.indexOf(0)
    const noteCell = easy.initial.lastIndexOf(0)
    easy.values[editable] = easy.solution[editable]!
    easy.notes[noteCell] = (1 << 0) | (1 << 3) | (1 << 8)
    hard.elapsedSeconds = 77

    const state: SudokuSessionsState = {
      active: 'easy',
      slots: { easy, hard },
    }

    expect(parseSessions(encode(state.active, state.slots))).toEqual(state)
  })

  it('rejects malformed JSON, unknown versions and invalid active difficulty', () => {
    const state = makeState()

    expect(parseSessions(null)).toBeNull()
    expect(parseSessions('not json')).toBeNull()
    expect(parseSessions(JSON.stringify({ version: 2, ...state }))).toBeNull()
    expect(parseSessions(encode('impossible', state.slots))).toBeNull()
    expect(parseSessions(encode('hard', state.slots))).toBeNull()
    expect(parseSessions(encode('easy', { easy: state.slots.easy, unknown: state.slots.easy }))).toBeNull()
  })

  it('rejects invalid arrays, digits, notes and elapsed time', () => {
    const state = makeState()
    const slot = state.slots.easy!

    expect(parseSessions(encode('easy', { easy: { ...slot, initial: slot.initial.slice(1) } }))).toBeNull()
    expect(parseSessions(encode('easy', { easy: { ...slot, values: slot.values.map((value) => value + 10) } }))).toBeNull()
    expect(parseSessions(encode('easy', { easy: { ...slot, notes: slot.notes.map(() => 512) } }))).toBeNull()
    expect(parseSessions(encode('easy', { easy: { ...slot, elapsedSeconds: -1 } }))).toBeNull()
    expect(parseSessions(encode('easy', { easy: { ...slot, elapsedSeconds: 1.5 } }))).toBeNull()
  })

  it('rejects edited givens, mismatched solutions and notes on filled cells', () => {
    const state = makeState()
    const slot = state.slots.easy!
    const emptyCell = slot.initial.indexOf(0)
    const givenIndex = slot.initial.findIndex((value) => value !== 0)
    const changedGiven = slot.values.slice()
    changedGiven[givenIndex] = changedGiven[givenIndex] === 9 ? 8 : changedGiven[givenIndex]! + 1
    const badSolution = slot.solution.slice()
    badSolution[emptyCell] = (badSolution[emptyCell]! % 9) + 1
    const notesOnValue = slot.notes.slice()
    notesOnValue[emptyCell] = 1
    const valuesWithEntry = slot.values.slice()
    valuesWithEntry[emptyCell] = slot.solution[emptyCell]!

    expect(parseSessions(encode('easy', { easy: { ...slot, values: changedGiven } }))).toBeNull()
    expect(
      parseSessions(
        encode('easy', {
          easy: { ...slot, initial: slot.initial.map((value) => (value === 0 ? 0 : 1)) },
        }),
      ),
    ).toBeNull()
    expect(parseSessions(encode('easy', { easy: { ...slot, solution: badSolution } }))).toBeNull()
    expect(
      parseSessions(
        encode('easy', {
          easy: { ...slot, values: valuesWithEntry, notes: notesOnValue },
        }),
      ),
    ).toBeNull()
  })

  it('rejects a puzzle with more than one solution', () => {
    const state = makeState()
    const slot = state.slots.easy!
    const emptyPuzzle = Array.from({ length: 81 }, () => 0)

    expect(
      parseSessions(
        encode('easy', {
          easy: { ...slot, initial: emptyPuzzle, values: [...emptyPuzzle], notes: emptyPuzzle },
        }),
      ),
    ).toBeNull()
  })
})
