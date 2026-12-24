/** Metres and kilograms in the compressed game world. The chassis and both
 * occupants share a local frame centred on the footprint, with -Z forward. */
function model(
  name: string,
  w: number,
  d: number,
  height: number,
  mass: number,
  wheelbase: number,
  seatX: number,
  seatY: number,
  seatZ: number,
  doorZ: number,
  doorWidth: number,
  top: number,
  torque: number,
  brake: number,
  grip: number,
  tune?: { drag: number; boost: number; response: number }
) {
  return {
    name,
    w,
    d,
    height,
    mass,
    wheelbase,
    seatX,
    seatY,
    seatZ,
    doorZ,
    doorWidth,
    top,
    torque,
    brake,
    grip,
    tune,
    heavy: mass > 3500,
    /** Driven front axle and low range. Climbs loose ground others slide off. */
    offroad: name.startsWith('ARO'),
  }
}

// The classics follow the six competition cars. The garage can reorder
// their display slots independently of a saved checkpoint.
export const Dacia1100 = 22,
  Estafette = 23,
  Aro10 = 24,
  Maluch = 25,
  Tourist = 26,
  Moskvich = 27,
  Skoda = 28,
  Dacia1310 = 29,
  DaciaRally = 30

// Stable registration numbers are shared by traffic, the saved game, the
// detailed driving mesh, the audio mix and the vehicle inspection screen.
export const vehicles = [
  model('Dacia 1300', 1.76, 4.42, 1.71, 995, 2.52, 0.37, -0.02, -0.1, 0.29, 0.95, 36, 11.2, 20.5, 9.1),
  model('Dacia Break', 1.71, 4.42, 1.56, 1060, 2.52, 0.37, -0.02, -0.13, 0.26, 0.95, 35, 10.6, 19.5, 8.8),
  model('Oltcit Club', 1.61, 3.76, 1.43, 860, 2.37, 0.35, -0.035, -0.03, 0.47, 1.1, 34, 11.5, 21.2, 9.5),
  model('Dacia Nova', 1.68, 4.09, 1.42, 980, 2.47, 0.37, -0.035, -0.1, 0.29, 0.95, 39, 12.4, 21.8, 9.7),
  model('Daewoo Cielo', 1.71, 4.48, 1.56, 1085, 2.52, 0.37, -0.035, -0.12, 0.27, 0.95, 40, 13.1, 22.0, 9.8),
  model('Dacia Liberta', 1.71, 4.13, 1.45, 970, 2.52, 0.37, -0.02, -0.06, 0.33, 0.95, 36, 11.3, 20.4, 9.2),
  model('Dacia Papuc', 1.73, 4.73, 1.58, 1220, 2.8, 0.37, 0.045, -0.38, 0.01, 0.95, 33, 10.1, 18.3, 7.6),
  model('Daewoo Tico', 1.49, 3.39, 1.43, 680, 2.33, 0.32, -0.035, -0.15, 0.2, 0.87, 30, 11.1, 21.4, 9.8),
  model('Dacia 1300', 1.71, 4.34, 1.45, 955, 2.52, 0.37, -0.02, -0.1, 0.29, 0.95, 36, 11.2, 20.5, 9.1),
  model('DAC 26.280', 2.5, 7.46, 3.29, 14600, 4.08, 0.66, 1.16, -2.57, -2.65, 1.14, 23.6, 5.55, 11.85, 5.7),
  model('ROMAN 8.135 F', 2.45, 7.76, 3.17, 7650, 4.5, 0.625, 0.98, -2.81, -2.87, 1.09, 26.4, 6.45, 13.2, 6.2),
  model('Dacia 500 Lăstun', 1.45, 3.04, 1.39, 550, 1.92, 0.309, -0.052, 0.02, 0.405, 1.02, 26.6, 8.6, 18.9, 8.7),
  model('Trabant 601', 1.55, 3.6, 1.45, 675, 2.045, 0.335, -0.022, 0.03, 0.43, 1.055, 29.2, 9.5, 19.3, 8.8),
  model('Dacia Logan', 1.77, 4.29, 1.54, 1075, 2.63, 0.379, 0.024, -0.128, 0.29, 0.981, 40.8, 12.5, 21.7, 9.62),
  model('GAZ-24 Volga', 1.855, 4.86, 1.53, 1530, 2.82, 0.398, 0.018, -0.115, 0.31, 1.015, 37.8, 10.1, 18.6, 7.7),
  model('ARO 244', 1.81, 4.27, 1.98, 1785, 2.35, 0.404, 0.276, -0.065, 0.325, 0.95, 31.6, 8.95, 17.5, 8.9),
  model(
    'Dacia 1410 Sport',
    1.695,
    4.16,
    1.367,
    930,
    2.52,
    0.366,
    -0.083,
    -0.085,
    0.385,
    1.172,
    47,
    15.65,
    24.7,
    11.6,
    { drag: 0.0058, boost: 0, response: 9.5 }
  ),
  model(
    'Lada 2105 VFTS',
    1.765,
    4.155,
    1.427,
    975,
    2.424,
    0.356,
    -0.04,
    -0.082,
    0.318,
    0.955,
    51.1,
    17.4,
    25.8,
    9.84,
    { drag: 0.0057, boost: 0, response: 11.8 }
  ),
  model(
    'Renault 5 Turbo',
    1.808,
    3.674,
    1.379,
    990,
    2.43,
    0.343,
    -0.064,
    -0.061,
    0.37,
    1.157,
    56.9,
    20.25,
    26.9,
    11.1,
    { drag: 0.005, boost: 0.239, response: 12.6 }
  ),
  model(
    'Mercedes-Benz 500 E',
    1.798,
    4.75,
    1.426,
    1730,
    2.8,
    0.399,
    -0.042,
    -0.075,
    0.301,
    1.021,
    67.2,
    19.55,
    25.4,
    10.74,
    { drag: 0.00358, boost: 0, response: 7.4 }
  ),
  model(
    'BMW M3 E30',
    1.743,
    4.345,
    1.356,
    1230,
    2.562,
    0.379,
    -0.097,
    -0.083,
    0.396,
    1.209,
    64.2,
    21.3,
    28.1,
    12.26,
    { drag: 0.00419, boost: 0, response: 10.8 }
  ),
  model(
    'Porsche 911 Turbo (930)',
    1.8,
    4.291,
    1.32,
    1320,
    2.274,
    0.361,
    -0.124,
    -0.144,
    0.315,
    1.181,
    70,
    24.7,
    29.5,
    10.34,
    { drag: 0.00412, boost: 0.314, response: 9.7 }
  ),
  model('Dacia 1100', 1.49, 3.99, 1.41, 755, 2.27, 0.327, -0.035, -0.012, 0.311, 0.887, 34.7, 9.93, 18.75, 8.53),
  model(
    'Dacia D6 Estafette',
    1.78,
    4.09,
    1.945,
    1235,
    2.27,
    0.409,
    0.409,
    -0.865,
    -0.538,
    1.012,
    27.1,
    7.54,
    15.95,
    7.31
  ),
  model('ARO 10.4', 1.6, 3.594, 1.725, 1120, 2.1, 0.357, 0.153, 0.071, 0.415, 0.992, 30.6, 9.06, 17.76, 9.37),
  model(
    'Polski Fiat 126p',
    1.377,
    3.054,
    1.335,
    615,
    1.84,
    0.304,
    -0.094,
    0.042,
    0.398,
    0.937,
    29.2,
    8.72,
    18.37,
    8.28
  ),
  model(
    'Wartburg 353 Tourist',
    1.64,
    4.38,
    1.781,
    1065,
    2.45,
    0.359,
    -0.009,
    -0.101,
    0.263,
    0.937,
    34.9,
    9.63,
    17.94,
    8.23
  ),
  model(
    'Moskvich 412',
    1.55,
    4.09,
    1.44,
    1045,
    2.4,
    0.341,
    -0.012,
    -0.068,
    0.281,
    0.898,
    38.6,
    11.39,
    19.82,
    8.04
  ),
  model('Škoda 120 L', 1.61, 4.2, 1.4, 895, 2.4, 0.348, -0.048, -0.029, 0.307, 0.913, 38.9, 11.51, 20.25, 8.86),
  model('Dacia 1310 TX', 1.71, 4.38, 1.89, 1015, 2.52, 0.37, -0.02, -0.1, 0.29, 0.95, 37.5, 11.04, 20.2, 8.94),
  model(
    'Dacia 1310 A.C.R.',
    1.73,
    4.52,
    1.45,
    942,
    2.52,
    0.37,
    -0.037,
    -0.1,
    0.29,
    0.95,
    43.8,
    14.43,
    24.9,
    11.14,
    { drag: 0.0058, boost: 0, response: 10.36 }
  ),
] as const
export const fleetCount = vehicles.length - 1
// The Ministry van is a service vehicle. It can be taken from a patrol,
// but never replaces a civilian traffic or garage registration.
export const vanStyle = vehicles.length
export const ministryVan = model(
  'Ministry van',
  2.12,
  5.04,
  2.43,
  2100,
  3.184,
  0.48,
  0.645,
  -1.14,
  -0.75,
  1.415,
  32,
  9.35,
  18.2,
  8.1
)
// Garage and Protocol display the two 1300s together. Never persist these
// display numbers in place of the registration IDs used by the simulation.
export const garageOrder: readonly number[] = [
  0,
  8,
  1,
  5,
  3,
  6,
  2,
  7,
  4,
  9,
  10,
  11,
  12,
  13,
  14,
  15,
  16,
  17,
  18,
  19,
  20,
  21,
  Dacia1100,
  Estafette,
  Aro10,
  Maluch,
  Tourist,
  Moskvich,
  Skoda,
  Dacia1310,
  DaciaRally,
]
export const garageName = (style: number) => (style === 0 ? 'Dacia 1300 · Scara B' : vehicles[style].name)
export const drives = ['Sunset', 'Night', 'Pursuit'] as const
export type DriveMode = (typeof drives)[number]
export const registration = (slot: number) => 1 + (slot % fleetCount)
export const vehicleFor = (a: { style?: number }) =>
  a.style === vanStyle ? ministryVan : (vehicles[a.style ?? 0] ?? vehicles[0])

export function doorSpace(a: { style?: number }, pair = false) {
  const v = vehicleFor(a)
  // Two people need an extra step out from the sill and an escape behind
  // the door. The front edge of the swing stays put in both cases.
  const w = pair ? (v.heavy ? 1.66 : 1.52) : 1.02 + v.doorWidth - 0.95
  // The postal van's left panel must clear the guide rail behind the seat.
  const d = a.style === Estafette ? 2.307 : 1.68 + Math.max(0, v.doorWidth - 0.95)
  const rear = pair ? 0.92 : 0
  const hinge =
    v === ministryVan
      ? -2.055
      : v.heavy
        ? v.seatZ - (a.style === 9 ? 0.65 : 0.605)
        : v.seatZ - (a.style === 7 || a.style === 11 || a.style === Maluch ? 0.676 : 0.756)
  return {
    hinge,
    x: v.w / 2 + w * 0.5 - 0.02,
    z: hinge + d * 0.405 + rear / 2,
    w,
    d: d + rear,
    stand: v.w / 2 + 0.51 + (v.heavy ? 0.18 : 0),
  }
}
