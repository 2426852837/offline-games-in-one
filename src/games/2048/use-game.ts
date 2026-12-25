import { useCallback, useEffect, useRef, useState } from 'react'
import {
  applyMove,
  continueAfterWin,
  createInitialState,
  type Direction,
  type GameState,
  type Ghost,
} from '@/games/2048/engine'
import {
  MAX_HISTORY,
  loadBestScore,
  loadSession,
  saveBestScore,
  saveSession,
} from '@/games/2048/storage'

interface InitialSession {
  game: GameState
  history: GameState[]
  best: number
  fresh: boolean
}

export interface AnimationState {
  token: number
  newIds: number[]
  mergedIds: number[]
}

export interface GhostBatch {
  token: number
  ghosts: Ghost[]
}

export interface GainPulse {
  value: number
  token: number
}

export interface Announcement {
  text: string
  token: number
}

const DIRECTION_BY_KEY: Record<string, Direction> = {
  arrowup: 'up',
  arrowdown: 'down',
  arrowleft: 'left',
  arrowright: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
}

function loadInitialSession(): InitialSession {
  const saved = loadSession()
  const game = saved?.state ?? createInitialState()

  return {
    game,
    history: saved?.history ?? [],
    best: Math.max(loadBestScore(), game.score),
    fresh: saved === null,
  }
}

export function useGame2048() {
  const [initial] = useState(loadInitialSession)
  const [game, setGame] = useState<GameState>(initial.game)
  const [history, setHistory] = useState<GameState[]>(initial.history)
  const [best, setBest] = useState(initial.best)
  const [isNewRecord, setIsNewRecord] = useState(false)
  const [ghostBatch, setGhostBatch] = useState<GhostBatch | null>(null)
  const [animation, setAnimation] = useState<AnimationState>(() => ({
    token: 0,
    newIds: initial.fresh ? initial.game.tiles.map((tile) => tile.id) : [],
    mergedIds: [],
  }))
  const [gain, setGain] = useState<GainPulse | null>(null)
  const [announcement, setAnnouncement] = useState<Announcement>({ text: '', token: 0 })
  const tokenRef = useRef(0)
  const boardRef = useRef<HTMLDivElement>(null)

  const announce = useCallback((text: string) => {
    tokenRef.current += 1
    setAnnouncement({ text, token: tokenRef.current })
  }, [])

  const focusBoard = useCallback(() => {
    window.requestAnimationFrame(() => {
      boardRef.current?.focus({ preventScroll: true })
    })
  }, [])

  useEffect(() => {
    saveSession(game, history)
  }, [game, history])

  useEffect(() => {
    saveBestScore(best)
  }, [best])

  useEffect(() => {
    if (animation.newIds.length === 0 && animation.mergedIds.length === 0) {
      return
    }

    const token = animation.token
    const timer = window.setTimeout(() => {
      setAnimation((current) =>
        current.token === token ? { ...current, newIds: [], mergedIds: [] } : current,
      )
    }, 390)
    return () => window.clearTimeout(timer)
  }, [animation])

  useEffect(() => {
    if (!ghostBatch) {
      return
    }

    const token = ghostBatch.token
    const timer = window.setTimeout(() => {
      setGhostBatch((current) => (current?.token === token ? null : current))
    }, 190)
    return () => window.clearTimeout(timer)
  }, [ghostBatch])

  useEffect(() => {
    if (!gain) {
      return
    }

    const token = gain.token
    const timer = window.setTimeout(() => {
      setGain((current) => (current?.token === token ? null : current))
    }, 900)
    return () => window.clearTimeout(timer)
  }, [gain])

  const handleMove = useCallback(
    (direction: Direction) => {
      if (game.status !== 'playing') {
        return
      }

      const outcome = applyMove(game, direction)
      if (!outcome) {
        announce('这个方向无法移动，请换个方向试试。')
        return
      }

      tokenRef.current += 1
      const token = tokenRef.current
      const next = outcome.state

      setHistory((current) => [...current.slice(-(MAX_HISTORY - 1)), game])
      setGame(next)
      if (next.score > best) {
        setBest(next.score)
        setIsNewRecord(true)
      }
      setGhostBatch(outcome.ghosts.length > 0 ? { token, ghosts: outcome.ghosts } : null)
      setAnimation({
        token,
        newIds: outcome.spawnedId === null ? [] : [outcome.spawnedId],
        mergedIds: outcome.mergedIds,
      })
      setGain(outcome.gained > 0 ? { value: outcome.gained, token } : null)

      if (next.status === 'won') {
        announce(`恭喜，你合成了 2048！本局得分 ${next.score}。`)
      } else if (next.status === 'over') {
        announce(`没有可移动的方向了。本局结束，得分 ${next.score}。`)
      } else if (outcome.gained > 0) {
        announce(`合并成功，加 ${outcome.gained} 分，当前得分 ${next.score}。`)
      } else {
        announce(`已移动，当前得分 ${next.score}。`)
      }
    },
    [announce, best, game],
  )

  const handleNewGame = useCallback(() => {
    const fresh = createInitialState(Math.random, game.nextId)
    tokenRef.current += 1

    setGame(fresh)
    setHistory([])
    setGhostBatch(null)
    setAnimation({
      token: tokenRef.current,
      newIds: fresh.tiles.map((tile) => tile.id),
      mergedIds: [],
    })
    setGain(null)
    setIsNewRecord(false)
    announce('新游戏开始，祝你好运。')
    focusBoard()
  }, [announce, focusBoard, game.nextId])

  const handleUndo = useCallback(() => {
    const previous = history[history.length - 1]
    if (!previous) {
      return
    }

    tokenRef.current += 1
    setHistory((current) => current.slice(0, -1))
    setGame(previous)
    setGhostBatch(null)
    setAnimation({ token: tokenRef.current, newIds: [], mergedIds: [] })
    setGain(null)
    announce('已撤销上一步。')
    focusBoard()
  }, [announce, focusBoard, history])

  const handleContinue = useCallback(() => {
    if (game.status !== 'won') {
      return
    }

    const next = continueAfterWin(game)
    tokenRef.current += 1
    setGame(next)
    setGhostBatch(null)
    setAnimation({ token: tokenRef.current, newIds: [], mergedIds: [] })
    setGain(null)
    announce(
      next.status === 'playing'
        ? '继续挑战，向更高的数字出发。'
        : '棋盘已无可用移动，本局结束。',
    )
    if (next.status === 'playing') {
      focusBoard()
    }
  }, [announce, focusBoard, game])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return
      }

      const key = event.key.toLowerCase()
      const direction = DIRECTION_BY_KEY[key]
      if (direction) {
        event.preventDefault()
        if (game.status === 'playing') {
          handleMove(direction)
        }
        return
      }

      if (key === 'u') {
        event.preventDefault()
        if (!event.repeat) {
          handleUndo()
        }
      } else if (key === 'n') {
        event.preventDefault()
        if (!event.repeat) {
          handleNewGame()
        }
      } else if (key === 'escape' && game.status === 'won') {
        event.preventDefault()
        handleContinue()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [game.status, handleContinue, handleMove, handleNewGame, handleUndo])

  return {
    game,
    history,
    best,
    isNewRecord: isNewRecord && best > 0 && game.score >= best,
    ghostBatch,
    animation,
    gain,
    announcement,
    boardRef,
    handleMove,
    handleNewGame,
    handleUndo,
    handleContinue,
  }
}
