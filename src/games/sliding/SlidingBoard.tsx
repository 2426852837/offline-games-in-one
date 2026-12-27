import { memo, type CSSProperties } from 'react'

interface SlidingBoardProps {
  size: number
  board: readonly number[]
  movableIndices: readonly number[]
  solved: boolean
  onMove: (index: number) => void
}

function tileStyle(row: number, col: number): CSSProperties {
  return { '--row': row, '--col': col } as CSSProperties
}

export const SlidingBoard = memo(function SlidingBoard({
  size,
  board,
  movableIndices,
  solved,
  onMove,
}: SlidingBoardProps) {
  const blankIndex = board.indexOf(0)
  const blankRow = Math.floor(blankIndex / size)
  const blankCol = blankIndex % size
  const movable = new Set(movableIndices)
  const boardStyle = {
    '--tile-size': `${100 / size}%`,
    '--tile-font': `${Math.min(16.5, 55 / size)}cqw`,
  } as CSSProperties
  const orderedTiles: { value: number; index: number }[] = []
  for (let index = 0; index < board.length; index += 1) {
    const value = board[index]!
    if (value !== 0) {
      orderedTiles.push({ value, index })
    }
  }
  orderedTiles.sort((left, right) => left.value - right.value)

  return (
    <div
      className="sliding-board"
      style={boardStyle}
      role="group"
      aria-label={`${size}×${size} 数字华容道棋盘，空位在第 ${blankRow + 1} 行，第 ${blankCol + 1} 列`}
    >
      <div className="sliding-grid">
        <span
          className="slide-blank"
          aria-hidden="true"
          style={tileStyle(blankRow, blankCol)}
        />
        {orderedTiles.map(({ value, index }) => {
          const row = Math.floor(index / size)
          const col = index % size
          const canMove = movable.has(index) && !solved
          return (
            <button
              key={`${size}-${value}`}
              type="button"
              className={`slide-tile${canMove ? ' slide-tile--movable' : ''}`}
              style={tileStyle(row, col)}
              aria-label={`数字 ${value}，第 ${row + 1} 行，第 ${col + 1} 列${
                canMove ? '，可移动' : ''
              }`}
              disabled={!canMove}
              onClick={() => onMove(index)}
            >
              <span className="slide-tile__face">{value}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
})
