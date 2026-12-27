import { describe, expect, it } from 'vitest'
import {
  createSolvedBoard,
  shuffleBoard,
  type SlidingDifficulty,
} from '@/games/sliding/engine'
import {
  parseSessions,
  type SavedSlidingSlot,
  type SlidingSessionsState,
} from '@/games/sliding/storage'

function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0
    return state / 4_294_967_296
  }
}

function makeSlot(size: number, seed: number): SavedSlidingSlot {
  return {
    size,
    board: shuffleBoard(size, seededRandom(seed)),
    moves: seed,
    elapsedSeconds: seed * 3,
  }
}

function encode(active: unknown, slots: unknown): string {
  return JSON.stringify({ version: 1, active, slots })
}

function makeState(difficulty: SlidingDifficulty = '3x3'): SlidingSessionsState {
  const size = difficulty === '5x5' ? 5 : difficulty === '7x7' ? 7 : 3
  return { active: difficulty, slots: { [difficulty]: makeSlot(size, 5) } }
}

describe('sliding puzzle saved sessions', () => {
  it('round-trips every preset slot and a custom slot with moves and timing', () => {
    const state: SlidingSessionsState = {
      active: 'custom',
      slots: {
        '3x3': makeSlot(3, 11),
        '5x5': makeSlot(5, 12),
        '7x7': makeSlot(7, 13),
        custom: makeSlot(10, 14),
      },
    }
    state.slots.custom!.moves = 0
    state.slots.custom!.elapsedSeconds = 0

    expect(parseSessions(encode(state.active, state.slots))).toEqual(state)

    const solved: SlidingSessionsState = {
      active: '3x3',
      slots: {
        '3x3': {
          size: 3,
          board: createSolvedBoard(3),
          moves: 40,
          elapsedSeconds: 90,
        },
      },
    }
    expect(parseSessions(encode(solved.active, solved.slots))).toEqual(solved)
  })

  it('accepts the smallest and largest custom square boards', () => {
    expect(
      parseSessions(encode('custom', { custom: makeSlot(2, 1) })),
    ).not.toBeNull()
    expect(
      parseSessions(encode('custom', { custom: makeSlot(10, 2) })),
    ).not.toBeNull()
  })

  it('rejects malformed JSON, versions, active modes and unknown slots', () => {
    const state = makeState()
    expect(parseSessions(null)).toBeNull()
    expect(parseSessions('not json')).toBeNull()
    expect(parseSessions(JSON.stringify({ version: 2, ...state }))).toBeNull()
    expect(parseSessions(encode('big', state.slots))).toBeNull()
    expect(parseSessions(encode('5x5', state.slots))).toBeNull()
    expect(parseSessions(encode('3x3', []))).toBeNull()
    expect(parseSessions(encode('3x3', { ...state.slots, unknown: state.slots['3x3'] }))).toBeNull()
  })

  it('rejects invalid sizes, preset sizes that do not match their tab, and bad moves', () => {
    const slot = makeSlot(3, 5)
    expect(parseSessions(encode('3x3', { '3x3': { ...slot, size: 5 } }))).toBeNull()
    expect(parseSessions(encode('custom', { custom: { ...slot, size: 1 } }))).toBeNull()
    expect(parseSessions(encode('custom', { custom: { ...slot, size: 11 } }))).toBeNull()
    expect(parseSessions(encode('custom', { custom: { ...slot, size: 4.5 } }))).toBeNull()
    expect(parseSessions(encode('3x3', { '3x3': { ...slot, moves: -1 } }))).toBeNull()
    expect(parseSessions(encode('3x3', { '3x3': { ...slot, moves: 1.5 } }))).toBeNull()
    expect(parseSessions(encode('3x3', { '3x3': { ...slot, elapsedSeconds: -1 } }))).toBeNull()
    expect(parseSessions(encode('3x3', { '3x3': { ...slot, elapsedSeconds: 2.5 } }))).toBeNull()
  })

  it('rejects broken boards and unsolvable permutations', () => {
    const slot = makeSlot(3, 5)
    expect(parseSessions(encode('3x3', { '3x3': { ...slot, board: slot.board.slice(1) } }))).toBeNull()

    const duplicate = [...slot.board]
    duplicate[0] = duplicate[1]!
    expect(parseSessions(encode('3x3', { '3x3': { ...slot, board: duplicate } }))).toBeNull()

    const unsolvable = createSolvedBoard(3)
    unsolvable[0] = 2
    unsolvable[1] = 1
    expect(parseSessions(encode('3x3', { '3x3': { ...slot, board: unsolvable } }))).toBeNull()

    const unsolvableEven = createSolvedBoard(4)
    unsolvableEven[0] = 2
    unsolvableEven[1] = 1
    expect(parseSessions(encode('custom', { custom: { ...slot, size: 4, board: unsolvableEven } }))).toBeNull()
  })
})
