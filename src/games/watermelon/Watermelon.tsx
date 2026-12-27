import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { RestartIcon } from '@/components/icons'
import {
  WATERMELON_DANGER_LINE,
  WATERMELON_DROP_Y,
  WATERMELON_TIERS,
  WATERMELON_WORLD_HEIGHT,
  WATERMELON_WORLD_WIDTH,
  clampWatermelonAimX,
  getWatermelonTier,
} from '@/games/watermelon/engine'
import { getWatermelonCollisionShape } from '@/games/watermelon/collision-shapes'
import { FruitArt } from '@/games/watermelon/FruitArt'
import { useWatermelonGame } from '@/games/watermelon/use-game'
import '@/games/watermelon/watermelon.css'

const numberFormatter = new Intl.NumberFormat('zh-CN')
const KEY_STEP = 18

export function Watermelon() {
  const {
    score,
    best,
    currentTier,
    nextTier,
    gameOver,
    canDrop,
    achieved,
    pieces,
    danger,
    worldRef,
    dropAt,
    newGame,
  } = useWatermelonGame()
  const [aimX, setAimX] = useState(WATERMELON_WORLD_WIDTH / 2)
  const activePointerRef = useRef<number | null>(null)
  const safeAimX = clampWatermelonAimX(aimX, currentTier)
  const currentRadius = getWatermelonTier(currentTier).radius
  const currentArtShift = getWatermelonCollisionShape(currentTier)
  const currentName = getWatermelonTier(currentTier).name
  const nextName = getWatermelonTier(nextTier).name
  const largestTier = useMemo(
    () => pieces.reduce((largest, piece) => Math.max(largest, piece.tier), -1),
    [pieces],
  )

  let message: string
  let messageTone = ''
  if (gameOver) {
    message = '水果堆到顶线了。点「再来一局」重新开始。'
    messageTone = ' is-lost'
  } else if (danger) {
    message = '危险！水果快堆到顶线了，赶紧合成。'
    messageTone = ' is-danger'
  } else if (achieved) {
    message = '已经合成大西瓜！继续挑战更高分。'
    messageTone = ' is-won'
  } else {
    message = '按住并左右拖动选位置，松手投放；相同水果碰撞后会合成。'
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) {
        return
      }
      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'BUTTON' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return
      }
      if (gameOver) {
        return
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        const delta = event.key === 'ArrowLeft' ? -KEY_STEP : KEY_STEP
        setAimX(clampWatermelonAimX(safeAimX + delta, currentTier))
      } else if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault()
        dropAt(safeAimX)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [currentTier, dropAt, gameOver, safeAimX])

  const getPointerAim = (clientX: number) => {
    const world = worldRef.current
    if (!world) {
      return safeAimX
    }
    const rect = world.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * WATERMELON_WORLD_WIDTH
    return clampWatermelonAimX(x, currentTier)
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (gameOver) {
      return
    }
    if (activePointerRef.current !== null) {
      if (event.pointerId !== activePointerRef.current) {
        return
      }
    } else if (event.pointerType !== 'mouse' || event.buttons !== 0) {
      return
    }
    setAimX(getPointerAim(event.clientX))
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (
      gameOver ||
      activePointerRef.current !== null ||
      (event.pointerType === 'mouse' && event.button !== 0)
    ) {
      return
    }
    event.preventDefault()
    activePointerRef.current = event.pointerId
    event.currentTarget.setPointerCapture(event.pointerId)
    setAimX(getPointerAim(event.clientX))
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== event.pointerId) {
      return
    }
    event.preventDefault()
    const target = getPointerAim(event.clientX)
    setAimX(target)
    activePointerRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    dropAt(target)
  }

  const handlePointerCancel = (event: PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current === event.pointerId) {
      activePointerRef.current = null
    }
  }

  const aimPercent = (safeAimX / WATERMELON_WORLD_WIDTH) * 100
  const previewWidth = (currentRadius * 2 * 100) / WATERMELON_WORLD_WIDTH

  return (
    <main className="watermelon" aria-labelledby="watermelon-title">
      <section className="watermelon-head">
        <div>
          <p className="eyebrow">
            <span className="eyebrow__line" aria-hidden="true" />
            水果合成
            <span className="eyebrow__slash" aria-hidden="true">
              /
            </span>
            FRUIT MERGE
          </p>
          <h1 id="watermelon-title" className="watermelon-title" tabIndex={-1}>
            合成大西瓜
            <span aria-hidden="true">.</span>
          </h1>
        </div>
        <p className="watermelon-lede">
          相同水果，
          <br />
          一碰就变大。
        </p>
      </section>

      <section className="watermelon-hud" aria-label="分数与下一个水果">
        <div className="watermelon-stat">
          <span>分数</span>
          <strong>{numberFormatter.format(score)}</strong>
        </div>
        <div className="watermelon-stat">
          <span>最高</span>
          <strong>{numberFormatter.format(best)}</strong>
        </div>
        <div className="watermelon-next" aria-label={`下一个水果：${nextName}`}>
          <span className="watermelon-next__label">下一个</span>
          <span className="watermelon-next__fruit" aria-hidden="true">
            <FruitArt tier={nextTier} />
          </span>
        </div>
        <button
          type="button"
          className="watermelon-new"
          aria-label="开始新游戏"
          title="开始新游戏"
          onClick={newGame}
        >
          <RestartIcon />
          <span>新局</span>
        </button>
      </section>

      <div className="watermelon-stage">
        <div
          className={`watermelon-board${danger ? ' is-danger' : ''}${
            gameOver ? ' is-over' : ''
          }`}
          aria-label="合成大西瓜棋盘"
          role="group"
        >
          <div
            className="watermelon-world"
            ref={worldRef}
            role="application"
            tabIndex={0}
            aria-label="水果棋盘。按住并左右拖动选择落点，松手投放；方向键移动，空格或回车投放。相同水果碰撞后会合成。"
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onLostPointerCapture={handlePointerCancel}
            onContextMenu={(event) => event.preventDefault()}
          >
            <div
              className="watermelon-guide"
              aria-hidden="true"
              style={{ left: `${aimPercent}%` }}
            />
            <div
              className="watermelon-danger-line"
              aria-hidden="true"
              style={{ top: `${(WATERMELON_DANGER_LINE / WATERMELON_WORLD_HEIGHT) * 100}%` }}
            >
              <span>危险线</span>
            </div>

            {pieces.map((piece) => {
              const artShift = getWatermelonCollisionShape(piece.tier)
              return (
                <div
                  key={piece.uid}
                  className="watermelon-fruit"
                  data-fruit-uid={piece.uid}
                  data-tier={piece.tier}
                  data-merged={piece.justMerged ? 'true' : undefined}
                  aria-hidden="true"
                  style={{
                    width: `${(getWatermelonTier(piece.tier).radius * 2 * 100) / WATERMELON_WORLD_WIDTH}%`,
                    zIndex: piece.tier + 1,
                  }}
                >
                  <FruitArt
                    tier={piece.tier}
                    style={{
                      transform: `translate(${artShift.artShiftX}%, ${artShift.artShiftY}%)`,
                    }}
                  />
                </div>
              )
            })}

            {!gameOver ? (
              <div
                className={`watermelon-preview${canDrop ? '' : ' is-cooling'}`}
                aria-hidden="true"
                data-tier={currentTier}
                style={{
                  left: `${aimPercent}%`,
                  top: `${(WATERMELON_DROP_Y / WATERMELON_WORLD_HEIGHT) * 100}%`,
                  width: `${previewWidth}%`,
                  opacity: canDrop ? 1 : 0.32,
                }}
              >
                <FruitArt
                  tier={currentTier}
                  style={{
                    transform: `translate(${currentArtShift.artShiftX}%, ${currentArtShift.artShiftY}%)`,
                  }}
                />
              </div>
            ) : null}
          </div>

          {gameOver ? (
            <div
              className="watermelon-over"
              role="dialog"
              aria-modal="true"
              aria-labelledby="watermelon-over-title"
            >
              <span className="watermelon-over__eyebrow">GAME OVER</span>
              <h2 id="watermelon-over-title">水果堆到顶线了</h2>
              <p className="watermelon-over__score">
                本局得分
                <strong>{numberFormatter.format(score)}</strong>
              </p>
              <p className="watermelon-over__best">
                最高分 {numberFormatter.format(best)}
              </p>
              <button type="button" className="watermelon-again" onClick={newGame} autoFocus>
                <RestartIcon />
                再来一局
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <p
        className={`watermelon-message${messageTone}`}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {message}
      </p>

      <div
        className="watermelon-chain"
        role="img"
        aria-label={`水果合成顺序：${WATERMELON_TIERS.map((fruit) => fruit.name).join('、')}`}
      >
        {WATERMELON_TIERS.map((fruit, tier) => (
          <span
            key={fruit.name}
            className={`watermelon-chain__fruit${
              tier === largestTier ? ' watermelon-chain__fruit--current' : ''
            }`}
            aria-hidden="true"
          >
            <FruitArt tier={tier} />
          </span>
        ))}
      </div>

      <span className="watermelon-sr-only">
        当前水果 {currentName}，下一个 {nextName}。棋盘上有 {pieces.length} 个水果。
      </span>
    </main>
  )
}
