import { RestartIcon, SwipeIcon, UndoIcon } from '@/components/icons'
import { Board } from '@/games/2048/Board'
import { Scoreboard } from '@/games/2048/Scoreboard'
import { useGame2048 } from '@/games/2048/use-game'
import '@/games/2048/2048.css'

export function Game2048() {
  const {
    game,
    history,
    best,
    isNewRecord,
    ghostBatch,
    animation,
    gain,
    announcement,
    boardRef,
    handleMove,
    handleNewGame,
    handleUndo,
    handleContinue,
  } = useGame2048()

  return (
    <main className="game" aria-labelledby="game-title">
      <section className="hero" aria-label="2048">
        <div className="hero__heading">
          <p className="eyebrow">
            <span className="eyebrow__line" aria-hidden="true" />
            数字合并
            <span className="eyebrow__slash" aria-hidden="true">
              /
            </span>
            NUMBER MERGE
          </p>
          <h1 id="game-title" className="hero__title" tabIndex={-1}>
            2048
            <span className="hero__dot" aria-hidden="true">
              .
            </span>
          </h1>
        </div>
        <p className="hero__lede">
          把相同的数字，
          <br />
          叠在一起。
        </p>
      </section>

      <p
        key={announcement.token}
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement.text}
      </p>

      <section className="control-row" aria-label="分数与游戏操作">
        <Scoreboard
          score={game.score}
          best={best}
          moves={game.moves}
          showRecord={isNewRecord}
          gain={gain}
        />
        <div className="actions" role="group" aria-label="游戏操作">
          <button
            type="button"
            className="action action--primary"
            onClick={handleNewGame}
            aria-label="开始新游戏"
            title="开始新游戏 (N)"
          >
            <RestartIcon />
            <span>新游戏</span>
          </button>
          <button
            type="button"
            className="action action--secondary"
            onClick={handleUndo}
            disabled={history.length === 0}
            aria-label="撤销上一步"
            title="撤销上一步 (U)"
          >
            <UndoIcon />
            <span>撤销</span>
          </button>
        </div>
      </section>

      <div className="board-stage">
        <Board
          game={game}
          ghosts={ghostBatch?.ghosts ?? []}
          newIds={animation.newIds}
          mergedIds={animation.mergedIds}
          canUndo={history.length > 0}
          boardRef={boardRef}
          onMove={handleMove}
          onNewGame={handleNewGame}
          onUndo={handleUndo}
          onContinue={handleContinue}
        />
      </div>

      <footer className="foot">
        <span className="foot__hint">
          <SwipeIcon />
          <span className="foot__hint-wide">滑动棋盘，或使用方向键</span>
          <span className="foot__hint-short">滑动棋盘</span>
        </span>
        <span className="foot__goal">
          目标 <strong>2048</strong>
        </span>
      </footer>
    </main>
  )
}
