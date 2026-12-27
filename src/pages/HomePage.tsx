import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRightIcon, FlagIcon } from '@/components/icons'
import { loadBestScore, loadSession } from '@/games/2048/storage'
import { FruitArt } from '@/games/watermelon/FruitArt'
import '@/styles/home.css'

interface HomeSnapshot {
  best: number
  hasProgress: boolean
}

const MINI_BOARD = [
  2, 2, 0, 0,
  0, 4, 0, 0,
  0, 0, 8, 0,
  0, 0, 0, 16,
] as const

const MINE_MINI_BOARD = [
  'hidden', 'hidden', '1', 'hidden',
  'hidden', 'flag', 'hidden', '2',
  '1', 'hidden', 'hidden', 'hidden',
  'hidden', '2', 'hidden', 'hidden',
] as const

const SUDOKU_MINI_BOARD = [5, 3, 7, 6, 0, 2, 0, 8, 4] as const

const SLIDING_MINI_BOARD = [1, 2, 3, 4, 0, 5, 7, 8, 6] as const

const WATERMELON_MINI_BOARD = [1, 4, 3, 7, 10, 5, 2, 6, 8] as const

const numberFormatter = new Intl.NumberFormat('zh-CN')

function readSnapshot(): HomeSnapshot {
  const session = loadSession()
  return {
    best: loadBestScore(),
    hasProgress: session !== null && session.state.moves > 0,
  }
}

