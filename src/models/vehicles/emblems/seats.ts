// Written by scripts/vehicles/seats.mjs. Run it again after a bake.
/** How the metal under a badge lies: height, two slopes, three curves. */
export type Seat = { near: number[]; street: number }

export const seats: Record<number, Record<string, Seat>> = {
  0: {
    badge_front: { near: [-0.00244], street: -0.00362 },
    badge_rear: { near: [-0.00108, 0.0001, 0.05385], street: -0.00039 },
  },
  2: {
    badge_front: { near: [-0.00157, -0.0007, 0.01875], street: -0.00051 },
    badge_rear: { near: [-0.00036, -0.00061, -0.01134, -0.16204, 0.03996, -0.03316], street: -0.00036 },
    script_rear_r: { near: [-0.00041, -0.00294, -0.00191, -0.15703, 0.03504, -0.03162], street: -0.00041 },
  },
  8: {
    badge_front: { near: [-0.00244], street: -0.00362 },
    badge_rear: { near: [-0.00108, 0.0001, 0.05385], street: -0.00039 },
  },
  9: {
    badge_front: { near: [-0.00143, 0.00095, 0.00282, -0.05892, -0.00988, -0.18484], street: -0.00143 },
    badge_rear: { near: [-0.00202, 0, 0, 0, 0, 0], street: -0.00202 },
  },
  10: {
    badge_front: { near: [-0.00101, 0, 0, 0, 0, 0], street: -0.00101 },
    badge_rear: { near: [-0.01196], street: -0.01196 },
    nose1: { near: [-0.01503], street: -0.01503 },
  },
  11: {
    badge_front: { near: [-0.00083, 0.00447, 0.01841], street: -0.00061 },
    badge_rear: { near: [-0.00072, 0.00192, -0.0086], street: -0.00327 },
    script_rear_r: { near: [-0.00013, 0.00172, -0.00196, -0.10525, 0.00204, 0.0002], street: -0.00013 },
  },
  12: {
    badge_front: { near: [-0.00881, -0.00056, -0.23061], street: -0.00373 },
    badge_rear: { near: [-0.00298, -0.03539, 0.1811, 0.02455, -0.12425, 0.10309], street: -0.00298 },
    script_rear_r: { near: [-0.00252, -0.0638, 0.17735], street: -0.00252 },
  },
  14: {
    badge_front: { near: [-0.00157], street: -0.02883 },
    badge_rear: { near: [0.00187], street: 0.00064 },
    script_rear_r: { near: [0.00196], street: 0.00196 },
    script_side_l: { near: [-0.00199, -0.02071, -0.28907, -0.06996, 0.286, -0.01895], street: -0.00199 },
    script_side_r: { near: [-0.00306, 0.02391, -0.29318, 0.08831, -0.41161, 0.13006], street: -0.00306 },
  },
  15: {
    badge_front: { near: [-0.00204, 0, 0.10045], street: 0.00111 },
    badge_rear: { near: [-0.00182, -0.00341, -0.00026], street: -0.0022 },
    script_side_l: { near: [-0.00135, -0.00358, -0.0005], street: -0.00135 },
    script_side_r: { near: [-0.00135, 0.00383, -0.00042], street: -0.00135 },
  },
  23: {
    badge_front: { near: [-0.00023, 0, -0.00031], street: -0.00022 },
    badge_rear: { near: [-0.00031, 0.00057, -0.01105, -0.02639, 0.01966, -0.00401], street: -0.00031 },
  },
  24: {
    badge_front: { near: [-0.00532], street: -0.01318 },
    badge_rear: { near: [-0.001, -0.00114, 0.0003], street: -0.00102 },
    script_side_l: { near: [-0.00086, 0.00292, -0.00952], street: -0.00086 },
    script_side_r: { near: [-0.00085, -0.00189, -0.00956], street: -0.00085 },
  },
  29: {
    badge_front: { near: [-0.00089, 0, 0], street: -0.001 },
    badge_rear: { near: [-0.00528, 0.02145, 0.18833], street: -0.00093 },
    script_rear_r: { near: [-0.00688, -0.03313, 0.19068], street: -0.0091 },
  },
  30: {
    badge_front: { near: [-0.00089, 0, 0], street: -0.001 },
    badge_rear: { near: [-0.00528, 0.02145, 0.18833], street: -0.00093 },
  },
  33: {
    badge_front: { near: [-0.00052, 0.00001, -0.19976], street: 0.00332 },
    badge_rear: { near: [-0.00645], street: -0.00722 },
  },
  37: {
    badge_front: { near: [-0.00204], street: -0.02786 },
    badge_rear: { near: [0.00163], street: 0.00067 },
    script_rear_r: { near: [0.00147], street: 0.00147 },
    script_side_l: { near: [-0.00193, -0.01828, -0.28777, -0.06868, 0.28796, -0.01526], street: -0.00193 },
    script_side_r: { near: [-0.00196, 0.01809, -0.28145, -0.03627, -0.28497, 0.04203], street: -0.00196 },
  },
  40: {
    badge_front: { near: [0.00981], street: 0.00043 },
    badge_rear: { near: [-0.01708, 0.00004, 0.07834, -0.0003, 0.0014, -0.00042], street: -0.01708 },
    script_rear_r: { near: [-0.00202, 0, 0, 0, 0, 0], street: -0.00202 },
  },
  45: {
    badge_front: { near: [-0.00102], street: -0.00102 },
    badge_rear: { near: [0.00797, 0, 0, 0, 0, 0], street: 0.00797 },
    nose1: { near: [-0.00102, 0, 0, 0, 0, 0], street: -0.00102 },
    nose2: { near: [-0.00001, 0, 0, 0, 0, 0], street: -0.00001 },
  },
  46: {
    badge_front: { near: [0.00113], street: -0.01306 },
    badge_rear: { near: [0.00025, 0.00001, 0.03301], street: 0.01011 },
    script_rear_r: { near: [0.01044, -0.00776, 0.00914, -0.00009, 0.00008, -0.00013], street: 0.01044 },
    script_side_l: { near: [-0.00156, -0.00694, -0.00194], street: -0.00156 },
    script_side_r: { near: [-0.00156, 0.00691, -0.00296], street: -0.00156 },
  },
}
