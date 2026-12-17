/** A single rig cycle is two steps. The position of its first heel
 * contact is already subtracted by the owner of the animation. */
export class Footfalls {
  private last?: number
  private elapsed = 0.62
  private side = 1

  sample(moving: boolean, cycle: number | undefined, advance: number) {
    if (!moving) {
      this.last = undefined
      this.elapsed = 0.62
      return 0
    }
    // Ambient audio previews have no animated character.
    if (cycle === undefined) {
      this.last = undefined
      this.elapsed += advance
      if (this.elapsed < 1) return 0
      this.elapsed %= 1
      return (this.side *= -1)
    }
    const phase = cycle - Math.floor(cycle)
    const previous = this.last
    this.last = phase
    if (previous === undefined || Math.floor(phase * 2) === Math.floor(previous * 2)) return 0
    // A clip change can pull the contact point slightly backwards.
    if ((phase - previous + 1) % 1 > 0.5) return 0
    return phase < 0.5 ? 1 : -1
  }
}
