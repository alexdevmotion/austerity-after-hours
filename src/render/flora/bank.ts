import * as T from 'three'

/** Instances of one model, filled again as the player moves. */
export class Bank {
  readonly mesh: T.Mesh<T.InstancedBufferGeometry>
  count = 0
  private spot = new Float32Array(0)
  private form = new Float32Array(0)
  private model: T.BufferGeometry
  constructor(model: T.BufferGeometry, material: T.Material, name: string) {
    this.model = model
    const g = new T.InstancedBufferGeometry()
    g.instanceCount = 0
    this.mesh = new T.Mesh(g, material)
    this.mesh.name = name
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = true
    this.mesh.visible = false
    this.mesh.matrixAutoUpdate = false
    this.reserve(16)
  }
  private reserve(n: number) {
    const spot = new Float32Array(n * 4),
      form = new Float32Array(n * 4)
    spot.set(this.spot)
    form.set(this.form)
    this.spot = spot
    this.form = form
    // A vertex array cannot grow in place, so a fuller bank is a new geometry.
    const g = new T.InstancedBufferGeometry()
    g.index = this.model.index
    Object.assign(g.attributes, this.model.attributes)
    g.setAttribute('spot', new T.InstancedBufferAttribute(spot, 4).setUsage(T.DynamicDrawUsage))
    g.setAttribute('form', new T.InstancedBufferAttribute(form, 4).setUsage(T.DynamicDrawUsage))
    g.instanceCount = this.count
    this.mesh.geometry.dispose()
    this.mesh.geometry = g
  }
  /** `until` overrides the second value of the form. */
  push(data: Float32Array, at: number, until?: number) {
    if (this.count * 4 >= this.spot.length) this.reserve((this.spot.length / 4) * 2)
    const o = this.count++ * 4
    for (let i = 0; i < 4; i++) {
      this.spot[o + i] = data[at + i]
      this.form[o + i] = data[at + 4 + i]
    }
    if (until !== undefined) this.form[o + 1] = until
  }
  show() {
    const g = this.mesh.geometry
    g.instanceCount = this.count
    this.mesh.visible = this.count > 0
    if (!this.count) return
    for (const name of ['spot', 'form']) {
      const a = g.getAttribute(name) as T.InstancedBufferAttribute
      a.clearUpdateRanges()
      a.addUpdateRange(0, this.count * 4)
      a.needsUpdate = true
    }
  }
}
