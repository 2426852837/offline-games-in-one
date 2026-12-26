import { useEffect, useMemo } from 'react'
import { EraserIcon, PencilIcon, RestartIcon, UndoIcon } from '@/components/icons'
import {
  SUDOKU_LEVELS,
  type SudokuDifficulty,
} from '@/games/sudoku/engine'
import { SudokuBoard } from '@/games/sudoku/SudokuBoard'
import { useSudokuGame } from '@/games/sudoku/use-game'
import '@/games/sudoku/sudoku.css'

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const

function formatElapsed(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

export function Sudoku() {
  const {
    difficulty,
    initial,
    values,
    notes,
    elapsedSeconds,
    selectedCell,
    notesMode,
    conflicts,
    solved,
    emptyCellCount,
    canUndo,
    selectDifficulty,
    newGame,
    selectCell,
    moveSelection,
    enterDigit,
    eraseSelected,
    undo,
    toggleNotesMode,
  } = useSudokuGame()

  const digitCounts = useMemo(() => {
    const counts = Array.from({ length: 10 }, () => 0)
    for (const value of values) {
      if (value > 0) {
        counts[value] = (counts[value] ?? 0) + 1
      }
    }
    return counts
  }, [values])

  const selectedIsGiven = selectedCell !== null && initial[selectedCell] !== 0
  const selectedHasContent =
    selectedCell !== null && (values[selectedCell] !== 0 || notes[selectedCell] !== 0)
  const canErase = !solved && selectedCell !== null && !selectedIsGiven && selectedHasContent

  let message: string
  let messageTone = ''
  if (solved) {
    message = `完成！用时 ${formatElapsed(elapsedSeconds)} · 可以点「新题」再来一局`
    messageTone = ' is-won'
  } else if (conflicts.length > 0) {
    message = `有 ${conflicts.length} 个格子冲突，记得检查同行、同列和同宫。`
    messageTone = ' is-conflict'
  } else if (selectedCell === null) {
    message = notesMode ? '笔记模式已开启，先选一个空格。' : '先选一个空格，再填写 1–9。'
  } else if (selectedIsGiven) {
    message = '这是题目给定的数字，不能修改。'
  } else if (notesMode) {
    message = '笔记模式：点数字添加或移除候选记号。'
  } else {
    message = '点下方数字键填入，或在键盘按 1–9。'
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey) {
        return
      }
      if (event.metaKey || event.ctrlKey) {
        if (event.key.toLowerCase() === 'z' && !event.shiftKey) {
          event.preventDefault()
          undo()
        }
        return
      }
      if (event.key >= '1' && event.key <= '9') {
        event.preventDefault()
        enterDigit(Number(event.key))
        return
      }
      if (event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault()
        eraseSelected()
        return
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        moveSelection(-1, 0)
        return
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        moveSelection(1, 0)
        return
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        moveSelection(0, -1)
        return
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        moveSelection(0, 1)
        return
      }
      if (event.key.toLowerCase() === 'n') {
        event.preventDefault()
        toggleNotesMode()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [enterDigit, eraseSelected, moveSelection, toggleNotesMode, undo])

  return (
    <main className="sudoku" aria-labelledby="sudoku-title">
      <section className="sudoku-head">
        <div>
          <p className="eyebrow">
            <span className="eyebrow__line" aria-hidden="true" />
            逻辑填数
            <span className="eyebrow__slash" aria-hidden="true">
              /
            </span>
            SUDOKU
          </p>
          <h1 id="sudoku-title" className="sudoku-title" tabIndex={-1}>
            数独
            <span aria-hidden="true">.</span>
          </h1>
        </div>
        <p className="sudoku-lede">
          每一格，
          <br />
          都有答案。
        </p>
      </section>

      <section className="sudoku-options" aria-label="难度选择">
        <div className="sudoku-tabs" role="group" aria-label="数独难度">
          {SUDOKU_LEVELS.map((level) => {
            const active = difficulty === level.id
            return (
              <button
                key={level.id}
                type="button"
                className="sudoku-tab"
                aria-pressed={active}
                aria-label={`${level.name}难度，${level.clues} 个提示`}
                onClick={() => selectDifficulty(level.id as SudokuDifficulty)}
              >
                <span className="sudoku-tab__name">{level.name}</span>
                <span className="sudoku-tab__meta">{level.clues} 提示</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="sudoku-hud" aria-label="数独状态与操作">
        <div className="sudoku-stat">
          <span>用时</span>
          <strong>{formatElapsed(elapsedSeconds)}</strong>
        </div>
        <div className="sudoku-stat">
          <span>空格</span>
          <strong>{emptyCellCount}</strong>
        </div>
        <div className="sudoku-hud__actions">
          <button
            type="button"
            className="sudoku-new"
            aria-label="换一道新题"
            title="换一道新题"
            onClick={newGame}
          >
            <RestartIcon />
            新题
          </button>
        </div>
      </section>

      <p
        className={`sudoku-message${messageTone}`}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {message}
      </p>

      <div className={`sudoku-stage${solved ? ' is-solved' : ''}`}>
        <div className="sudoku-board">
          <SudokuBoard
            initial={initial}
            values={values}
            notes={notes}
            conflicts={conflicts}
            selectedCell={selectedCell}
            solved={solved}
            onSelectCell={selectCell}
          />
        </div>
      </div>

      <div className="sudoku-controls">
        <div className="sudoku-toolbar" role="group" aria-label="填数工具">
          <button
            type="button"
            className="sudoku-tool"
            aria-pressed={notesMode}
            aria-label="笔记模式"
            aria-keyshortcuts="N"
            title="笔记模式（N）"
            disabled={solved}
            onClick={toggleNotesMode}
          >
            <PencilIcon />
            <span>笔记</span>
          </button>
          <button
            type="button"
            className="sudoku-tool"
            aria-label="擦除"
            aria-keyshortcuts="Backspace"
            title="擦除（Backspace）"
            disabled={!canErase}
            onClick={eraseSelected}
          >
            <EraserIcon />
            <span>擦除</span>
          </button>
          <button
            type="button"
            className="sudoku-tool"
            aria-label="撤销"
            aria-keyshortcuts="Control+Z"
            title="撤销（Ctrl+Z）"
            disabled={!canUndo}
            onClick={undo}
          >
            <UndoIcon />
            <span>撤销</span>
          </button>
        </div>

        <div className="sudoku-keypad" role="group" aria-label="数字键">
          {DIGITS.map((digit) => {
            const remaining = Math.max(0, 9 - (digitCounts[digit] ?? 0))
            return (
              <button
                key={digit}
                type="button"
                className={`sudoku-key${remaining === 0 ? ' is-complete' : ''}`}
                aria-label={`数字 ${digit}，还可填 ${remaining} 个`}
                disabled={solved}
                onClick={() => enterDigit(digit)}
              >
                <span className="sudoku-key__digit">{digit}</span>
                <span className="sudoku-key__count" aria-hidden="true">
                  {remaining}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </main>
  )
}
