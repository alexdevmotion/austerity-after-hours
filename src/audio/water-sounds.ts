import { equipmentRate as rate, recording } from './equipment.ts'

const durations = {
  lap: 0.64,
  sweep: 0.73,
  hand: 0.47,
  air: 0.33,
  blade: 0.79,
  lift: 0.66,
  timber: 0.74,
  plate: 2.45,
  pushboat: 1.23,
  landboat: 0.86,
  buoy: 1.92,
  lifeguard: 1.09,
}
export type WaterTake = keyof typeof durations
const turn = 2 * Math.PI

/** One pass at 24 kHz. The water is many short-lived cavities of
 * different sizes, riding on the lower sound of displaced water. */
export function waterTake(kind: WaterTake) {
  const { out, ring, rasp, noise, finish } = recording(durations[kind], 19681015 + kind.charCodeAt(1))
  const random = () => (noise() + 1) * 0.5
  function drops(at: number, span: number, count: number, pitch: number, volume: number) {
    for (let n = 0; n < count; n++) {
      const t = random()
      const start = Math.round((at + span * t * t) * rate)
      const hz = Math.min(6400, pitch * 2 ** (random() * 3.4))
      const size = pitch / hz
      const decay = 0.002 + 0.012 * size
      const level = volume * (0.32 + size) * (1 - 0.54 * t) * (0.3 + random())
      const angle = (hz * turn) / rate
      const rise = angle * (0.05 + random() * 0.23)
      const end = Math.min(out.length - start, rate * decay * 5)
      const damp = Math.exp(-1 / (decay * rate))
      let gain = level
      for (let j = 0; j < end; j++) {
        out[start + j] += Math.sin(j * (angle + (rise * j) / end)) * gain * Math.min(1, j / 9)
        gain *= damp
      }
    }
  }

  function splash(at: number, power: number, scale: number) {
    rasp(at, 0.32 * scale, 0.19, 320, 123, 1.13 * power)
    rasp(at + 0.021, 0.42 * scale, 0.29, 714, 1640, 0.32 * power)
    rasp(at + 0.029, 0.184 * scale, 0.16, 3520, 1540, 0.19 * power)
    drops(at + 0.043, 0.308 * scale, 68, 308 / scale, 0.185 * power)
    drops(at + 0.088, 0.348 * scale, 103, 903 / scale, 0.104 * power)
  }

  // A spruce plank struck near the rowlock, followed by the hollow
  // response of the hull. The grip slips in small irregular increments.
  function wood(at: number, level: number, pitch = 1) {
    ring(at, 119 * pitch, 0.59 * level, 0.062)
    ring(at, 264 * pitch, 0.56 * level, 0.031)
    ring(at, 563 * pitch, 0.46 * level, 0.019)
    ring(at, 986 * pitch, 0.22 * level, 0.013)
    rasp(at, 0.04, 0.05, 2380, 517, level * 0.43)
  }
  function creak(at: number, length: number, level: number, pitch: number) {
    let t = 0
    while (t < length) {
      const u = Math.sin((Math.PI * t) / length)
      const pressure = u * level * (0.57 + random())
      const tune = pitch * (1 + 0.1 * u + 0.025 * noise())
      ring(at + t, 303 * tune, pressure, 0.014)
      ring(at + t, 649 * tune, pressure * 0.68, 0.009)
      ring(at + t, 1588 * tune, pressure * 0.32, 0.006)
      t += (0.021 - 0.014 * u) * (1 + 0.21 * noise())
    }
  }

  switch (kind) {
    case 'lap':
      rasp(0, 0.614, 0.37, 177, 402, 0.63)
      rasp(0.113, 0.366, 0.29, 552, 1520, 0.27)
      drops(0.168, 0.39, 43, 329, 0.23)
      drops(0.35, 0.25, 28, 762, 0.094)
      break
    case 'sweep':
      splash(0.012, 0.67, 1.31)
      rasp(0.158, 0.538, 0.33, 161, 467, 0.86)
      drops(0.258, 0.384, 57, 245, 0.17)
      break
    case 'hand':
      rasp(0, 0.083, 0.08, 775, 225, 0.53)
      splash(0, 1.07, 0.83)
      drops(0.19, 0.23, 48, 725, 0.149)
      break
    case 'air':
      // Unvoiced intake through the mouth, with a damp catch at the lip.
      rasp(0, 0.31, 0.31, 786, 1128, 0.53)
      rasp(0.027, 0.27, 0.27, 1690, 1285, 0.32)
      rasp(0, 0.188, 0.49, 3050, 2600, 0.12)
      drops(0.002, 0.044, 8, 1370, 0.055)
      break
    case 'blade':
      wood(0.004, 0.38, 1.22)
      splash(0.019, 0.89, 1.32)
      rasp(0.14, 0.62, 0.36, 140, 436, 0.83)
      creak(0.135, 0.201, 0.069, 1.12)
      break
    case 'lift':
      wood(0, 0.21, 1.57)
      rasp(0.008, 0.256, 0.19, 621, 2840, 0.32)
      drops(0.028, 0.377, 92, 516, 0.227)
      for (const t of [0.26, 0.318, 0.442, 0.56]) drops(t + noise() * 0.035, 0.031, 5, 870, 0.159)
      break
    case 'timber':
      wood(0, 0.14)
      creak(0.074, 0.294, 0.125, 0.79)
      creak(0.415, 0.146, 0.063, 0.85)
      wood(0.55, 0.16, 0.84)
      break
    case 'pushboat':
      wood(0, 0.61, 0.83)
      wood(0.094, 0.33, 1.1)
      rasp(0.06, 0.674, 0.46, 415, 142, 1.1)
      rasp(0.11, 0.5, 0.57, 1080, 655, 0.35)
      creak(0.174, 0.31, 0.151, 0.83)
      wood(0.455, 0.36)
      splash(0.53, 1.18, 1.52)
      break
    case 'landboat':
      // The rubbing strake meets the jetty and the painter goes taut.
      wood(0.014, 0.67, 0.78)
      wood(0.062, 0.4, 1.17)
      splash(0.074, 0.67, 1.03)
      creak(0.148, 0.254, 0.139, 1.35)
      rasp(0.274, 0.23, 0.62, 1893, 715, 0.26)
      wood(0.443, 0.29)
      ring(0.456, 1128, 0.12, 0.042)
      drops(0.47, 0.304, 21, 784, 0.105)
      break
    case 'buoy':
      // A low rubbery collision, then a small brass cup rocks twice.
      ring(0.001, 128, 0.47, 0.067)
      rasp(0.002, 0.153, 0.089, 633, 208, 0.63)
      splash(0.02, 0.72, 1.19)
      for (const [t, g] of [
        [0.106, 1],
        [0.398, 0.568],
        [0.798, 0.121],
      ]) {
        rasp(t, 0.024, 0.06, 4160, 1125, g * 0.38)
        ring(t, 587, g * 0.162, 0.38)
        ring(t, 594, g * 0.115, 0.26)
        ring(t, 1382, g * 0.234, 0.31)
        ring(t, 2476, g * 0.147, 0.145)
        ring(t, 4153, g * 0.067, 0.063)
      }
      break
    case 'lifeguard':
      // One short and one long blast from the raft, with a fluttering
      // pea and a drop in pressure as the second breath runs out.
      for (const [at, length, pitch] of [
        [0, 0.209, 2073],
        [0.316, 0.637, 2115],
      ]) {
        rasp(at, length + 0.08, 0.14, 2720, 3680, 0.21)
        let phase = 0
        for (let i = 0; i < length * rate; i++) {
          const t = i / rate
          const air = Math.min(1, t * 29, (length - t) * 11)
          const flutter = Math.sin(164 * t + 1.8 * Math.sin(37 * t))
          const hz = pitch + 129 * air + 52 * flutter + 103 * noise() - t * 57
          phase += (turn * hz) / rate
          out[Math.round(at * rate) + i] +=
            air *
            (0.48 + 0.19 * flutter) *
            (Math.sin(phase) + 0.28 * Math.sin(phase * 1.049) + 0.12 * Math.sin(phase * 2))
        }
      }
      break
    case 'plate':
      // A swell flexes the hull. Paired, slightly beating modes of a
      // large steel sheet hang in the air long after the pressure falls.
      rasp(0, 1.68, 0.4, 97, 185, 0.94)
      rasp(0.28, 1.87, 0.28, 237, 96, 0.495)
      for (const [hz, level] of [
        [71, 0.07],
        [122, 0.084],
        [125, 0.046],
        [199, 0.05],
        [319, 0.027],
        [536, 0.016],
      ]) {
        for (let i = 0; i < 5; i++)
          ring(0.17 + i * 0.12 + 0.037 * noise(), hz, level * (1 + 0.31 * noise()), 0.415)
      }
      creak(0.61, 0.428, 0.06, 0.55)
      for (const t of [0.87, 1.08, 1.18]) {
        ring(t, 807, 0.043, 0.17)
        ring(t, 1358, 0.022, 0.111)
      }
  }
  return finish(1.47)
}
