import { memo, useRef, type CSSProperties } from 'react'
import { FlagIcon, MineIcon } from '@/components/icons'
import type { Cell, GameState } from '@/games/minesweeper/engine'

interface MineBoardProps {
  game: GameState
  paused: boolean
  onCellClick: (index: number) => void
  onFlag: (index: number) => void
  onChord: (index: number) => void
}

const NUMBER_CLICK_WINDOW_MS = 400

function cellLabel(
  cell: Cell,
  index: number,
  cols: number,
  gameStatus: GameState['status'],
): string {
  const position = `第 ${Math.floor(index / cols) + 1} 行，第 ${(index % cols) + 1} 列`

  if (cell.state === 'flagged') {
    if (gameStatus === 'lost') {
      return cell.mine ? `${position}，已标记，地雷` : `${position}，错误标记`
    }
    return `${position}，已标记`
  }
  if (cell.state === 'hidden') {
    return `${position}，未翻开`
  }
  if (cell.mine) {
    return `${position}，地雷`
  }
  if (cell.adjacent > 0) {
    return `${position}，周围有 ${cell.adjacent} 颗雷${
      gameStatus === 'playing' ? '，双击可展开周围' : ''
    }`
  }
  return `${position}，安全空格`
}

function cellClassName(cell: Cell, index: number, explodedIndex: number | null): string {
  const classes = ['mine-cell']
  if (cell.state === 'revealed') {
    classes.push('mine-cell--revealed')
    if (cell.mine) {
      classes.push('mine-cell--mine')
    } else if (cell.adjacent > 0) {
      classes.push(`mine-cell--n${cell.adjacent}`)
    }
  } else if (cell.state === 'flagged') {
    classes.push('mine-cell--flagged')
  } else {
    classes.push('mine-cell--hidden')
  }
  if (index === explodedIndex) {
    classes.push('mine-cell--exploded')
  }
  return classes.join(' ')
}

export const MineBoard = memo(function MineBoard({
  game,
  paused,
  onCellClick,
  onFlag,
  onChord,
}: MineBoardProps) {
  const gameOver = game.status === 'won' || game.status === 'lost'
  const inactive = gameOver || paused
  const lastNumberClick = useRef<{ index: number; game: GameState; time: number } | null>(null)
  const boardStyle = {
    '--cols': game.config.cols,
    '--rows': game.config.rows,
    '--ratio': game.config.cols / game.config.rows,
    '--cell-font': `${(66 / game.config.cols).toFixed(2)}cqw`,
  } as CSSProperties

  const handleCellClick = (index: number) => {
    if (inactive) {
      return
    }
    const cell = game.cells[index]!
    const isOpenNumber =
      game.status === 'playing' && cell.state === 'revealed' && !cell.mine && cell.adjacent > 0

    if (!isOpenNumber) {
      lastNumberClick.current = null
      onCellClick(index)
      return
    }

    const now = performance.now()
    const previous = lastNumberClick.current
    if (
      previous &&
      previous.game === game &&
      previous.index === index &&
      now - previous.time <= NUMBER_CLICK_WINDOW_MS
    ) {
      lastNumberClick.current = null
      onChord(index)
      return
    }

    lastNumberClick.current = { index, game, time: now }
    onCellClick(index)
  }

  return (
    <div
      className="mine-board"
      style={boardStyle}
      role="group"
      aria-label={`扫雷棋盘，${game.config.rows} 行 ${game.config.cols} 列`}
      onContextMenu={(event) => event.preventDefault()}
    >
      {game.cells.map((cell, index) => {
        const wrongFlag = game.status === 'lost' && cell.state === 'flagged' && !cell.mine
        const classes = cellClassName(cell, index, game.explodedIndex)
        return (
          <button
            key={index}
            type="button"
            className={`${classes}${wrongFlag ? ' mine-cell--wrong' : ''}`}
            aria-label={cellLabel(cell, index, game.config.cols, game.status)}
            title={
              game.status === 'playing' &&
              cell.state === 'revealed' &&
              !cell.mine &&
              cell.adjacent > 0
                ? '双击展开周围（周边旗数需等于数字）'
                : undefined
            }
            disabled={inactive}
            onClick={() => handleCellClick(index)}
            onContextMenu={(event) => {
              event.preventDefault()
              onFlag(index)
            }}
          >
            {cell.state === 'flagged' ? (
              <FlagIcon />
            ) : cell.state === 'revealed' && cell.mine ? (
              <MineIcon />
            ) : cell.state === 'revealed' && cell.adjacent > 0 ? (
              cell.adjacent
            ) : null}
          </button>
        )
      })}
    </div>
  )
})
