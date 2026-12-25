import { describe, expect, it } from 'vitest'
import { createInitialState } from '@/games/2048/engine'
import { parseGameState, parseSession } from '@/games/2048/storage'

describe('saved game validation', () => {
  it('parses a round-tripped session', () => {
    const state = createInitialState(() => 0)
    const raw = JSON.stringify({ version: 1, state, history: [state] })
    const parsed = parseSession(raw)

    expect(parsed).toEqual({ state, history: [state] })
  })

  it('rejects unknown versions and malformed JSON', () => {
    expect(parseSession(null)).toBeNull()
    expect(parseSession('not json')).toBeNull()
    expect(parseSession(JSON.stringify({ version: 2, state: createInitialState(() => 0) }))).toBeNull()
  })

  it('rejects overlapping tiles, duplicate ids and impossible tile values', () => {
    const state = createInitialState(() => 0)
    const [first, second] = state.tiles

    expect(parseGameState({ ...state, tiles: [first, { ...second, row: first!.row, col: first!.col }] })).toBeNull()
    expect(parseGameState({ ...state, tiles: [first, { ...second, id: first!.id }] })).toBeNull()
    expect(parseGameState({ ...state, tiles: [{ ...first, value: 3 }] })).toBeNull()
    expect(parseGameState({ ...state, tiles: [{ ...first, row: 4 }] })).toBeNull()
    expect(parseGameState({ ...state, nextId: 2 })).toBeNull()
    expect(parseGameState({ ...state, tiles: [] })).toBeNull()
  })

  it('drops invalid history entries but keeps a valid current state', () => {
    const state = createInitialState(() => 0)
    const raw = JSON.stringify({ version: 1, state, history: [{ nope: true }, state] })

    expect(parseSession(raw)).toEqual({ state, history: [state] })
  })
})
