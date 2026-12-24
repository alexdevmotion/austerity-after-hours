// Written by scripts/vehicles/seats.mjs. Run it again after a bake.
/** How the metal under a badge lies: height, two slopes, three curves. */
export type Seat = { near: number[]; street: number }

export const seats: Record<number, Record<string, Seat>> = {
  0: {
    badge_front: { near: [-0.00245], street: -0.00362 },
    badge_rear: { near: [-0.00108, 0, 0.05406, 0, 0, 0], street: -0.00039 },
  },
  2: {
    badge_front: { near: [0.00071, 0.00008, 0.02299, -1.74436, 0.09981, -3.6938], street: -0.00051 },
    badge_rear: { near: [-0.00036, -0.00068, -0.01071, -0.16259, 0.04602, -0.01148], street: -0.00036 },
    script_rear_r: { near: [-0.00041, -0.00293, -0.00252, -0.15697, 0.03115, -0.02408], street: -0.00041 },
  },
  8: {
    badge_front: { near: [-0.00245], street: -0.00362 },
    badge_rear: { near: [-0.00108, 0, 0.05406, 0, 0, 0], street: -0.00039 },
  },
  12: {
    badge_front: { near: [-0.00879, -0.00092, -0.23047, 0.53415, -0.03471, -0.57376], street: -0.00373 },
    badge_rear: { near: [-0.00298, -0.03539, 0.1811, 0.02455, -0.12425, 0.10309], street: -0.00298 },
    script_rear_r: { near: [-0.00249, -0.06372, 0.17687, -0.03254, -0.03322, -0.00716], street: -0.00249 },
  },
  14: {
    badge_front: { near: [-0.00157], street: -0.02883 },
    badge_rear: { near: [0.00187], street: 0.00064 },
    script_rear_r: { near: [0.00196], street: 0.00196 },
    script_side_l: { near: [-0.00198, -0.0207, -0.28943, -0.07302, 0.27162, -0.03618], street: -0.00198 },
    script_side_r: { near: [-0.00306, 0.02424, -0.2922, 0.08098, -0.44983, 0.1189], street: -0.00306 },
  },
  15: {
    badge_front: { near: [-0.00208, 0, 0.10004, 0.04024, 0, 0.01688], street: 0.00111 },
    badge_rear: { near: [-0.00123, -0.00075, -0.00021, -0.00198, -0.00134, 0.00408], street: -0.001 },
    script_side_l: { near: [-0.00142, -0.00366, -0.00108, 0.10367, 0.00032, 0.00469], street: -0.00142 },
    script_side_r: { near: [-0.00142, 0.00378, -0.00097, 0.1035, -0.00447, 0.00596], street: -0.00142 },
  },
  23: {
    badge_front: { near: [-0.00023, 0, -0.00031, -0.00031, 0, -0.00009], street: -0.00022 },
    badge_rear: { near: [-0.0007, 0.0011, -0.01305, 0.0012, 0.00561, 0.00012], street: -0.0007 },
  },
  37: {
    badge_front: { near: [-0.00204], street: -0.02786 },
    badge_rear: { near: [0.00163], street: 0.00067 },
    script_rear_r: { near: [0.00147], street: 0.00147 },
    script_side_l: { near: [-0.00193, -0.01827, -0.28807, -0.07172, 0.27352, -0.03417], street: -0.00193 },
    script_side_r: { near: [-0.00197, 0.0181, -0.28053, -0.03502, -0.27277, 0.04241], street: -0.00197 },
  },
  40: {
    badge_front: { near: [0.0098], street: 0.00388 },
    badge_rear: { near: [-0.01709, 0.00004, 0.07808, -0.00037, 0.0028, 0.00024], street: -0.01709 },
    script_rear_r: { near: [-0.00204, 0, 0, 0, 0, 0], street: -0.00204 },
  },
  45: {
    badge_front: { near: [-0.00102], street: -0.00102 },
    badge_rear: { near: [0.008, 0, 0, 0, 0, 0], street: 0.008 },
    nose1: { near: [-0.00102, 0, 0, 0, 0, 0], street: -0.00102 },
    nose2: { near: [0, 0, 0, 0, 0, 0], street: 0 },
  },
  46: {
    badge_front: { near: [0.00113], street: -0.01306 },
    badge_rear: { near: [0.00035, 0.00002, 0.03371, -0.05471, 0.00125, -0.10096], street: 0.01011 },
    script_rear_r: { near: [0.01002, -0.00725, 0.01009, 0.01915, 0.00071, -0.01352], street: 0.01002 },
    script_side_l: { near: [-0.00155, -0.00709, -0.00221, -0.01256, 0.06276, -0.05679], street: -0.00155 },
    script_side_r: { near: [-0.00154, 0.00714, -0.00264, -0.01886, -0.06048, -0.02303], street: -0.00154 },
  },
}
