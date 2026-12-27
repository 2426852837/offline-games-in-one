import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import * as Matter from 'matter-js'
import {
  WATERMELON_DANGER_LINE,
  WATERMELON_DROP_Y,
  WATERMELON_MAX_TIER,
  WATERMELON_WALL,
  WATERMELON_WORLD_HEIGHT,
  WATERMELON_WORLD_WIDTH,
  clampWatermelonAimX,
  getNextWatermelonTier,
  getWatermelonTopExtent,
  getWatermelonMergeScore,
  getWatermelonTier,
  randomWatermelonSpawnTier,
} from '@/games/watermelon/engine'
import { getWatermelonCollisionShape } from '@/games/watermelon/collision-shapes'
import {
  loadWatermelonProgress,
  saveWatermelonProgress,
  type SavedWatermelonFruit,
} from '@/games/watermelon/storage'

const STEP_MS = 1000 / 60
const MAX_FRAME_MS = 50
const COOLDOWN_MS = 420
const DANGER_HOLD_MS = 1800
const MERGE_CHAIN_DELAY_MS = 280

interface UiPiece {
  uid: number
  tier: number
  justMerged?: boolean
}

interface WatermelonUi {
  score: number
  best: number
  currentTier: number
  nextTier: number
  gameOver: boolean
  canDrop: boolean
  achieved: boolean
  pieces: UiPiece[]
}

interface FruitMeta {
  uid: number
  tier: number
  bornAt: number
  mergeReadyAt: number
}

interface PendingPair {
  a: Matter.Body
  b: Matter.Body
}

interface Runtime {
  engine: Matter.Engine
  fruitBodies: Map<number, Matter.Body>
  meta: Map<number, FruitMeta>
  pendingPairs: PendingPair[]
  deferredPairs: PendingPair[]
  dangerSince: number | null
  danger: boolean
  lastTime: number
  accumulator: number
  raf: number | null
}

interface FruitPose {
  angle: number
  vx: number
  vy: number
  angularVelocity: number
}

function createFreshUi(): WatermelonUi {
  return {
    score: 0,
    best: 0,
    currentTier: randomWatermelonSpawnTier(),
    nextTier: randomWatermelonSpawnTier(),
    gameOver: false,
    canDrop: true,
    achieved: false,
    pieces: [],
  }
}

function createUiFromSaved(): WatermelonUi {
  const saved = loadWatermelonProgress()
  if (!saved) {
    return createFreshUi()
  }
  return {
    score: saved.score,
    best: Math.max(saved.best, saved.score),
    currentTier: saved.currentTier,
    nextTier: saved.nextTier,
    gameOver: saved.gameOver,
    canDrop: !saved.gameOver,
    achieved: saved.achieved,
    pieces: saved.fruits.map((fruit, index) => ({
      uid: index + 1,
      tier: fruit.tier,
    })),
  }
}

function createFruitBody(
  tier: number,
  x: number,
  y: number,
  pose?: FruitPose,
): Matter.Body {
  const { vertices } = getWatermelonCollisionShape(tier)
  const radius = getWatermelonTier(tier).radius
  const body = Matter.Bodies.fromVertices(
    x,
    y,
    [
      vertices.map(([vx, vy]) => ({
        x: (vx * radius) / 50,
        y: (vy * radius) / 50,
      })),
    ],
    {
      label: 'watermelon-fruit',
      restitution: 0.18,
      friction: 0.32,
      frictionStatic: 0.52,
      frictionAir: 0.004,
      density: 0.001,
      slop: 0.01,
      sleepThreshold: 70,
    },
  )
  if (pose) {
    Matter.Body.setAngle(body, pose.angle)
    Matter.Body.setVelocity(body, { x: pose.vx, y: pose.vy })
    Matter.Body.setAngularVelocity(body, pose.angularVelocity)
  }
  return body
}

function addFruitBody(
  runtime: Runtime,
  uid: number,
  tier: number,
  x: number,
  y: number,
  pose?: FruitPose,
  bornAt = performance.now(),
  mergeReadyAt = bornAt,
): Matter.Body {
  const body = createFruitBody(tier, x, y, pose)
  Matter.Composite.add(runtime.engine.world, body)
  runtime.fruitBodies.set(uid, body)
  runtime.meta.set(body.id, { uid, tier, bornAt, mergeReadyAt })
  return body
}

