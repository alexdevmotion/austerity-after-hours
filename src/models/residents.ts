/** A wardrobe is a stable choice for an actor. A task may change every frame. */
export type Outfit =
  | 'turist'
  | 'sportiv'
  | 'btt'
  | 'factory'
  | 'clerk'
  | 'farmer'
  | 'shopper'
  | 'postman'
  | 'neighbour'
  | 'office'
  | 'peco'
  | 'tata'
export type Task = 'queue' | 'serve' | 'work' | 'chat' | 'cheer' | 'greet'

const cast = {
  btt: ['ana'],
  turist: ['ana', 'worker', 'ema', 'doru', 'vera', 'anton', 'ema', 'worker'],
  sportiv: ['vera', 'doru', 'ana', 'worker'],
  tata: ['anton'],
  peco: ['worker'],
  factory: ['worker', 'doru', 'ana', 'worker', 'ema'],
  clerk: ['ana', 'ema'],
  office: ['ema', 'ana', 'ana'],
  farmer: ['anton'],
  shopper: ['ana', 'anton', 'ema', 'doru', 'ana', 'worker', 'ema', 'anton'],
  postman: ['anton', 'ana'],
  neighbour: ['anton', 'ana', 'ema', 'commuter', 'doru', 'vera'],
} as const

/** Coordinated jacket and accent colours. Consecutive neighbours use
 * different silhouettes and get a new palette on the next pass. */
const colours = {
  btt: [[0x95c6e4, 0xeeb452]],
  turist: [
    [0xcb3b3d, 0xffdf8f],
    [0x1d7c88, 0xe0442f],
    [0x2373aa, 0xffc545],
    [0xec8441, 0x245067],
  ],
  sportiv: [
    [0x118489, 0xfdc635],
    [0xd7402f, 0xffbc2c],
    [0xc23839, 0xffebc5],
    [0x1d6391, 0xf4ca45],
  ],
  tata: [[0x314745, 0x952f32]],
  peco: [
    [0xffce42, 0xeee9d9],
    [0xffc235, 0x1b355e],
  ],
  factory: [
    [0x356294, 0xd89528],
    [0x367789, 0xde762c],
    [0x264768, 0xe9a537],
  ],
  office: [
    [0x2d3f61, 0xaf3c35],
    [0x3e5a56, 0x842b39],
  ],
  clerk: [
    [0x90adab, 0x226960],
    [0x567990, 0x31588c],
    [0xb89190, 0xa54247],
  ],
  farmer: [
    [0x584735, 0x85352c],
    [0x534236, 0x594e3f],
    [0x605752, 0x553941],
  ],
  shopper: [
    [0x493c46, 0xa83044],
    [0x626e69, 0x3d6696],
    [0x89503c, 0x357875],
    [0x3b4e76, 0xc07e39],
  ],
  postman: [
    [0x253651, 0xae6737],
    [0x314762, 0x8e4829],
  ],
  neighbour: [
    [0x515459, 0xbf8640],
    [0x69364b, 0x9d2935],
    [0x226561, 0x4c7f87],
    [0x735336, 0x69416e],
  ],
}

const queueCoats: Partial<Record<number, 'padded' | 'navy' | 'shearling'>> = {
  3: 'navy',
  5: 'padded',
  11: 'shearling',
}

export function resident(outfit: Outfit, seed: number) {
  const people = cast[outfit]
  const palette = colours[outfit]
  const key = people[seed % people.length]
  // Give the man at the fruit stall a different coat and cap from Nae.
  const variant =
    outfit === 'shopper' && seed === 9
      ? 2
      : (seed + Math.floor(seed / people.length) + Math.floor(seed / 4)) % palette.length
  const winter = outfit === 'shopper' ? queueCoats[seed] : undefined
  const style = outfit === 'neighbour' && key === 'ana' ? Math.floor(seed / people.length) % 6 : 0
  const elder = style === 5 ? 'apartment' : style % 3 === 1 ? 'village' : style === 2 ? 'town' : undefined
  const [coat, accent] =
    elder === 'apartment'
      ? [0x2d594f, 0xa8493a]
      : elder === 'village'
        ? [0x69313b, 0x65202a]
        : elder === 'town'
          ? [0x444c57, 0x263957]
          : palette[variant]
  return { outfit, key, coat, accent, variant, elder, winter } as const
}

export type Resident = ReturnType<typeof resident>
