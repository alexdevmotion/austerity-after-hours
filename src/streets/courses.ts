import { borgoCourse } from '../borgo/course.ts'
import { passCourse } from '../carpati/motoring/course.ts'
import type { Point } from '../world.ts'

const courses = [passCourse, borgoCourse]

/** The mountain highway under a point, including its first metres in town. */
export const courseAt = (p: Point) => courses.find((c) => c.approach(p))

/** A ridge or a hairpin of either highway hides the two from each other. */
export function concealed(a: Point, b: Point) {
  const road = courseAt(a) ?? courseAt(b)
  return !!road && !road.visible(a, b)
}
