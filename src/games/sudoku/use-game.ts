import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  SUDOKU_CELL_COUNT,
  generatePuzzle,
  getConflictIndices,
  getEmptyCellCount,
  getPeerIndices,
  isSolved,
  type SudokuDifficulty,
} from '@/games/sudoku/engine'
import {
  loadSessions,
  saveSessions,
  type SavedSudokuSlot,
  type SudokuSessionsState,
} from '@/games/sudoku/storage'

interface HistoryEntry {
  values: number[]
  notes: number[]
}

function createSlot(difficulty: SudokuDifficulty): SavedSudokuSlot {
  const puzzle = generatePuzzle(difficulty)
  return {
    initial: puzzle.puzzle,
    solution: puzzle.solution,
    values: puzzle.puzzle.slice(),
    notes: Array.from({ length: SUDOKU_CELL_COUNT }, () => 0),
    elapsedSeconds: 0,
  }
}

function loadInitialState(): SudokuSessionsState {
  const saved = loadSessions()
  if (saved) {
    return saved
  }
  return {
    active: 'easy',
    slots: { easy: createSlot('easy') },
  }
}

export function useSudokuGame() {
  const [session, setSession] = useState(loadInitialState)
  const [selectedCell, setSelectedCell] = useState<number | null>(null)
  const [notesMode, setNotesMode] = useState(false)
  const [history, setHistory] = useState<HistoryEntry[]>([])

  const activeSlot = session.slots[session.active]!
  const { initial, values, notes } = activeSlot
  const solved = useMemo(() => isSolved(values), [values])
  const conflicts = useMemo(() => getConflictIndices(values), [values])
  const emptyCellCount = useMemo(() => getEmptyCellCount(values), [values])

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
        if (!slot || isSolved(slot.values)) {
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

  const commitActive = useCallback(
    (nextValues: number[], nextNotes: number[]) => {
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
            [active]: { ...slot, values: nextValues, notes: nextNotes },
          },
        }
      })
    },
    [session.active],
  )

  const recordHistory = useCallback(() => {
    setHistory((current) => [
      ...current.slice(-49),
      { values: [...values], notes: [...notes] },
    ])
  }, [notes, values])

  const selectDifficulty = useCallback(
    (difficulty: SudokuDifficulty) => {
      if (difficulty === session.active) {
        return
      }
      const targetSlot = session.slots[difficulty] ?? createSlot(difficulty)
      setSession((current) => {
        if (current.active === difficulty) {
          return current
        }
        return {
          ...current,
          active: difficulty,
          slots: { ...current.slots, [difficulty]: current.slots[difficulty] ?? targetSlot },
        }
      })
      setSelectedCell(null)
      setHistory([])
      setNotesMode(false)
    },
    [session.active, session.slots],
  )

  const newGame = useCallback(() => {
    const difficulty = session.active
    const nextSlot = createSlot(difficulty)
    setSession((current) => {
      if (current.active !== difficulty) {
        return current
      }
      return {
        ...current,
        slots: { ...current.slots, [difficulty]: nextSlot },
      }
    })
    setSelectedCell(null)
    setHistory([])
    setNotesMode(false)
  }, [session.active])

  const selectCell = useCallback(
    (index: number) => {
      if (solved || !Number.isInteger(index) || index < 0 || index >= SUDOKU_CELL_COUNT) {
        return
      }
      setSelectedCell(index)
    },
    [solved],
  )

  const moveSelection = useCallback(
    (rowDelta: number, colDelta: number) => {
      if (solved) {
        return
      }
      setSelectedCell((current) => {
        if (current === null) {
          return 0
        }
        const row = Math.max(0, Math.min(8, Math.floor(current / 9) + rowDelta))
        const col = Math.max(0, Math.min(8, (current % 9) + colDelta))
        return row * 9 + col
      })
    },
    [solved],
  )

  const enterDigit = useCallback(
    (digit: number) => {
      if (
        solved ||
        selectedCell === null ||
        !Number.isInteger(digit) ||
        digit < 1 ||
        digit > 9 ||
        initial[selectedCell] !== 0
      ) {
        return
      }

      const bit = 1 << (digit - 1)
      if (notesMode) {
        if (values[selectedCell] !== 0) {
          return
        }
        const nextNotes = [...notes]
        nextNotes[selectedCell] = (nextNotes[selectedCell] ?? 0) ^ bit
        recordHistory()
        commitActive(values, nextNotes)
        return
      }

      if (values[selectedCell] === digit) {
        return
      }
      const nextValues = [...values]
      nextValues[selectedCell] = digit
      const nextNotes = [...notes]
      nextNotes[selectedCell] = 0
      for (const peer of getPeerIndices(selectedCell)) {
        nextNotes[peer] = (nextNotes[peer] ?? 0) & ~bit
      }
      recordHistory()
      commitActive(nextValues, nextNotes)
    },
    [commitActive, initial, notes, notesMode, recordHistory, selectedCell, solved, values],
  )

  const eraseSelected = useCallback(() => {
    if (solved || selectedCell === null || initial[selectedCell] !== 0) {
      return
    }
    if (values[selectedCell] === 0 && notes[selectedCell] === 0) {
      return
    }
    const nextValues = [...values]
    const nextNotes = [...notes]
    nextValues[selectedCell] = 0
    nextNotes[selectedCell] = 0
    recordHistory()
    commitActive(nextValues, nextNotes)
  }, [commitActive, initial, notes, recordHistory, selectedCell, solved, values])

  const undo = useCallback(() => {
    if (solved || history.length === 0) {
      return
    }
    const previous = history[history.length - 1]!
    setHistory((current) => current.slice(0, -1))
    commitActive([...previous.values], [...previous.notes])
  }, [commitActive, history, solved])

  const toggleNotesMode = useCallback(() => {
    if (!solved) {
      setNotesMode((current) => !current)
    }
  }, [solved])

  return {
    difficulty: session.active,
    initial,
    values,
    notes,
    elapsedSeconds: activeSlot.elapsedSeconds,
    selectedCell,
    notesMode,
    conflicts,
    solved,
    emptyCellCount,
    canUndo: history.length > 0 && !solved,
    selectDifficulty,
    newGame,
    selectCell,
    moveSelection,
    enterDigit,
    eraseSelected,
    undo,
    toggleNotesMode,
  }
}
