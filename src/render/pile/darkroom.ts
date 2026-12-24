import * as T from 'three'

/** A bathroom at one in the morning: an enamel tray, a red bulb, and a sheet
 * of paper that remembers who was at the table. */
export class Darkroom {
  readonly scene = new T.Scene()
  private readonly uniforms = {
    frame: { value: null as T.Texture | null },
    time: { value: 0 },
    shape: { value: 1.5 },
  }
  private print?: T.CanvasTexture
  constructor() {
    const { uniforms } = this
    this.scene.background = new T.Color(0x000000)
    const sheet = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms,
        depthTest: false,
        depthWrite: false,
        vertexShader: 'varying vec2 p; void main() { p = uv * 2. - 1.; gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: /* glsl */ `
          uniform sampler2D frame; uniform float time, shape; varying vec2 p;
          float h(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
          float n(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
          float box(vec2 q, vec2 b, float r) { vec2 d = abs(q) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
          void main() {
            vec2 q = vec2(p.x * shape, p.y); q *= 1.04 - .02 * smoothstep(0., 3., time);
            float c = cos(-.045), s = sin(-.045); q = mat2(c, -s, s, c) * q; q += vec2(.02, -.01);
            /* The tray rocks, and the developer with it. */
            float rock = sin(time * 2.6);
            vec2 wave = vec2(n(q * 3.1 + time * .9) - .5, n(q * 2.7 - time * .8 + 7.) - .5) + .3 * vec2(n(q * 9. + time * 1.7) - .5, n(q * 8. - time * 1.5) - .5);
            float tray = box(q, vec2(1.42, .94), .12), liquid = box(q, vec2(1.31, .83), .07);
            vec2 at = q + wave * .022 + vec2(.012 * rock, 0.);
            float paper = box(at, vec2(1.12, .75), .012);
            vec2 uv = vec2(at.x / 2.1 + .5, at.y / 1.36 + .5);
            vec3 ink = texture2D(frame, clamp(uv, 0., 1.)).rgb; float tone = pow(dot(ink, vec3(.3, .55, .15)), .8);
            float inside = step(abs(at.x), 1.05) * step(abs(at.y), .68);
            /* Shadows come up first, faces last, and never quite evenly. */
            float k = time * .62 - .12 + .16 * (n(q * 2.2) - .5);
            float grown = mix(1., tone, smoothstep(tone * .75, tone * .75 + .4, k));
            float shown = mix(.93, grown, inside);
            float wood = .035 + .03 * n(vec2(q.x * 2., q.y * 40.));
            float enamel = .52 * smoothstep(1.6, .2, length(q - vec2(-.5, .7)));
            float rim = smoothstep(0., .015, -tray) * (1. - smoothstep(0., .015, -liquid));
            float l = mix(wood, enamel * (.6 + .5 * smoothstep(-.06, .0, tray)), smoothstep(.006, -.006, tray));
            l = mix(l, .3 * enamel + .05, smoothstep(.004, -.01, liquid));
            l *= 1. - .4 * smoothstep(.05, 0., paper) * step(0., paper) * step(liquid, 0.);
            l = mix(l, shown * (.36 + .5 * smoothstep(1.8, .1, length(q - vec2(-.35, .4)))), smoothstep(.004, -.004, paper));
            l += rim * .05;
            /* The bulb, twice, in the liquid. */
            vec2 g = q - vec2(-.62, .46) + wave * .3; float glint = exp(-dot(g, g) * 90.) + .35 * exp(-dot(g - vec2(1.3, -.8), g - vec2(1.3, -.8)) * 60.);
            l += glint * .7 * step(liquid, 0.);
            l *= smoothstep(2.1, .4, length(q));
            vec3 red = vec3(1., .075, .028);
            gl_FragColor = vec4(red * l * 1.15 + vec3(.0025, .0005, .0005), 1.);
          }`,
      })
    )
    sheet.frustumCulled = false
    this.scene.add(sheet)
  }
  /** Keep the exposed frame: the canvas it came from is drawn over at once.
   * Returns the print, in the black and white of a bathroom laboratory. */
  expose(canvas: HTMLCanvasElement) {
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = Math.round((1024 * 1.36) / 2.1)
    const wide = canvas.width / canvas.height,
      want = c.width / c.height
    const w = wide > want ? canvas.height * want : canvas.width,
      h = wide > want ? canvas.height : canvas.width / want
    const ink = c.getContext('2d', { willReadFrequently: true })!
    ink.drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h, 0, 0, c.width, c.height)
    const image = ink.getImageData(0, 0, c.width, c.height)
    const { data } = image
    for (let i = 0; i < data.length; i += 4) {
      const l = (0.34 * data[i] + 0.52 * data[i + 1] + 0.14 * data[i + 2]) / 255
      const tone = 14 + 232 * Math.min(1, l * (1.32 - 0.32 * l))
      data[i] = tone
      data[i + 1] = tone * 0.965
      data[i + 2] = tone * 0.88
    }
    ink.putImageData(image, 0, 0)
    this.print?.dispose()
    this.print = new T.CanvasTexture(c)
    this.uniforms.frame.value = this.print
    return c
  }
  get ready() {
    return !!this.print
  }
  update(since: number, aspect: number) {
    this.uniforms.time.value = since
    this.uniforms.shape.value = Math.max(aspect, 1.3) * 0.98
    return this.scene
  }
}
