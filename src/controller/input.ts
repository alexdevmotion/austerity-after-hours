/** Preserve the actual deflection for physics. A small nonzero deflection
 * still counts as a held movement key for queues, barriers and grid starts.
 * Keyboard runs and automated replays can continue to pass ordinary sets. */
export class PlayerKeys extends Set<string> {
  x = 0
  z = 0
  sprint = false
  brake = false
  glance = false
  repair = false

  override get size() {
    return super.size + Number(!!(this.x || this.z || this.brake || this.sprint || this.glance || this.repair))
  }
  override has(code: string) {
    return (
      super.has(code) ||
      (code === 'KeyW' && this.z > 0) ||
      (code === 'KeyS' && this.z < 0) ||
      (code === 'KeyD' && this.x > 0) ||
      (code === 'KeyA' && this.x < 0) ||
      (code === 'KeyB' && this.glance) ||
      (code === 'ShiftLeft' && this.sprint) ||
      (code === 'KeyT' && this.repair) ||
      (code === 'Space' && this.brake)
    )
  }
  override clear() {
    super.clear()
    this.neutral()
  }
  neutral() {
    this.x = this.z = 0
    this.sprint = this.glance = this.brake = this.repair = false
  }
  vector(driving: boolean) {
    // Movement keys pressed on the physical keyboard take priority. They
    // are not added to the stick, so a diagonal cannot gain extra speed.
    const x =
      Number(super.has('KeyD') || (driving && super.has('ArrowRight'))) -
      Number(super.has('KeyA') || (driving && super.has('ArrowLeft')))
    const z =
      Number(super.has('KeyW') || (driving && super.has('ArrowUp'))) -
      Number(super.has('KeyS') || (driving && super.has('ArrowDown')))
    return x || z ? { x, z } : { x: this.x, z: this.z }
  }
}

export function direction(keys: ReadonlySet<string>, driving = false) {
  if (keys instanceof PlayerKeys) return keys.vector(driving)
  const x =
    Number(keys.has('KeyD') || (driving && keys.has('ArrowRight'))) -
    Number(keys.has('KeyA') || (driving && keys.has('ArrowLeft')))
  const z =
    Number(keys.has('KeyW') || (driving && keys.has('ArrowUp'))) -
    Number(keys.has('KeyS') || (driving && keys.has('ArrowDown')))
  return { x, z }
}
