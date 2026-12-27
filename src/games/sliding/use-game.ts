import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  SLIDING_PRESETS,
  getMovableIndices,
  isSolved,
  moveBoardByDirection,
  moveTile,
  shuffleBoard,
  validateCustomSize,
  type SlideDirection,
  type SlidingDifficulty,
  type SlidingPresetId,
} from '@/games/sliding/engine'
import {
  loadSessions,
  saveSessions,
  type SavedSlidingSlot,
  type SlidingSessionsState,
} from '@/games/sliding/storage'

interface HistoryEntry {
  board: number[]
  moves: number
}

function createSlot(size: number): SavedSlidingSlot {
  return {
    size,
    board: shuffleBoard(size),
    moves: 0,
    elapsedSeconds: 0,
  }
}

function loadInitialState(): SlidingSessionsState {
  const saved = loadSessions()
  if (saved) {
    return saved
  }
  return {
    active: '3x3',
    slots: { '3x3': createSlot(3) },
  }
}

export function useSlidingGame() {
  const [session, setSession] = useState(loadInitialState)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const activeSlot = session.slots[session.active]!
  const { size, board, moves } = activeSlot

  const solved = useMemo(() => isSolved(board, size), [board, size])
  const movableIndices = useMemo(() => getMovableIndices(board, size), [board, size])

  useEffect(() => {
    if (solved) {
      return
    }
    const active = session.active
    const timer = window.setInterval(() => {
      setSession((current) => {
        if (current.active !== active) {
          return current
        }
        const slot = current.slots[active]
        if (!slot || isSolved(slot.board, slot.size)) {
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
  }, [solved, session.active])

  useEffect(() => {
    saveSessions(session)
  }, [session])

  const commitBoard = useCallback(
    (nextBoard: number[]) => {
      const active = session.active
      setHistory((current) => [
        ...current.slice(-99),
        { board: [...board], moves },
      ])
      setSession((current) => {
        const slot = current.slots[active]
        if (!slot) {
          return current
        }
        return {
          ...current,
          slots: {
            ...current.slots,
            [active]: { ...slot, board: nextBoard, moves: slot.moves + 1 },
          },
        }
      })
    },
    [board, moves, session.active],
  )

  const moveTileAt = useCallback(
    (index: number) => {
      if (solved) {
        return
      }
      const next = moveTile(board, size, index)
      if (next) {
        commitBoard(next)
      }
    },
    [board, commitBoard, size, solved],
  )

  const moveByDirection = useCallback(
    (direction: SlideDirection) => {
      if (solved) {
        return
      }
      const next = moveBoardByDirection(board, size, direction)
      if (next) {
        commitBoard(next)
      }
    },
    [board, commitBoard, size, solved],
  )

  const undo = useCallback(() => {
    if (solved || history.length === 0) {
      return
    }
    const previous = history[history.length - 1]!
    setHistory((current) => current.slice(0, -1))
    const active = session.active
    setSession((current) => {
      const slot = current.slots[active]
      if (!slot) {
        return current
      }
      return {
        ...current,
        slots: {
          ...current.slots,
          [active]: {
            ...slot,
            board: [...previous.board],
            moves: previous.moves,
          },
        },
      }
    })
  }, [history, session.active, solved])

  const selectPreset = useCallback(
    (presetId: SlidingPresetId) => {
      const preset = SLIDING_PRESETS.find((item) => item.id === presetId)
      if (!preset) {
        return
      }
      setSession((current) => {
        if (current.active === presetId) {
          return current
        }
        const targetSlot = current.slots[presetId] ?? createSlot(preset.size)
        return {
          ...current,
          active: presetId,
          slots: {
            ...current.slots,
            [presetId]: targetSlot,
          },
        }
      })
      setHistory([])
    },
    [],
  )

  const selectCustom = useCallback(
    (seedSize: number) => {
      setSession((current) => {
        if (current.active === 'custom') {
          return current
        }
        const targetSlot = current.slots.custom ?? createSlot(seedSize)
        return {
          ...current,
          active: 'custom',
          slots: {
            ...current.slots,
            custom: targetSlot,
          },
        }
      })
      setHistory([])
    },
    [],
  )

  const startCustomGame = useCallback((nextSize: number): string | null => {
    const error = validateCustomSize(nextSize)
    if (error) {
      return error
    }
    const nextSlot = createSlot(nextSize)
    setSession((current) => ({
      ...current,
      active: 'custom',
      slots: { ...current.slots, custom: nextSlot },
    }))
    setHistory([])
    return null
  }, [])

  const newGame = useCallback(() => {
    const nextSlot = createSlot(size)
    setSession((current) => {
      if (current.active !== session.active) {
        return current
      }
      return {
        ...current,
        slots: { ...current.slots, [session.active]: nextSlot },
      }
    })
    setHistory([])
  }, [session.active, size])

  const difficulty: SlidingDifficulty = session.active

  return {
    difficulty,
    size,
    board,
    moves,
    elapsedSeconds: activeSlot.elapsedSeconds,
    solved,
    movableIndices,
    canUndo: history.length > 0 && !solved,
    selectPreset,
    selectCustom,
    startCustomGame,
    newGame,
    moveTileAt,
    moveByDirection,
    undo,
  }
}
