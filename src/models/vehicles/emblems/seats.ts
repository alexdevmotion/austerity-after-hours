// Written by scripts/vehicles/seats.mjs. Run it again after a bake.
/** How the metal under a badge lies: height, two slopes, three curves. */
export type Seat = { near: number[]; street: number }

export const seats: Record<number, Record<string, Seat>> = {
  0: {
    badge_front: { near: [-0.00158], street: -0.00284 },
    badge_rear: { near: [-0.00101, -0.00025, 0.04958], street: -0.00144 },
  },
  1: {
    badge_front: { near: [-0.00163], street: -0.00298 },
    badge_rear: { near: [-0.00093, 0, -0.15683], street: 0.00044 },
  },
  2: {
    badge_front: { near: [-0.0004, -0.00047, 0.01731], street: -0.00047 },
    badge_rear: { near: [-0.00063, 0.00358, -0.01373, -0.12409, -0.02898, -0.04537], street: -0.00063 },
    script_rear_r: { near: [-0.00029, 0.00041, -0.00333, -0.1332, 0.0184, -0.02427], street: -0.00029 },
  },
  3: {
    badge_front: { near: [-0.00049, 0.00004, -0.00149], street: -0.00046 },
    badge_rear: { near: [-0.00085, 0.00026, -0.02181], street: -0.00292 },
    script_rear_l: { near: [-0.00084, -0.004, -0.02715, -0.16999, -0.11464, -0.08577], street: -0.00084 },
    script_rear_r: { near: [-0.00084, -0.0076, -0.0226], street: -0.00164 },
  },
  4: {
    badge_front: { near: [-0.00126, -0.0001, -0.00103], street: -0.00596 },
    badge_rear: { near: [-0.00041, 0.01064, 0.00248], street: -0.00245 },
    script_rear_r: { near: [-0.00258, 0.00056, 0.00865, -0.16834, 0.01218, -0.00658], street: -0.00258 },
  },
  5: {
    badge_front: { near: [-0.00056, 0.00019, -0.00205], street: -0.00053 },
    badge_rear: { near: [-0.00159, -0.00031, -0.0035], street: -0.00452 },
    script_rear_r: { near: [-0.0013, 0.00168, 0.00029, -0.05605, 0.04442, -0.00072], street: -0.0013 },
  },
  6: {
    badge_front: { near: [-0.00093, 0, 0], street: -0.00108 },
    badge_rear: { near: [-0.00093], street: -0.00093 },
  },
  7: {
    badge_front: { near: [-0.00075, 0, -0.00558], street: -0.00147 },
    badge_rear: { near: [-0.00058, 0.00128, -0.01006, -0.05469, -0.04934, 0.02421], street: -0.00058 },
    script_rear_l: { near: [-0.00216, -0.00346, -0.00951], street: -0.00383 },
  },
  8: {
    badge_front: { near: [-0.00158], street: -0.00284 },
    badge_rear: { near: [-0.00101, -0.00025, 0.04958], street: -0.00144 },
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
    badge_front: { near: [-0.00058, 0.00269, 0.01484], street: -0.0006 },
    badge_rear: { near: [-0.00031, 0.00009, -0.00214], street: -0.00162 },
    script_rear_r: { near: [-0.00012, 0.00178, -0.0023, -0.10794, -0.00865, -0.00592], street: -0.00012 },
  },
  12: {
    badge_front: { near: [-0.00857, -0.00038, -0.228], street: -0.00345 },
    badge_rear: { near: [-0.00298, -0.03539, 0.1811, 0.02455, -0.12425, 0.10309], street: -0.00298 },
    script_rear_r: { near: [-0.00252, -0.06404, 0.17743], street: 0.0001 },
  },
  13: {
    badge_front: { near: [-0.00057, 0, 0.00098], street: -0.00054 },
    badge_rear: { near: [-0.00078, 0.00057, 0.00154], street: -0.00798 },
    script_rear_l: { near: [-0.00042, 0.00114, 0.01386, -0.25245, 0.01318, -0.09893], street: -0.00042 },
    script_rear_r: { near: [-0.00037, -0.00117, 0.01189, -0.24711, 0.02906, -0.03567], street: -0.00037 },
  },
  14: {
    badge_front: { near: [-0.0017], street: -0.02883 },
    badge_rear: { near: [-0.0246, 0.00085, 0.24345, 0.00556, 0.04398, -0.09482], street: -0.0246 },
    script_side_l: { near: [-0.00198, -0.02084, -0.28926, -0.07322, 0.2795, -0.01816], street: -0.00198 },
    script_side_r: { near: [-0.00201, 0.02073, -0.28305, -0.04233, -0.27064, 0.04172], street: -0.00201 },
  },
  15: {
    badge_front: { near: [-0.00204, 0, 0.10048], street: 0.00087 },
    badge_rear: { near: [-0.00174, -0.00336, 0.00105], street: -0.00222 },
    script_side_l: { near: [-0.00136, -0.00466, -0.00089], street: -0.00315 },
    script_side_r: { near: [-0.00136, 0.00427, -0.00071], street: -0.00309 },
  },
  16: {
    badge_front: { near: [-0.00122], street: -0.0023 },
    badge_rear: { near: [-0.0011, 0.00054, 0.13205], street: -0.00051 },
    script_rear_r: { near: [-0.02378], street: -0.02808 },
  },
  17: {
    badge_front: { near: [-0.00052, 0, -0.00801], street: -0.00124 },
    badge_rear: { near: [0.00503, 0, 0.4928], street: 0.00723 },
    script_rear_r: { near: [0.0036, 0.00312, 0.42887, 0.00381, 0.06025, 0.10428], street: 0.0036 },
  },
  18: {
    badge_front: { near: [0.01955], street: 0.01568 },
    badge_rear: { near: [0.00002, 0.07242, 0.01167, -0.08157, -0.02028, -0.00209], street: 0.00002 },
    script_rear_r: { near: [0.01345], street: 0.01345 },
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
    badge_front: { near: [-0.00331], street: -0.00609 },
    badge_rear: { near: [-0.001, -0.00121, 0.00056], street: -0.00102 },
    script_side_l: { near: [-0.00084, 0.00212, -0.00956], street: -0.0009 },
    script_side_r: { near: [-0.00087, -0.00389, -0.01181], street: -0.00084 },
  },
  25: {
    badge_front: { near: [-0.00168, 0, -0.06983], street: -0.00054 },
    badge_rear: { near: [-0.00067, -0.10101, -0.16958], street: 0.00298 },
    script_rear_r: { near: [-0.0319, 0.10737, -0.08338], street: -0.02731 },
  },
  26: {
    badge_front: { near: [-0.00187, 0, -0.0126], street: -0.0021 },
    badge_rear: { near: [-0.01955, 0.06848, -0.00085, -0.11065, -0.03147, 0.00555], street: -0.01955 },
    script_rear_r: { near: [-0.00045, 0.00011, -0.00662, -0.02539, -0.03704, -0.00319], street: -0.00316 },
  },
  27: {
    badge_front: { near: [-0.00046, 0, -0.00635], street: -0.00036 },
    badge_rear: { near: [-0.02044, -0.0109, -0.28027, 0.00898, -0.42462, -0.09493], street: -0.02044 },
    script_rear_r: { near: [-0.00095, 0.0087, -0.20274], street: 0.00162 },
  },
  28: {
    badge_front: { near: [-0.00127, 0.0005, -0.03164], street: -0.00055 },
    badge_rear: { near: [-0.00005, 0.04278, 0.02243, -0.04359, -0.00316, -0.00051], street: -0.00005 },
    script_rear_r: { near: [-0.0003, -0.04454, 0.02278], street: 0.00126 },
  },
  29: {
    badge_front: { near: [-0.00089, 0, 0], street: -0.001 },
    badge_rear: { near: [-0.0044, 0.02091, 0.18652], street: -0.00678 },
    script_rear_r: { near: [-0.0067, -0.02889, 0.20031], street: -0.00891 },
  },
  30: {
    badge_front: { near: [-0.00089, 0, 0], street: -0.001 },
    badge_rear: { near: [-0.0044, 0.02091, 0.18652], street: -0.00678 },
  },
  32: {
    badge_front: { near: [-0.0005, 0.00018, 0.00336], street: -0.00233 },
    badge_rear: { near: [-0.01349, 0.00078, -0.38071], street: -0.01407 },
  },
  33: {
    badge_front: { near: [-0.00052, 0, -0.19977], street: 0.0034 },
    badge_rear: { near: [-0.00932, -0.00465, -0.42636], street: -0.00736 },
  },
  34: {
    badge_front: { near: [-0.00101, 0, 0], street: -0.00101 },
    badge_rear: { near: [-0.00029, 0.00088, -0.09157], street: 0.00105 },
    script_rear_r: { near: [-0.00138, 0.00246, 0.01107], street: -0.00037 },
  },
  35: {
    badge_front: { near: [-0.00049, 0, -0.01239], street: -0.00032 },
    badge_rear: { near: [-0.00884, -0.00045, -0.32971], street: -0.00712 },
    script_rear_r: { near: [-0.00716, 0.00496, -0.26343], street: -0.00575 },
  },
  36: {
    badge_front: { near: [-0.00279, -0.00139, -0.18417, -1.28191, -0.67361, -2.04123], street: -0.00983 },
    badge_rear: { near: [-0.00111, 0.0005, -0.17904, -0.09021, 0.00275, -0.1258], street: -0.00111 },
  },
  37: {
    badge_front: { near: [-0.00204], street: -0.02786 },
    badge_rear: { near: [-0.02363, 0.00155, 0.25415, -0.01357, 0.19485, -0.33688], street: -0.02363 },
    script_side_l: { near: [-0.00193, -0.01844, -0.28799, -0.07246, 0.28084, -0.01449], street: -0.00193 },
    script_side_r: { near: [-0.00196, 0.01828, -0.28184, -0.04094, -0.27564, 0.04091], street: -0.00196 },
  },
  38: {
    badge_front: { near: [0.00828], street: 0.01205 },
    badge_rear: { near: [-0.00021, 0.0032, -0.001, -0.54211, 0.13503, 0.004], street: -0.00021 },
    script_rear_r: { near: [-0.00071, 0.00918, -0.01234], street: -0.00374 },
  },
  39: {
    badge_front: { near: [-0.00862], street: -0.02756 },
    badge_rear: { near: [-0.00036], street: -0.00036 },
    script_rear_r: { near: [0.00013, 0.0079, 0.00566], street: 0.00039 },
  },
  40: {
    badge_front: { near: [0.00981], street: 0.00043 },
    badge_rear: { near: [-0.01708, 0.00004, 0.07834, -0.0003, 0.0014, -0.00042], street: -0.01708 },
    script_rear_r: { near: [-0.00202, 0, 0, 0, 0, 0], street: -0.00202 },
  },
  41: {
    badge_front: { near: [-0.00013], street: -0.00377 },
    badge_rear: { near: [-0.00404, 0.00099, -0.02289], street: -0.00614 },
    script_rear_r: { near: [-0.01594, -0.03729, -0.11403, 0.0105, -0.88758, 0.0238], street: -0.01594 },
  },
  42: {
    badge_front: { near: [-0.00183, 0.00004, 0.00053], street: -0.00476 },
    badge_rear: { near: [-0.01216, 0.07001, 0.12446, -0.27376, -0.51159, -0.11841], street: -0.01216 },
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
    badge_front: { near: [0.00112], street: -0.00203 },
    badge_rear: { near: [0.00006, 0.00071, 0.02959], street: 0.00448 },
    script_rear_r: { near: [0.01076, -0.01017, 0.0092, -0.0006, 0.0012, -0.00037], street: 0.01076 },
    script_side_l: { near: [-0.00133, -0.00546, 0.00154], street: -0.00302 },
    script_side_r: { near: [-0.00133, 0.00545, 0.0013], street: -0.003 },
  },
  47: {
    badge_front: { near: [-0.00133], street: -0.00133 },
    badge_rear: { near: [-0.00101, 0.00002, 0.085], street: -0.01379 },
  },
  48: {
    badge_front: { near: [-0.00853, -0.00008, -0.22542], street: -0.00355 },
    badge_rear: { near: [-0.00233, -0.01332, 0.00035, -0.02362, 0.00045, 0.0032], street: -0.00233 },
  },
}
