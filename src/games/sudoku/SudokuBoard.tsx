import { memo } from 'react'

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const

interface SudokuBoardProps {
  initial: readonly number[]
  values: readonly number[]
  notes: readonly number[]
  conflicts: readonly number[]
  selectedCell: number | null
  solved: boolean
  onSelectCell: (index: number) => void
}

function cellDescription(
  initial: number,
  value: number,
  noteMask: number,
  row: number,
  col: number,
  conflict: boolean,
): string {
  const position = `第 ${row + 1} 行，第 ${col + 1} 列`
  if (initial !== 0) {
    return `${position}，题目给定 ${value}`
  }
  if (value !== 0) {
    return `${position}，已填 ${value}${conflict ? '，有冲突' : ''}`
  }
  const notes = DIGITS.filter((digit) => noteMask & (1 << (digit - 1)))
  return `${position}，空格${notes.length > 0 ? `，笔记 ${notes.join(' ')}` : ''}`
}

export const SudokuBoard = memo(function SudokuBoard({
  initial,
  values,
  notes,
  conflicts,
  selectedCell,
  solved,
  onSelectCell,
}: SudokuBoardProps) {
  const conflictSet = new Set(conflicts)
  const activeCell = solved ? null : selectedCell
  const selectedValue = activeCell === null ? 0 : (values[activeCell] ?? 0)
  const selectedRow = activeCell === null ? -1 : Math.floor(activeCell / 9)
  const selectedCol = activeCell === null ? -1 : activeCell % 9
  const selectedBox =
    selectedRow < 0 ? -1 : Math.floor(selectedRow / 3) * 3 + Math.floor(selectedCol / 3)

  return (
    <div
      className="sudoku-grid"
      role="group"
      aria-label="数独棋盘，9 行 9 列"
    >
      {values.map((value, index) => {
        const row = Math.floor(index / 9)
        const col = index % 9
        const box = Math.floor(row / 3) * 3 + Math.floor(col / 3)
        const given = initial[index] !== 0
        const selected = activeCell === index
        const peer =
          selectedCell !== null &&
          !selected &&
          (row === selectedRow || col === selectedCol || box === selectedBox)
        const sameValue = !selected && selectedValue !== 0 && value === selectedValue
        const conflict = conflictSet.has(index)
        const classes = ['sudoku-cell']
        if (given) {
          classes.push('sudoku-cell--given')
        }
        if (selected) {
          classes.push('sudoku-cell--selected')
        }
        if (peer) {
          classes.push('sudoku-cell--peer')
        }
        if (sameValue) {
          classes.push('sudoku-cell--same')
        }
        if (conflict) {
          classes.push('sudoku-cell--conflict')
        }

        const noteMask = notes[index] ?? 0
        return (
          <button
            key={index}
            type="button"
            className={classes.join(' ')}
            aria-label={cellDescription(given ? (initial[index] ?? 0) : 0, value, noteMask, row, col, conflict)}
            disabled={solved}
            onClick={() => onSelectCell(index)}
          >
            {value !== 0 ? (
              <span
                className={`sudoku-cell__value${
                  given ? ' sudoku-cell__value--given' : ' sudoku-cell__value--user'
                }`}
              >
                {value}
              </span>
            ) : noteMask !== 0 ? (
              <span className="sudoku-cell__notes" aria-hidden="true">
                {DIGITS.map((digit) => (
                  <span
                    key={digit}
                    className={`sudoku-cell__note${
                      noteMask & (1 << (digit - 1)) ? '' : ' sudoku-cell__note--empty'
                    }`}
                  >
                    {digit}
                  </span>
                ))}
              </span>
            ) : null}
          </button>
        )
      })}
      <span className="sudoku-separator sudoku-separator--v1" aria-hidden="true" />
      <span className="sudoku-separator sudoku-separator--v2" aria-hidden="true" />
      <span className="sudoku-separator sudoku-separator--h1" aria-hidden="true" />
      <span className="sudoku-separator sudoku-separator--h2" aria-hidden="true" />
    </div>
  )
})
