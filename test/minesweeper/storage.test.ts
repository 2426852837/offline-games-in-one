import { describe, expect, it } from 'vitest'
import {
  createGame,
  revealCell,
  toggleFlag,
  type GameState,
} from '@/games/minesweeper/engine'
import {
  migrateLegacySession,
  parseSessions,
  type SavedGameSlot,
  type SavedMinesweeperState,
} from '@/games/minesweeper/storage'

function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) >>> 0
    return state / 4_294_967_296
  }
}

function slot(game: GameState, elapsedSeconds = 0, paused = false): SavedGameSlot {
  return { game, elapsedSeconds, paused }
}

function encode(active: unknown, slots: unknown): string {
  return JSON.stringify({ version: 2, active, slots })
}

function legacyEncode(difficulty: unknown, game: unknown, elapsedSeconds: unknown): string {
  return JSON.stringify({ version: 1, difficulty, game, elapsedSeconds })
}

describe('minesweeper multi-difficulty sessions', () => {
  it('round-trips all four difficulty slots with per-slot timing and pause state', () => {
    const beginner = createGame({ rows: 9, cols: 9, mines: 10 })
    const intermediate = createGame({ rows: 16, cols: 16, mines: 40 })
    const expertStart = revealCell(
      createGame({ rows: 30, cols: 16, mines: 99 }),
      240,
      seededRandom(321),
    )
    expect(expertStart.status).toBe('playing')
    let custom = createGame({ rows: 6, cols: 7, mines: 5 })
    custom = toggleFlag(custom, 15)
    custom = revealCell(custom, 20, seededRandom(42))
    expect(custom.status).toBe('playing')

    const state: SavedMinesweeperState = {
      active: 'beginner',
      slots: {
        beginner: slot(beginner, 0),
        intermediate: slot(intermediate, 14),
        expert: slot(expertStart, 25, true),
        custom: slot(custom, 17),
      },
    }

    expect(parseSessions(encode(state.active, state.slots))).toEqual(state)
  })

  it('rejects malformed JSON, unknown versions, and invalid slot collections', () => {
    const game = createGame({ rows: 9, cols: 9, mines: 10 })
    const valid = encode('beginner', { beginner: slot(game) })

    expect(parseSessions(null)).toBeNull()
    expect(parseSessions('not json')).toBeNull()
    expect(parseSessions(valid.replace('"version":2', '"version":3'))).toBeNull()
    expect(parseSessions(encode('intermediate', { beginner: slot(game) }))).toBeNull()
    expect(parseSessions(encode('beginner', {}))).toBeNull()
    expect(parseSessions(encode('beginner', { beginner: slot(game), unknown: slot(game) }))).toBeNull()
  })

  it('rejects an invalid elapsed time or pause flag', () => {
    const playing = createGame({ rows: 5, cols: 5, mines: 1 })
    const ready = createGame({ rows: 9, cols: 9, mines: 10 })

    expect(parseSessions(encode('custom', { custom: slot(playing, -1) }))).toBeNull()
    expect(parseSessions(encode('custom', { custom: slot(playing, 1.5) }))).toBeNull()
    expect(parseSessions(encode('custom', { custom: slot(playing, 0, 'yes' as unknown as boolean) }))).toBeNull()
    expect(parseSessions(encode('beginner', { beginner: slot(ready, 0, true) }))).toBeNull()
  })

  it('rejects preset slots whose config no longer matches the preset', () => {
    const beginner = createGame({ rows: 9, cols: 9, mines: 10 })
    const expert = createGame({ rows: 30, cols: 16, mines: 99 })

    expect(parseSessions(encode('expert', { expert: slot(beginner) }))).toBeNull()
    expect(parseSessions(encode('intermediate', { intermediate: slot(expert) }))).toBeNull()
  })

  it('rejects impossible cells and inconsistent mine counts', () => {
    const game = createGame({ rows: 5, cols: 5, mines: 1 })
    const oneMine = { ...game, cells: game.cells.map((cell, index) => (index === 0 ? { ...cell, mine: true } : cell)) }
    const missingMine: GameState = { ...game, minesPlaced: true, status: 'playing' }

    expect(parseSessions(encode('custom', { custom: slot({ ...game, cells: game.cells.slice(0, 24) }) }))).toBeNull()
    expect(parseSessions(encode('custom', { custom: slot(missingMine) }))).toBeNull()
    expect(
      parseSessions(
        encode('custom', { custom: slot({ ...oneMine, minesPlaced: true, status: 'playing' }) }),
      ),
    ).toBeNull()
  })
})

describe('legacy minesweeper session migration', () => {
  it('migrates a legacy single slot into a playable session', () => {
    const game = createGame({ rows: 9, cols: 9, mines: 10 })

    expect(migrateLegacySession(legacyEncode('beginner', game, 17))).toEqual({
      active: 'beginner',
      slots: { beginner: slot(game, 17) },
    })
  })

  it('maps an old horizontal expert board to the custom slot after the expert shape change', () => {
    const oldExpert = createGame({ rows: 16, cols: 30, mines: 99 })

    expect(migrateLegacySession(legacyEncode('expert', oldExpert, 9))).toEqual({
      active: 'custom',
      slots: { custom: slot(oldExpert, 9) },
    })
  })

  it('keeps a legacy custom game custom even when its size matches a preset', () => {
    const game = createGame({ rows: 9, cols: 9, mines: 10 })

    expect(migrateLegacySession(legacyEncode('custom', game, 0))).toEqual({
      active: 'custom',
      slots: { custom: slot(game) },
    })
  })

  it('rejects malformed or unknown legacy sessions', () => {
    const game = createGame({ rows: 9, cols: 9, mines: 10 })

    expect(migrateLegacySession(null)).toBeNull()
    expect(migrateLegacySession('not json')).toBeNull()
    expect(migrateLegacySession(legacyEncode('nightmare', game, 0))).toBeNull()
    expect(migrateLegacySession(legacyEncode('beginner', { ...game, status: 'playing' }, 0))).toBeNull()
  })
})