function syncFruitElements(
  runtime: Runtime,
  elements: ReadonlyMap<number, HTMLElement>,
): void {
  for (const [uid, body] of runtime.fruitBodies) {
    const element = elements.get(uid)
    if (!element) {
      continue
    }
    element.style.left = `${(body.position.x / WATERMELON_WORLD_WIDTH) * 100}%`
    element.style.top = `${(body.position.y / WATERMELON_WORLD_HEIGHT) * 100}%`
    element.style.transform = `translate(-50%, -50%) rotate(${body.angle}rad)`
  }
}

function removeAllFruits(runtime: Runtime): void {
  for (const body of runtime.fruitBodies.values()) {
    Matter.Composite.remove(runtime.engine.world, body, true)
  }
  runtime.fruitBodies.clear()
  runtime.meta.clear()
  runtime.pendingPairs.length = 0
  runtime.deferredPairs.length = 0
  runtime.dangerSince = null
  runtime.danger = false
  runtime.accumulator = 0
  runtime.lastTime = performance.now()
}

export function useWatermelonGame() {
  const [game, setGame] = useState<WatermelonUi>(createUiFromSaved)
  const [danger, setDanger] = useState(false)
  const gameRef = useRef(game)
  const runtimeRef = useRef<Runtime | null>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const fruitElementsRef = useRef(new Map<number, HTMLElement>())
  const nextUidRef = useRef((loadWatermelonProgress()?.fruits.length ?? 0) + 1)

  const commitGame = useCallback(
    (updater: (current: WatermelonUi) => WatermelonUi) => {
      const next = updater(gameRef.current)
      gameRef.current = next
      setGame(next)
    },
    [],
  )

  const persistSnapshot = useCallback(() => {
    const runtime = runtimeRef.current
    if (!runtime) {
      return
    }
    const current = gameRef.current
    const fruits: SavedWatermelonFruit[] = []
    for (const body of runtime.fruitBodies.values()) {
      const meta = runtime.meta.get(body.id)
      if (!meta) {
        continue
      }
      fruits.push({
        tier: meta.tier,
        x: body.position.x,
        y: body.position.y,
        angle: body.angle,
        vx: body.velocity.x,
        vy: body.velocity.y,
        angularVelocity: body.angularVelocity,
      })
    }
    saveWatermelonProgress({
      score: current.score,
      best: current.best,
      currentTier: current.currentTier,
      nextTier: current.nextTier,
      gameOver: current.gameOver,
      achieved: current.achieved,
      fruits,
    })
  }, [])

  useLayoutEffect(() => {
    const saved = loadWatermelonProgress()
    const engine = Matter.Engine.create({
      gravity: { x: 0, y: 1.12 },
      enableSleeping: true,
      positionIterations: 10,
      velocityIterations: 8,
    })
    const wallOptions: Matter.IChamferableBodyDefinition = {
      isStatic: true,
      friction: 0.4,
      frictionStatic: 0.5,
      restitution: 0.02,
      label: 'watermelon-wall',
    }
    const walls = [
      Matter.Bodies.rectangle(
        -WATERMELON_WALL / 2,
        WATERMELON_WORLD_HEIGHT / 2,
        WATERMELON_WALL,
        WATERMELON_WORLD_HEIGHT + WATERMELON_WALL * 2,
        wallOptions,
      ),
      Matter.Bodies.rectangle(
        WATERMELON_WORLD_WIDTH + WATERMELON_WALL / 2,
        WATERMELON_WORLD_HEIGHT / 2,
        WATERMELON_WALL,
        WATERMELON_WORLD_HEIGHT + WATERMELON_WALL * 2,
        wallOptions,
      ),
      Matter.Bodies.rectangle(
        WATERMELON_WORLD_WIDTH / 2,
        WATERMELON_WORLD_HEIGHT + WATERMELON_WALL / 2,
        WATERMELON_WORLD_WIDTH + WATERMELON_WALL * 2,
        WATERMELON_WALL,
        wallOptions,
      ),
    ]
    Matter.Composite.add(engine.world, walls)

    const runtime: Runtime = {
      engine,
      fruitBodies: new Map(),
      meta: new Map(),
      pendingPairs: [],
      deferredPairs: [],
      dangerSince: null,
      danger: false,
      lastTime: performance.now(),
      accumulator: 0,
      raf: null,
    }
    runtimeRef.current = runtime

    if (saved) {
      saved.fruits.forEach((fruit, index) => {
        addFruitBody(
          runtime,
          index + 1,
          fruit.tier,
          fruit.x,
          fruit.y,
          fruit,
        )
      })
    }

    const handleCollision = (event: Matter.IEventCollision<Matter.Engine>) => {
      for (const pair of event.pairs) {
        if (runtime.meta.has(pair.bodyA.id) && runtime.meta.has(pair.bodyB.id)) {
          runtime.pendingPairs.push({ a: pair.bodyA, b: pair.bodyB })
        }
      }
    }
    Matter.Events.on(engine, 'collisionStart', handleCollision)
    Matter.Events.on(engine, 'collisionActive', handleCollision)

    const processMerges = (now: number) => {
      if (runtime.pendingPairs.length === 0 && runtime.deferredPairs.length === 0) {
        return
      }
      const pairs = [...runtime.pendingPairs, ...runtime.deferredPairs]
      runtime.pendingPairs = []
      runtime.deferredPairs = []
      const claimed = new Set<number>()
      const seenPairs = new Set<string>()
      const removedUids: number[] = []
      const addedPieces: UiPiece[] = []
      let scoreGain = 0
      let madeWatermelon = false

      for (const pair of pairs) {
        const { a, b } = pair
        const pairKey = a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`
        if (seenPairs.has(pairKey)) {
          continue
        }
        seenPairs.add(pairKey)
        if (claimed.has(a.id) || claimed.has(b.id)) {
          continue
        }
        const metaA = runtime.meta.get(a.id)
        const metaB = runtime.meta.get(b.id)
        if (!metaA || !metaB || metaA.tier !== metaB.tier) {
          continue
        }
        if (now < metaA.mergeReadyAt || now < metaB.mergeReadyAt) {
          runtime.deferredPairs.push(pair)
          continue
        }
        claimed.add(a.id)
        claimed.add(b.id)
        removedUids.push(metaA.uid, metaB.uid)

        const inputTier = metaA.tier
        const nextTier = getNextWatermelonTier(inputTier)
        scoreGain += getWatermelonMergeScore(inputTier)
        if (inputTier === WATERMELON_MAX_TIER) {
          madeWatermelon = true
        }

        Matter.Composite.remove(engine.world, a, true)
        Matter.Composite.remove(engine.world, b, true)
        runtime.meta.delete(a.id)
        runtime.meta.delete(b.id)
        runtime.fruitBodies.delete(metaA.uid)
        runtime.fruitBodies.delete(metaB.uid)

        const x = (a.position.x + b.position.x) / 2
        const y = (a.position.y + b.position.y) / 2

        if (nextTier === null) {
          continue
        }
        if (nextTier === WATERMELON_MAX_TIER) {
          madeWatermelon = true
        }

        const uid = nextUidRef.current
        nextUidRef.current += 1
        addFruitBody(
          runtime,
          uid,
          nextTier,
          x,
          y,
          {
            angle: 0,
            vx: (a.velocity.x + b.velocity.x) * 0.5,
            vy: (a.velocity.y + b.velocity.y) * 0.5,
            angularVelocity: 0,
          },
          now,
          now + MERGE_CHAIN_DELAY_MS,
        )
        addedPieces.push({ uid, tier: nextTier, justMerged: true })
      }

      if (removedUids.length === 0) {
        return
      }
      // A merged body can lose its only contact with a sleeping stack. Matter
      // only wakes bodies through active collisions, so explicitly wake every
      // survivor here; gravity will settle the newly unsupported fruit again.
      for (const body of runtime.fruitBodies.values()) {
        if (body.isSleeping) {
          Matter.Sleeping.set(body, false)
        }
      }
      const removed = new Set(removedUids)
      commitGame((current) => {
        const score = current.score + scoreGain
        return {
          ...current,
          score,
          best: Math.max(current.best, score),
          achieved: current.achieved || madeWatermelon,
          pieces: [
            ...current.pieces.filter((piece) => !removed.has(piece.uid)),
            ...addedPieces,
          ],
        }
      })
      persistSnapshot()
    }

    const checkDanger = (now: number) => {
      if (gameRef.current.gameOver) {
        return
      }
      let aboveLine = false
      for (const meta of runtime.meta.values()) {
        const body = runtime.fruitBodies.get(meta.uid)
        if (!body) {
          continue
        }
        if (now - meta.bornAt < 900) {
          continue
        }
        const resting =
          body.isSleeping || Math.hypot(body.velocity.x, body.velocity.y) < 0.65
        if (
          resting &&
          body.position.y - getWatermelonTopExtent(meta.tier) < WATERMELON_DANGER_LINE
        ) {
          aboveLine = true
          break
        }
      }

      if (aboveLine) {
        if (runtime.dangerSince === null) {
          runtime.dangerSince = now
        }
        if (!runtime.danger) {
          runtime.danger = true
          setDanger(true)
        }
        if (now - runtime.dangerSince >= DANGER_HOLD_MS) {
          runtime.danger = false
          setDanger(false)
          commitGame((current) => ({
            ...current,
            gameOver: true,
            canDrop: false,
          }))
          persistSnapshot()
        }
      } else {
        runtime.dangerSince = null
        if (runtime.danger) {
          runtime.danger = false
          setDanger(false)
        }
      }
    }

    const frame = (now: number) => {
      runtime.raf = requestAnimationFrame(frame)
      if (gameRef.current.gameOver) {
        runtime.lastTime = now
        runtime.accumulator = 0
        return
      }

      const elapsed = Math.min(MAX_FRAME_MS, Math.max(0, now - runtime.lastTime))
      runtime.lastTime = now
      runtime.accumulator += elapsed
      let steps = 0
      while (runtime.accumulator >= STEP_MS && steps < 3) {
        Matter.Engine.update(engine, STEP_MS)
        runtime.accumulator -= STEP_MS
        steps += 1
      }
      if (steps === 3) {
        runtime.accumulator = 0
      }

      processMerges(now)
      checkDanger(now)
      syncFruitElements(runtime, fruitElementsRef.current)
    }
    runtime.raf = requestAnimationFrame(frame)

    const interval = window.setInterval(persistSnapshot, 1000)
    window.addEventListener('pagehide', persistSnapshot)

    return () => {
      window.clearInterval(interval)
      window.removeEventListener('pagehide', persistSnapshot)
      if (runtime.raf !== null) {
        window.cancelAnimationFrame(runtime.raf)
      }
      persistSnapshot()
      Matter.Events.off(engine, 'collisionStart', handleCollision)
      Matter.Events.off(engine, 'collisionActive', handleCollision)
      runtimeRef.current = null
      Matter.Engine.clear(engine)
    }
  }, [commitGame, persistSnapshot])

  useLayoutEffect(() => {
    const world = worldRef.current
    if (!world) {
      return
    }
    const elements = new Map<number, HTMLElement>()
    for (const element of world.querySelectorAll<HTMLElement>('[data-fruit-uid]')) {
      elements.set(Number(element.dataset.fruitUid), element)
    }
    fruitElementsRef.current = elements
    if (runtimeRef.current) {
      syncFruitElements(runtimeRef.current, elements)
    }
  }, [game.pieces])

  useEffect(() => {
    if (game.canDrop || game.gameOver) {
      return
    }
    const timer = window.setTimeout(() => {
      commitGame((current) =>
        current.gameOver || current.canDrop ? current : { ...current, canDrop: true },
      )
    }, COOLDOWN_MS)
    return () => window.clearTimeout(timer)
  }, [commitGame, game.canDrop, game.gameOver])

  const dropAt = useCallback(
    (rawX: number): boolean => {
      const runtime = runtimeRef.current
      const current = gameRef.current
      if (!runtime || current.gameOver || !current.canDrop) {
        return false
      }

      const tier = current.currentTier
      const x = clampWatermelonAimX(rawX, tier)
      const uid = nextUidRef.current
      nextUidRef.current += 1
      addFruitBody(runtime, uid, tier, x, WATERMELON_DROP_Y)

      commitGame((state) => ({
        ...state,
        canDrop: false,
        currentTier: state.nextTier,
        nextTier: randomWatermelonSpawnTier(),
        pieces: [...state.pieces, { uid, tier }],
      }))
      persistSnapshot()
      return true
    },
    [commitGame, persistSnapshot],
  )

  const newGame = useCallback(() => {
    const runtime = runtimeRef.current
    if (runtime) {
      removeAllFruits(runtime)
    }
    setDanger(false)
    commitGame((current) => ({
      ...current,
      score: 0,
      currentTier: randomWatermelonSpawnTier(),
      nextTier: randomWatermelonSpawnTier(),
      gameOver: false,
      canDrop: true,
      achieved: false,
      pieces: [],
    }))
    persistSnapshot()
  }, [commitGame, persistSnapshot])

  return {
    ...game,
    danger,
    worldRef,
    dropAt,
    newGame,
  }
}