export function HomePage() {
  const [snapshot] = useState(readSnapshot)
  const bestLabel = snapshot.best > 0 ? numberFormatter.format(snapshot.best) : '暂无'

  return (
    <main className="home" aria-labelledby="home-title">
      <section className="home-hero">
        <p className="eyebrow">
          <span className="eyebrow__line" aria-hidden="true" />
          离线游戏合集
          <span className="eyebrow__slash" aria-hidden="true">
            /
          </span>
          PICK A GAME
        </p>
        <h1 id="home-title" className="home-title" tabIndex={-1}>
          今天，
          <br />
          <span>玩点什么？</span>
        </h1>
        <p className="home-hero__copy">不用登录，打开就玩。选一款，马上开始。</p>
      </section>

      <section className="shelf" aria-labelledby="shelf-title">
        <div className="shelf__head">
          <h2 id="shelf-title">选择游戏</h2>
          <span>5 款可玩</span>
        </div>

        <Link
          className="game-card game-card--2048"
          to="/2048"
          aria-label={`${snapshot.hasProgress ? '继续' : '开始'} 2048，数字合并游戏`}
        >
          <div className="game-card__top">
            <span className="game-card__index">01</span>
            <span className="game-card__type">
              数字合并 <small>NUMBER MERGE</small>
            </span>
            <span className="game-card__status">
              <i aria-hidden="true" />
              可玩
            </span>
          </div>

          <div className="game-card__main">
            <div className="game-card__copy">
              <h3 className="game-card__title">
                2048
                <span aria-hidden="true">.</span>
              </h3>
              <p className="game-card__desc">滑动方块，让相同的数字相遇。</p>
            </div>
            <div className="mini-board" aria-hidden="true">
              {MINI_BOARD.map((value, index) => (
                <span
                  key={index}
                  className={`mini-board__cell${value ? ` mini-board__cell--${value}` : ''}`}
                >
                  {value || ''}
                </span>
              ))}
            </div>
          </div>

          <div className="game-card__bottom">
            <span className="game-card__best">
              最佳 <strong>{bestLabel}</strong>
            </span>
            <span className="game-card__cta">
              {snapshot.hasProgress ? '继续上局' : '开始游戏'}
              <ArrowRightIcon />
            </span>
          </div>
        </Link>

        <Link
          className="game-card game-card--minesweeper game-card--compact"
          to="/minesweeper"
          aria-label="进入扫雷游戏"
        >
          <div className="game-card__top">
            <span className="game-card__index">02</span>
            <span className="game-card__type">
              推理排雷 <small>MINESWEEPER</small>
            </span>
            <span className="game-card__status">
              <i aria-hidden="true" />
              可玩
            </span>
          </div>

          <div className="game-card__main">
            <div className="game-card__copy">
              <h3 className="game-card__title">
                扫雷
                <span aria-hidden="true">.</span>
              </h3>
              <p className="game-card__desc">翻开安全格，避开所有的雷。</p>
            </div>
            <div className="mini-mines" aria-hidden="true">
              {MINE_MINI_BOARD.map((cell, index) =>
                cell === 'flag' ? (
                  <span key={index} className="mini-mines__cell mini-mines__cell--flag">
                    <FlagIcon />
                  </span>
                ) : (
                  <span
                    key={index}
                    className={`mini-mines__cell${
                      cell === 'hidden'
                        ? ' mini-mines__cell--hidden'
                        : ` mini-mines__cell--open mini-mines__cell--n${cell}`
                    }`}
                  >
                    {cell === 'hidden' ? '' : cell}
                  </span>
                ),
              )}
            </div>
          </div>

          <div className="game-card__bottom">
            <span className="game-card__best">3 种难度 + 自定义</span>
            <span className="game-card__cta">
              进入游戏
              <ArrowRightIcon />
            </span>
          </div>
        </Link>

        <Link
          className="game-card game-card--sudoku game-card--compact"
          to="/sudoku"
          aria-label="进入数独游戏"
        >
          <div className="game-card__top">
            <span className="game-card__index">03</span>
            <span className="game-card__type">
              逻辑填数 <small>SUDOKU</small>
            </span>
            <span className="game-card__status">
              <i aria-hidden="true" />
              可玩
            </span>
          </div>

          <div className="game-card__main">
            <div className="game-card__copy">
              <h3 className="game-card__title">
                数独
                <span aria-hidden="true">.</span>
              </h3>
              <p className="game-card__desc">每一格，都有答案。</p>
            </div>
            <div className="mini-sudoku" aria-hidden="true">
              {SUDOKU_MINI_BOARD.map((value, index) => (
                <span
                  key={index}
                  className={`mini-sudoku__cell${
                    value === 0 ? ' mini-sudoku__cell--empty' : ''
                  }`}
                >
                  {value || ''}
                </span>
              ))}
            </div>
          </div>

          <div className="game-card__bottom">
            <span className="game-card__best">3 种难度</span>
            <span className="game-card__cta">
              进入游戏
              <ArrowRightIcon />
            </span>
          </div>
        </Link>

        <Link
          className="game-card game-card--sliding game-card--compact"
          to="/sliding-puzzle"
          aria-label="进入数字华容道游戏"
        >
          <div className="game-card__top">
            <span className="game-card__index">04</span>
            <span className="game-card__type">
              滑块拼图 <small>SLIDING PUZZLE</small>
            </span>
            <span className="game-card__status">
              <i aria-hidden="true" />
              可玩
            </span>
          </div>

          <div className="game-card__main">
            <div className="game-card__copy">
              <h3 className="game-card__title">
                数字华容道
                <span aria-hidden="true">.</span>
              </h3>
              <p className="game-card__desc">滑动数字，把顺序找回来。</p>
            </div>
            <div className="mini-sliding" aria-hidden="true">
              {SLIDING_MINI_BOARD.map((value, index) => (
                <span
                  key={index}
                  className={`mini-sliding__cell${
                    value === 0 ? ' mini-sliding__cell--empty' : ''
                  }`}
                >
                  {value || ''}
                </span>
              ))}
            </div>
          </div>

          <div className="game-card__bottom">
            <span className="game-card__best">3 种尺寸 + 自定义</span>
            <span className="game-card__cta">
              进入游戏
              <ArrowRightIcon />
            </span>
          </div>
        </Link>

        <Link
          className="game-card game-card--watermelon game-card--compact"
          to="/watermelon"
          aria-label="进入合成大西瓜游戏"
        >
          <div className="game-card__top">
            <span className="game-card__index">05</span>
            <span className="game-card__type">
              水果合成 <small>SUIKA</small>
            </span>
            <span className="game-card__status">
              <i aria-hidden="true" />
              可玩
            </span>
          </div>

          <div className="game-card__main">
            <div className="game-card__copy">
              <h3 className="game-card__title">
                合成大西瓜
                <span aria-hidden="true">.</span>
              </h3>
              <p className="game-card__desc">相同水果，一碰就变大。</p>
            </div>
            <div className="mini-watermelon" aria-hidden="true">
              {WATERMELON_MINI_BOARD.map((tier, index) => (
                <span key={index} className="mini-watermelon__cell">
                  <FruitArt tier={tier} />
                </span>
              ))}
            </div>
          </div>

          <div className="game-card__bottom">
            <span className="game-card__best">经典合并 · 最高分</span>
            <span className="game-card__cta">
              进入游戏
              <ArrowRightIcon />
            </span>
          </div>
        </Link>
      </section>

      <p className="home__note">进度自动保存在本机</p>
    </main>
  )
}
