import { describe, expect, it } from 'vitest'
import { getWatermelonCollisionShape } from '@/games/watermelon/collision-shapes'
import { WATERMELON_TIERS } from '@/games/watermelon/engine'

function cross(
  origin: readonly [number, number],
  first: readonly [number, number],
  second: readonly [number, number],
) {
  return (
    (first[0] - origin[0]) * (second[1] - origin[1]) -
    (first[1] - origin[1]) * (second[0] - origin[0])
  )
}

function polygonArea(points: readonly (readonly [number, number])[]) {
  let sum = 0
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!
    const next = points[(index + 1) % points.length]!
    sum += current[0] * next[1] - next[0] * current[1]
  }
  return sum / 2
}

function polygonCentre(points: readonly (readonly [number, number])[]) {
  let x = 0
  let y = 0
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!
    const next = points[(index + 1) % points.length]!
    const factor = current[0] * next[1] - next[0] * current[1]
    x += (current[0] + next[0]) * factor
    y += (current[1] + next[1]) * factor
  }
  const area = polygonArea(points)
  return { x: x / (6 * area), y: y / (6 * area) }
}

describe('watermelon collision silhouettes', () => {
  it('provides one detailed convex collider for every fruit tier', () => {
    expect(WATERMELON_TIERS).toHaveLength(11)
    for (let tier = 0; tier < WATERMELON_TIERS.length; tier += 1) {
      const shape = getWatermelonCollisionShape(tier)
      expect(shape.vertices.length).toBeGreaterThanOrEqual(12)
      expect(shape.vertices.length).toBeLessThanOrEqual(24)

      let direction = 0
      for (let index = 0; index < shape.vertices.length; index += 1) {
        const point = shape.vertices[index]!
        const next = shape.vertices[(index + 1) % shape.vertices.length]!
        const following = shape.vertices[(index + 2) % shape.vertices.length]!
        // The convex outline may reach just past the old 50-unit circle at a corner.
        expect(Math.hypot(point[0], point[1])).toBeLessThan(52)
        const turn = cross(point, next, following)
        if (turn !== 0) {
          const sign = Math.sign(turn)
          direction = direction === 0 ? sign : direction
          expect(sign).toBe(direction)
        }
      }

      const area = Math.abs(polygonArea(shape.vertices))
      expect(area).toBeGreaterThan(3500)
      const centre = polygonCentre(shape.vertices)
      expect(Math.abs(centre.x)).toBeLessThan(0.1)
      expect(Math.abs(centre.y)).toBeLessThan(0.1)
    }
  })

  it('aligns the artwork with the collider centroid instead of a circular backing', () => {
    for (let tier = 0; tier < WATERMELON_TIERS.length; tier += 1) {
      const shape = getWatermelonCollisionShape(tier)
      expect(Math.abs(shape.artShiftX)).toBeLessThan(6)
      expect(Math.abs(shape.artShiftY)).toBeLessThan(6)
    }
  })
})
