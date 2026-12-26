import { useCallback, useEffect, useState } from 'react'
import {
  PRESETS,
  chordReveal,
  createGame,
  getRemainingMines,
  revealCell,
  toggleFlag,
  validateConfig,
  type Difficulty,
  type GameConfig,
  type GameState,
  type PresetId,
} from '@/games/minesweeper/engine'
import {
  loadSessions,
  saveSessions,
  type SavedGameSlot,
  type SavedMinesweeperState,
} from '@/games/minesweeper/storage'

function createPresetGame(presetId: PresetId): GameState {
  const preset = PRESETS.find((item) => item.id === presetId)
  if (!preset) {
    throw new Error(`Unknown minesweeper preset: ${presetId}`)
  }
  return createGame({ rows: preset.rows, cols: preset.cols, mines: preset.mines })
}

function freshSlot(game: GameState): SavedGameSlot {
  return { game, elapsedSeconds: 0, paused: false }
}

function loadInitialState(): SavedMinesweeperState {
  const saved = loadSessions()
  if (saved) {
    return saved
  }
  return {
    active: 'beginner',
    slots: { beginner: freshSlot(createPresetGame('beginner')) },
  }
}

function pauseInactiveSlots(
  slots: SavedMinesweeperState['slots'],
  active: Difficulty,
): SavedMinesweeperState['slots'] {
  let changed = false
  const nextSlots = { ...slots }

  for (const key of Object.keys(nextSlots) as Difficulty[]) {
    const slot = nextSlots[key]
    if (key === active || !slot) {
      continue
    }
    if (slot.game.status === 'playing' && !slot.paused) {
      nextSlots[key] = { ...slot, paused: true }
      changed = true
    }
  }

  return changed ? nextSlots : slots
}

function activateMode(
  current: SavedMinesweeperState,
  target: Difficulty,
  targetSlot: SavedGameSlot,
): SavedMinesweeperState {
  const slots = pauseInactiveSlots(
    { ...current.slots, [target]: { ...targetSlot, paused: false } },
    target,
  )
  return { ...current, active: target, slots }
}

export function useMineGame() {
  const [session, setSession] = useState(loadInitialState)
  const [flagMode, setFlagMode] = useState(false)
  const activeSlot = session.slots[session.active]!

  const activeGameStatus = activeSlot.game.status
  const activePaused = activeSlot.paused

  useEffect(() => {
    if (activeGameStatus !== 'playing' || activePaused) {
      return
    }
    const active = session.active
    const timer = window.setInterval(() => {
      setSession((current) => {
        if (current.active !== active) {
          return current
        }
        const slot = current.slots[active]
        if (!slot || slot.game.status !== 'playing' || slot.paused) {
          return current
        }
        return {
          ...current,
          slots: {
            ...current.slots,
            [active]: { ...slot, elapsedSeconds: slot.elapsedSeconds + 1 },
          },
        }
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [activeGameStatus, activePaused, session.active])

  useEffect(() => {
    saveSessions(session)
  }, [session])

  const commitActiveGame = useCallback((nextGame: GameState) => {
    const active = session.active
    setSession((current) => {
      const slot = current.slots[active]
      if (!slot || slot.game === nextGame) {
        return current
      }
      return {
        ...current,
        slots: { ...current.slots, [active]: { ...slot, game: nextGame, paused: false } },
      }
    })
  }, [session.active])

  const selectPreset = useCallback((presetId: PresetId) => {
    setSession((current) => {
      if (current.active === presetId) {
        return current
      }
      const targetSlot = current.slots[presetId] ?? freshSlot(createPresetGame(presetId))
      return activateMode(current, presetId, targetSlot)
    })
    setFlagMode(false)
  }, [])

  const selectCustom = useCallback((seedConfig: GameConfig) => {
    setSession((current) => {
      if (current.active === 'custom') {
        return current
      }
      const targetSlot = current.slots.custom ?? freshSlot(createGame(seedConfig))
      return activateMode(current, 'custom', targetSlot)
    })
    setFlagMode(false)
  }, [])

  const startCustomGame = useCallback((config: GameConfig): string | null => {
    const error = validateConfig(config)
    if (error) {
      return error
    }
    setSession((current) => {
      return activateMode(current, 'custom', freshSlot(createGame(config)))
    })
    setFlagMode(false)
    return null
  }, [])

  const handleReveal = useCallback(
    (index: number) => {
      if (activeSlot.paused) {
        return
      }
      const next = revealCell(activeSlot.game, index)
      if (next === activeSlot.game) {
        return
      }
      commitActiveGame(next)
      if (next.status === 'won' || next.status === 'lost') {
        setFlagMode(false)
      }
    },
    [activeSlot.game, activeSlot.paused, commitActiveGame],
  )

  const handleFlag = useCallback(
    (index: number) => {
      const active = session.active
      setSession((current) => {
        const slot = current.slots[active]
        if (!slot || slot.paused) {
          return current
        }
        const next = toggleFlag(slot.game, index)
        if (next === slot.game) {
          return current
        }
        return { ...current, slots: { ...current.slots, [active]: { ...slot, game: next } } }
      })
    },
    [session.active],
  )

  const handleChord = useCallback(
    (index: number) => {
      if (activeSlot.paused) {
        return
      }
      const next = chordReveal(activeSlot.game, index)
      if (next === activeSlot.game) {
        return
      }
      commitActiveGame(next)
      if (next.status === 'won' || next.status === 'lost') {
        setFlagMode(false)
      }
    },
    [activeSlot.game, activeSlot.paused, commitActiveGame],
  )

  const handleCellClick = useCallback(
    (index: number) => {
      if (flagMode) {
        handleFlag(index)
      } else {
        handleReveal(index)
      }
    },
    [flagMode, handleFlag, handleReveal],
  )

  const restart = useCallback(() => {
    const active = session.active
    setSession((current) => {
      const slot = current.slots[active]
      if (!slot) {
        return current
      }
      return {
        ...current,
        slots: { ...current.slots, [active]: freshSlot(createGame(slot.game.config)) },
      }
    })
    setFlagMode(false)
  }, [session.active])

  const pause = useCallback(() => {
    const active = session.active
    setSession((current) => {
      const slot = current.slots[active]
      if (!slot || slot.game.status !== 'playing' || slot.paused) {
        return current
      }
      return {
        ...current,
        slots: { ...current.slots, [active]: { ...slot, paused: true } },
      }
    })
  }, [session.active])

  const resume = useCallback(() => {
    const active = session.active
    setSession((current) => {
      const slot = current.slots[active]
      if (!slot || !slot.paused) {
        return current
      }
      return {
        ...current,
        slots: { ...current.slots, [active]: { ...slot, paused: false } },
      }
    })
  }, [session.active])

  const toggleFlagMode = useCallback(() => {
    setFlagMode((current) => !current)
  }, [])

  return {
    game: activeSlot.game,
    difficulty: session.active,
    elapsedSeconds: activeSlot.elapsedSeconds,
    paused: activeSlot.paused,
    flagMode,
    remainingMines: getRemainingMines(activeSlot.game),
    selectPreset,
    selectCustom,
    startCustomGame,
    handleCellClick,
    handleFlag,
    handleChord,
    restart,
    pause,
    resume,
    toggleFlagMode,
  }
}
