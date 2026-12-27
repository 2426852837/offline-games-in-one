import { useEffect, type ComponentType } from 'react'
import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import {
  HashRouter,
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  matchPath,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { Game2048 } from '@/games/2048/Game2048'
import { Minesweeper } from '@/games/minesweeper/Minesweeper'
import { SlidingPuzzle } from '@/games/sliding/SlidingPuzzle'
import { Sudoku } from '@/games/sudoku/Sudoku'
import { Watermelon } from '@/games/watermelon/Watermelon'
import { HomePage } from '@/pages/HomePage'

interface GameRoute {
  slug: string
  title: string
  Component: ComponentType
}

const GAMES: GameRoute[] = [
  {
    slug: '2048',
    title: '2048 · 离线游戏合集',
    Component: Game2048,
  },
  {
    slug: 'minesweeper',
    title: '扫雷 · 离线游戏合集',
    Component: Minesweeper,
  },
  {
    slug: 'sudoku',
    title: '数独 · 离线游戏合集',
    Component: Sudoku,
  },
  {
    slug: 'sliding-puzzle',
    title: '数字华容道 · 离线游戏合集',
    Component: SlidingPuzzle,
  },
  {
    slug: 'watermelon',
    title: '合成大西瓜 · 离线游戏合集',
    Component: Watermelon,
  },
]

const HOME_TITLE = '离线游戏合集 · 选一款游戏'

function AppLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const currentGame = GAMES.find((game) =>
    matchPath({ path: `/${game.slug}`, end: true }, location.pathname),
  )

  useEffect(() => {
    document.title = currentGame?.title ?? HOME_TITLE
    const frame = window.requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [currentGame])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      return
    }

    let disposed = false
    let removeListener: (() => Promise<void>) | undefined

    void CapacitorApp.addListener('backButton', () => {
      if (currentGame) {
        navigate('/')
      } else {
        void CapacitorApp.exitApp()
      }
    }).then((listener) => {
      if (disposed) {
        void listener.remove()
      } else {
        removeListener = () => listener.remove()
      }
    })

    return () => {
      disposed = true
      if (removeListener) {
        void removeListener()
      }
    }
  }, [currentGame, navigate])

  return (
    <div className="app">
      <div className="app__aura" aria-hidden="true" />

      <header className="topbar">
        <Link className="brand" to="/">
          <span className="brand__mark" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="brand__copy">
            <strong>离线游戏合集</strong>
            <small>OFFLINE PLAYROOM</small>
          </span>
        </Link>
        {currentGame ? (
          <Link className="topbar__back" to="/">
            <span aria-hidden="true">←</span>
            游戏大厅
          </Link>
        ) : (
          <span className="topbar__edition">VOL. 01</span>
        )}
      </header>

      <Outlet />
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          {GAMES.map(({ slug, Component }) => (
            <Route key={slug} path={slug} element={<Component />} />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
