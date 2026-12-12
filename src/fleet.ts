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
  grip: number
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
    heavy: mass > 3500,
  }
}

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
] as const
export const fleetCount = vehicles.length - 1
export const drives = ['Sunset', 'Night', 'Pursuit'] as const
export type DriveMode = (typeof drives)[number]
export const registration = (slot: number) => 1 + (slot % fleetCount)
export const vehicleFor = (a: { style?: number }) => vehicles[a.style ?? 0] ?? vehicles[0]

export function doorSpace(a: { style?: number }) {
  const v = vehicleFor(a)
  const w = 1.02 + v.doorWidth - 0.95
  const d = 1.68 + Math.max(0, v.doorWidth - 0.95)
  const hinge = v.heavy
    ? v.seatZ - (a.style === 9 ? 0.65 : 0.605)
    : v.seatZ - (a.style === 7 || a.style === 11 ? 0.676 : 0.756)
  return {
    x: v.w / 2 + w * 0.5 - 0.02,
    z: hinge + d * 0.405,
    w,
    d,
    stand: v.w / 2 + 0.51 + (v.heavy ? 0.18 : 0),
  }
}
