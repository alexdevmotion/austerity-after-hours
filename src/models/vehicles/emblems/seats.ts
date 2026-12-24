// Written by scripts/vehicles/seats.mjs. Run it again after a bake.
/** How the metal under a badge lies: height, two slopes, three curves. */
export type Seat = { near: number[]; street: number }

export const seats: Record<number, Record<string, Seat>> = {
  0: {
    badge_front: { near: [-0.00227], street: -0.0043 },
    badge_rear: { near: [-0.00107, -0.00023, 0.04993], street: -0.00168 },
  },
  1: {
    badge_front: { near: [-0.0024], street: -0.00366 },
    badge_rear: { near: [-0.00093, 0, -0.1534], street: 0.00044 },
  },
  2: {
    badge_front: { near: [-0.00157, -0.0007, 0.01875], street: -0.00047 },
    badge_rear: { near: [-0.00063, 0.00358, -0.01373, -0.12409, -0.02898, -0.04537], street: -0.00063 },
    script_rear_r: { near: [-0.00029, 0.00041, -0.00333, -0.1332, 0.0184, -0.02427], street: -0.00029 },
  },
  3: {
    badge_front: { near: [-0.00054, -0.00002, -0.00364], street: -0.00046 },
    badge_rear: { near: [-0.00101, 0.00026, -0.02178], street: -0.00292 },
    script_rear_l: { near: [-0.00084, -0.004, -0.02715, -0.16999, -0.11464, -0.08577], street: -0.00084 },
    script_rear_r: { near: [-0.00085, -0.00789, -0.02161], street: -0.00085 },
  },
  4: {
    badge_front: { near: [-0.00178, -0.00003, 0.00164], street: -0.00598 },
    badge_rear: { near: [-0.00045, 0.00856, 0.00279], street: -0.00169 },
    script_rear_r: { near: [-0.00258, 0.00056, 0.00865, -0.16834, 0.01218, -0.00658], street: -0.00258 },
  },
  5: {
    badge_front: { near: [-0.0006, 0.00018, -0.00435], street: -0.00053 },
    badge_rear: { near: [-0.00217, -0.00115, -0.00619], street: -0.00452 },
    script_rear_r: { near: [-0.0013, 0.00168, 0.00029, -0.05605, 0.04442, -0.00072], street: -0.0013 },
  },
  6: {
    badge_front: { near: [-0.00093, 0, 0], street: -0.00108 },
    badge_rear: { near: [-0.00093], street: -0.00093 },
  },
  7: {
    badge_front: { near: [-0.0006], street: -0.00147 },
    badge_rear: { near: [-0.00058, 0.00128, -0.01006, -0.05469, -0.04934, 0.02421], street: -0.00058 },
    script_rear_l: { near: [-0.00216, -0.00347, -0.00953], street: -0.00216 },
  },
  8: {
    badge_front: { near: [-0.00227], street: -0.0043 },
    badge_rear: { near: [-0.00107, -0.00023, 0.04993], street: -0.00168 },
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
    badge_front: { near: [-0.00083, 0.00447, 0.01841], street: -0.0006 },
    badge_rear: { near: [-0.00067, 0.00125, -0.00403], street: -0.00188 },
    script_rear_r: { near: [-0.00012, 0.00178, -0.0023, -0.10794, -0.00865, -0.00592], street: -0.00012 },
  },
  12: {
    badge_front: { near: [-0.00881, -0.00056, -0.23061], street: -0.00345 },
    badge_rear: { near: [-0.00298, -0.03539, 0.1811, 0.02455, -0.12425, 0.10309], street: -0.00298 },
    script_rear_r: { near: [-0.00252, -0.0638, 0.17735], street: -0.00252 },
  },
  13: {
    badge_front: { near: [-0.00057, 0, 0.00076], street: -0.00054 },
    badge_rear: { near: [-0.00106, 0.00051, -0.00279], street: -0.00516 },
    script_rear_l: { near: [-0.00042, 0.00114, 0.01386, -0.25245, 0.01318, -0.09893], street: -0.00042 },
    script_rear_r: { near: [-0.00037, -0.00117, 0.01189, -0.24711, 0.02906, -0.03567], street: -0.00037 },
  },
  14: {
    badge_front: { near: [-0.0017], street: -0.02883 },
    badge_rear: { near: [0.00187], street: 0.00067 },
    script_rear_r: { near: [0.00196], street: 0.00196 },
    script_side_l: { near: [-0.00198, -0.02084, -0.28926, -0.07322, 0.2795, -0.01816], street: -0.00198 },
    script_side_r: { near: [-0.00201, 0.02073, -0.28305, -0.04233, -0.27064, 0.04172], street: -0.00201 },
  },
  15: {
    badge_front: { near: [-0.00204, 0, 0.10045], street: 0.00087 },
    badge_rear: { near: [-0.00174, -0.00337, 0.00102], street: -0.00222 },
    script_side_l: { near: [-0.00135, -0.00412, -0.0003], street: -0.00135 },
    script_side_r: { near: [-0.00135, 0.00437, -0.00021], street: -0.00135 },
  },
  16: {
    badge_front: { near: [-0.00166], street: -0.00278 },
    badge_rear: { near: [-0.00135, -0.00038, 0.12206], street: -0.00051 },
    script_rear_r: { near: [0.00148], street: 0.00013 },
  },
  17: {
    badge_front: { near: [-0.00052, 0, -0.00801], street: -0.00124 },
    badge_rear: { near: [0.00507, 0, 0.48824], street: 0.00723 },
    script_rear_r: { near: [0.0036, 0.00312, 0.42887, 0.00381, 0.06025, 0.10428], street: 0.0036 },
  },
  22: {
    badge_front: { near: [-0.00038, 0, 0.00026], street: -0.00036 },
    badge_rear: { near: [-0.00124, 0.00028, 0.00489, -0.26141, 0.0261, -0.00667], street: -0.00124 },
  },
  23: {
    badge_front: { near: [-0.00023, 0, -0.00031], street: -0.00022 },
    badge_rear: { near: [-0.00067, 0.00163, -0.00724, -0.00507, -0.0432, -0.01153], street: -0.00067 },
  },
  24: {
    badge_front: { near: [-0.00532], street: -0.01144 },
    badge_rear: { near: [-0.00101, -0.00116, 0.00029], street: -0.00102 },
    script_side_l: { near: [-0.00084, 0.00292, -0.00952], street: -0.00084 },
    script_side_r: { near: [-0.00087, -0.00372, -0.01162], street: -0.00087 },
  },
  25: {
    badge_front: { near: [-0.00168, 0, -0.06953], street: -0.00054 },
    badge_rear: { near: [-0.00045, -0.09623, -0.15341], street: 0.00298 },
    script_rear_r: { near: [-0.02845, -0.09737, -0.0633], street: -0.02845 },
  },
  26: {
    badge_front: { near: [-0.00206, 0, -0.00962], street: -0.00195 },
    badge_rear: { near: [-0.00024, -0.00067, -0.00276, -0.07527, -0.0116, -0.00533], street: -0.00024 },
    script_rear_r: { near: [-0.00031, 0.00106, -0.00328, -0.00674, -0.02966, 0.00411], street: -0.00031 },
  },
  27: {
    badge_front: { near: [-0.00046, 0, -0.0063], street: -0.00036 },
    badge_rear: { near: [0.01166], street: 0.01166 },
    script_rear_r: { near: [-0.00094, 0.00858, -0.20236], street: -0.00094 },
  },
  28: {
    badge_front: { near: [-0.00178, -0.00037, -0.03138], street: -0.00202 },
    badge_rear: { near: [-0.00019, -0.04286, 0.02395, 0.00237, 0.01172, -0.00138], street: -0.00019 },
    script_rear_r: { near: [-0.00019, -0.04304, 0.02428], street: -0.00019 },
  },
  29: {
    badge_front: { near: [-0.00089, 0, 0], street: -0.00122 },
    badge_rear: { near: [-0.00528, 0.02145, 0.18833], street: -0.00093 },
    script_rear_r: { near: [-0.00688, -0.03313, 0.19068], street: -0.0058 },
  },
  30: {
    badge_front: { near: [-0.00089, 0, 0], street: -0.00122 },
    badge_rear: { near: [-0.00528, 0.02145, 0.18833], street: -0.00093 },
  },
  32: {
    badge_front: { near: [-0.00049, 0.00021, 0.00338], street: -0.00233 },
    badge_rear: { near: [-0.01555, 0.00064, -0.39225], street: -0.0142 },
  },
  33: {
    badge_front: { near: [-0.00052, 0.00001, -0.19976], street: -0.0002 },
    badge_rear: { near: [-0.00645], street: -0.00736 },
  },
  34: {
    badge_front: { near: [-0.00101, 0, 0], street: -0.00101 },
    badge_rear: { near: [-0.00036, 0.00113, -0.1079], street: 0.00105 },
    script_rear_r: { near: [-0.00159, 0.00069, 0.00987], street: -0.00037 },
  },
  35: {
    badge_front: { near: [-0.00049, 0, -0.01234], street: -0.00032 },
    badge_rear: { near: [-0.00649], street: -0.00712 },
    script_rear_r: { near: [-0.00827, 0.01264, -0.2489], street: -0.00827 },
  },
  36: {
    badge_front: { near: [-0.00279, -0.00139, -0.18417, -1.28191, -0.67361, -2.04123], street: -0.00983 },
    badge_rear: { near: [-0.00111, 0.0005, -0.17904, -0.09021, 0.00275, -0.1258], street: -0.00111 },
  },
  37: {
    badge_front: { near: [-0.00204], street: -0.02786 },
    badge_rear: { near: [0.00188], street: 0.0006 },
    script_rear_r: { near: [0.00143], street: 0.00143 },
    script_side_l: { near: [-0.00193, -0.01844, -0.28799, -0.07246, 0.28084, -0.01449], street: -0.00193 },
    script_side_r: { near: [-0.00196, 0.01828, -0.28184, -0.04094, -0.27564, 0.04091], street: -0.00196 },
  },
  38: {
    badge_front: { near: [0.00828], street: 0.01205 },
    badge_rear: { near: [-0.00021, 0.0032, -0.001, -0.54211, 0.13503, 0.004], street: -0.00021 },
    script_rear_r: { near: [-0.00071, 0.00728, -0.00765], street: -0.00071 },
  },
  40: {
    badge_front: { near: [0.00981], street: 0.00043 },
    badge_rear: { near: [-0.01708, 0.00004, 0.07834, -0.0003, 0.0014, -0.00042], street: -0.01708 },
    script_rear_r: { near: [-0.00202, 0, 0, 0, 0, 0], street: -0.00202 },
  },
  41: {
    badge_front: { near: [-0.01294], street: -0.01369 },
    badge_rear: { near: [-0.00427], street: -0.00466 },
    script_rear_r: { near: [-0.01522, -0.04409, -0.15625, -0.10882, -0.79071, -0.17473], street: -0.01522 },
  },
  42: {
    badge_front: { near: [-0.00173], street: -0.00486 },
    badge_rear: { near: [-0.00071, -0.00482, -0.00293, -0.32685, -0.46553, -0.6724], street: -0.00071 },
    script_rear_r: { near: [-0.00219, -0.00328, 0.03748, -0.12846, 0.26427, 0.02989], street: -0.00219 },
  },
  44: {
    badge_front: { near: [-0.00101], street: -0.00101 },
    badge_rear: { near: [-0.00098], street: -0.00098 },
  },
  45: {
    badge_front: { near: [-0.00102], street: -0.00102 },
    badge_rear: { near: [0.00797, 0, 0, 0, 0, 0], street: 0.00797 },
    nose1: { near: [-0.00102, 0, 0, 0, 0, 0], street: -0.00102 },
    nose2: { near: [-0.00001, 0, 0, 0, 0, 0], street: -0.00001 },
  },
  46: {
    badge_front: { near: [0.00112], street: -0.01307 },
    badge_rear: { near: [-0.00003, 0.00054, 0.02733], street: 0.00448 },
    script_rear_r: { near: [0.01076, -0.01017, 0.0092, -0.0006, 0.0012, -0.00037], street: 0.01076 },
    script_side_l: { near: [-0.00133, -0.00527, 0.00163], street: -0.00133 },
    script_side_r: { near: [-0.00133, 0.00524, 0.0009], street: -0.00133 },
  },
  47: {
    badge_front: { near: [-0.00181], street: -0.00292 },
    badge_rear: { near: [-0.00113, 0, 0.08475], street: -0.01384 },
  },
  48: {
    badge_front: { near: [-0.00878, 0.00222, -0.22975], street: -0.00376 },
    badge_rear: { near: [-0.00278, -0.01497, 0, -0.03836, 0.00721, -0.00009], street: -0.00278 },
  },
}
