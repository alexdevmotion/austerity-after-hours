// Written by scripts/vehicles/seats.mjs. Run it again after a bake.
/** How the metal under a badge lies: height, two slopes, three curves. */
export type Seat = { near: number[]; street: number }

export const seats: Record<number, Record<string, Seat>> = {
  0: {
    badge_front: { near: [-0.00166], street: -0.0028 },
    badge_rear: { near: [-0.00101, -0.00012, 0.05215], street: -0.00143 },
  },
  1: {
    badge_front: { near: [-0.00168], street: -0.00305 },
    badge_rear: { near: [-0.00086, 0, -0.15799], street: 0.00049 },
  },
  2: {
    badge_front: { near: [-0.00039, -0.00054, 0.01673], street: -0.00044 },
    badge_rear: { near: [-0.0005, 0.00431, -0.00368, -0.15189, -0.01234, -0.03714], street: -0.0005 },
    script_rear_r: { near: [-0.00053, 0.00235, -0.0112, -0.11323, 0.06215, -0.01997], street: -0.00053 },
  },
  3: {
    badge_front: { near: [-0.00053, -0.00038, -0.00215], street: -0.00045 },
    badge_rear: { near: [-0.00089, -0.00021, -0.02148], street: -0.00292 },
    script_rear_l: { near: [-0.00088, -0.0035, -0.02612, -0.16906, -0.13065, -0.08688], street: -0.00088 },
    script_rear_r: { near: [-0.0009, -0.00856, -0.0211], street: -0.00171 },
  },
  4: {
    badge_front: { near: [-0.00123, 0.00004, 0.00053], street: -0.0059 },
    badge_rear: { near: [-0.00015, 0.00038, 0.00116], street: -0.00372 },
    script_rear_r: { near: [-0.00295, 0.00459, 0.01256, -0.19222, -0.09707, 0.08956], street: -0.00295 },
  },
  5: {
    badge_front: { near: [-0.0006, -0.00094, -0.0026], street: -0.0005 },
    badge_rear: { near: [-0.00189, 0.00143, -0.0067], street: -0.00391 },
    script_rear_r: { near: [-0.00125, 0.00119, 0.00015, -0.07209, 0.04092, 0.00467], street: -0.00125 },
  },
  6: {
    badge_front: { near: [-0.00095, 0, 0], street: -0.00108 },
    badge_rear: { near: [-0.00095], street: -0.00095 },
  },
  7: {
    badge_front: { near: [-0.0007, 0, -0.00628], street: -0.00143 },
    badge_rear: { near: [-0.00063, 0.00112, -0.00424, -0.05392, 0.02932, 0.00096], street: -0.00063 },
    script_rear_l: { near: [-0.00184, -0.0041, -0.0044], street: -0.00778 },
  },
  8: {
    badge_front: { near: [-0.00166], street: -0.0028 },
    badge_rear: { near: [-0.00101, -0.00012, 0.05215], street: -0.00143 },
  },
  9: {
    badge_front: { near: [-0.00145, 0.00101, 0.00291, -0.05717, -0.01057, -0.19216], street: -0.00145 },
    badge_rear: { near: [-0.002, 0, 0, 0, 0, 0], street: -0.002 },
  },
  10: {
    badge_front: { near: [-0.001, 0, 0, 0, 0, 0], street: -0.001 },
    badge_rear: { near: [-0.012], street: -0.012 },
    nose1: { near: [-0.01501], street: -0.01501 },
  },
  11: {
    badge_front: { near: [-0.00053, 0.00288, 0.01356], street: -0.00058 },
    badge_rear: { near: [-0.00033, 0.00049, -0.00219], street: -0.00275 },
    script_rear_r: { near: [-0.00011, 0.00159, -0.002, -0.11089, -0.0089, -0.00601], street: -0.00011 },
  },
  12: {
    badge_front: { near: [-0.00848, -0.00048, -0.22858], street: -0.00372 },
    badge_rear: { near: [-0.00296, -0.03503, 0.18106, 0.03048, -0.12013, 0.10014], street: -0.00296 },
    script_rear_r: { near: [-0.0025, -0.06412, 0.17739], street: -0.00041 },
  },
  13: {
    badge_front: { near: [-0.00064, 0, 0.00097], street: -0.00055 },
    badge_rear: { near: [-0.00075, 0.0005, 0.00186], street: -0.00714 },
    script_rear_l: { near: [-0.00036, 0.00168, 0.01394, -0.25448, 0.01211, -0.09811], street: -0.00036 },
    script_rear_r: { near: [-0.00037, -0.00445, 0.01397, -0.27917, 0.04644, -0.02644], street: -0.00037 },
  },
  14: {
    badge_front: { near: [-0.00163], street: -0.02886 },
    badge_rear: { near: [-0.02451, 0.00109, 0.24328, 0.00518, 0.04634, -0.10692], street: -0.02451 },
    script_side_l: { near: [-0.00203, -0.01956, -0.28903, -0.07871, 0.2744, -0.01759], street: -0.00203 },
    script_side_r: { near: [-0.00181, 0.00339, -0.30151, -0.07763, -0.5281, -0.03788], street: -0.00181 },
  },
  15: {
    badge_front: { near: [-0.00216, 0, 0.10048], street: 0.00076 },
    badge_rear: { near: [-0.00176, -0.00384, 0.0009], street: -0.0022 },
    script_side_l: { near: [-0.00131, -0.00355, -0.00101], street: -0.00311 },
    script_side_r: { near: [-0.00131, 0.00323, -0.00087], street: -0.00306 },
  },
  16: {
    badge_front: { near: [-0.00132], street: -0.00225 },
    badge_rear: { near: [-0.00113, 0.0007, 0.13487], street: -0.00056 },
    boot1: { near: [-0.00124, 0.00034, 0.11825], street: -0.00056 },
  },
  17: {
    badge_front: { near: [-0.00048, 0, -0.00799], street: -0.00025 },
    badge_rear: { near: [0.00495, 0.00295, 0.48011], street: 0.0048 },
    script_rear_r: { near: [0.00384, 0.00184, 0.42726, 0.00443, 0.06139, 0.09648], street: 0.00384 },
  },
  18: {
    badge_front: { near: [0.01965], street: 0.01965 },
    badge_rear: { near: [0.00003, 0.00114, 0.02867, -0.09194, -0.00333, -0.0055], street: 0.00003 },
    script_rear_r: { near: [0.01335], street: 0.01335 },
  },
  19: {
    badge_front: { near: [0.00252], street: -0.00673 },
    badge_rear: { near: [-0.00015, -0.0018, 0.01523], street: -0.00287 },
    script_rear_r: { near: [-0.00024, -0.00193, 0.0142, -0.29821, 0.06384, -0.28619], street: -0.00024 },
  },
  20: {
    badge_front: { near: [0.00098, -0.00851, 0.06545], street: 0.00042 },
    badge_rear: { near: [0.00109, -0.00002, 0.00021], street: 0.00016 },
    script_rear_r: { near: [0.00003, -0.00837, -0.01228], street: -0.00002 },
  },
  21: {
    badge_front: { near: [-0.00034, -0.00066, 0.01128], street: -0.00713 },
    badge_rear: { near: [-0.00004, -0.00352, -0.21067, -0.07134, 0.09816, -0.00168], street: -0.00004 },
    script_rear_r: { near: [0.00005, 0.02085, -0.16751, -0.00055, 0.00129, 0.0035], street: 0.00005 },
  },
  22: {
    badge_front: { near: [-0.00035, 0, 0.00146], street: -0.0003 },
    badge_rear: { near: [-0.00121, 0.00029, 0.00536, -0.26005, 0.02772, -0.00719], street: -0.00121 },
  },
  23: {
    badge_front: { near: [-0.00028, 0, -0.00128], street: -0.00024 },
    badge_rear: { near: [-0.0006, 0.00125, -0.00683, -0.00521, -0.04418, -0.01187], street: -0.0006 },
  },
  24: {
    badge_front: { near: [-0.00327], street: -0.00617 },
    badge_rear: { near: [-0.00096, -0.0013, 0.00037], street: -0.00098 },
    script_side_l: { near: [-0.00088, 0.00201, -0.00929], street: -0.00096 },
    script_side_r: { near: [-0.00092, -0.00413, -0.01201], street: -0.0009 },
  },
  25: {
    badge_front: { near: [-0.00159, 0, -0.07065], street: -0.00045 },
    badge_rear: { near: [-0.00056, -0.10374, -0.16615], street: 0.00552 },
    script_rear_r: { near: [-0.03186, 0.11478, -0.08731], street: -0.02726 },
  },
  26: {
    badge_front: { near: [-0.0018, 0, -0.01161], street: -0.00205 },
    badge_rear: { near: [-0.01952, 0.06866, -0.00126, -0.10975, -0.02842, 0.00368], street: -0.01952 },
    script_rear_r: { near: [-0.00046, -0.00073, -0.00643, -0.00748, -0.02799, -0.00914], street: -0.00314 },
  },
  27: {
    badge_front: { near: [-0.00046, 0, -0.00917], street: -0.00029 },
    badge_rear: { near: [-0.02049, -0.01106, -0.2842, 0.00549, -0.43657, -0.09641], street: -0.02049 },
    script_rear_r: { near: [-0.00102, 0.00932, -0.207], street: 0.00162 },
  },
  28: {
    badge_front: { near: [-0.00116, 0.00056, -0.03168], street: -0.00041 },
    badge_rear: { near: [-0.00001, 0.04185, 0.02231, -0.05091, -0.00153, -0.00001], street: -0.00001 },
    script_rear_r: { near: [-0.0003, -0.04505, 0.02241], street: 0.00129 },
  },
  29: {
    badge_front: { near: [-0.001, 0, 0], street: -0.00112 },
    badge_rear: { near: [-0.00442, 0.02068, 0.18666], street: -0.00681 },
    script_rear_r: { near: [-0.00669, -0.02823, 0.19997], street: -0.00886 },
  },
  30: {
    badge_front: { near: [-0.001, 0, 0], street: -0.00112 },
    badge_rear: { near: [-0.00442, 0.02068, 0.18666], street: -0.00681 },
  },
  32: {
    badge_front: { near: [-0.00046, -0.0014, 0.00333], street: -0.00237 },
    badge_rear: { near: [-0.01329, -0.00592, -0.37765], street: -0.01402 },
  },
  33: {
    badge_front: { near: [-0.00051, 0, -0.19977], street: 0.00341 },
    badge_rear: { near: [-0.00924, -0.00481, -0.42483], street: -0.00745 },
  },
  34: {
    badge_front: { near: [-0.001, 0, 0], street: -0.001 },
    badge_rear: { near: [-0.00036, 0.00105, -0.09907], street: 0.00107 },
    script_rear_r: { near: [-0.00128, 0.00267, 0.01079], street: -0.00045 },
  },
  35: {
    badge_front: { near: [-0.00052, 0, -0.01581], street: -0.00019 },
    badge_rear: { near: [-0.00623, 0.00676, -0.2048], street: -0.00692 },
    script_rear_r: { near: [-0.00703, 0.00471, -0.26424], street: -0.00666 },
  },
  36: {
    badge_front: { near: [-0.00273, -0.00151, -0.18547, -1.28925, -0.72847, -2.06913], street: -0.00986 },
    badge_rear: { near: [-0.00111, 0.00061, -0.17938, -0.07797, 0.00563, -0.14226], street: -0.00111 },
  },
  37: {
    badge_front: { near: [-0.00227], street: -0.03716 },
    badge_rear: { near: [-0.02401, -0.00164, 0.23896, -0.01279, 0.01739, -0.25313], street: -0.02401 },
    script_side_l: { near: [-0.00053, -0.00533, -0.27166, -0.33993, 0.76726, -0.06475], street: -0.00053 },
    script_side_r: { near: [-0.00076, 0.00215, -0.27247, -0.34, -1.03734, -0.30568], street: -0.00076 },
  },
  38: {
    badge_front: { near: [0.0082], street: 0.01195 },
    badge_rear: { near: [-0.00011, 0.00547, 0.00104, -0.53206, 0.12614, -0.00156], street: -0.00011 },
    script_rear_r: { near: [-0.00107, 0.02202, -0.00918], street: -0.00498 },
  },
  39: {
    badge_front: { near: [-0.00864], street: -0.02749 },
    badge_rear: { near: [-0.00036], street: -0.00036 },
    script_rear_r: { near: [0.00002, 0.00775, 0.00447], street: 0.00041 },
  },
  40: {
    badge_front: { near: [0.0099], street: 0.00031 },
    badge_rear: { near: [-0.01721, 0.00004, 0.07834, -0.0003, 0.0014, -0.00042], street: -0.01721 },
    script_rear_r: { near: [-0.00215, 0, 0, 0, 0, 0], street: -0.00215 },
  },
  41: {
    badge_front: { near: [-0.00014], street: -0.00376 },
    badge_rear: { near: [-0.00411, 0.00099, -0.02453], street: -0.00623 },
    script_rear_r: { near: [-0.01592, -0.03732, -0.11738, 0.00695, -0.88557, 0.02841], street: -0.01592 },
  },
  42: {
    badge_front: { near: [-0.00188, 0.00105, 0.00067], street: -0.00443 },
    badge_rear: { near: [-0.01237, 0.06802, 0.12165, -0.16595, -0.38297, -0.07801], street: -0.01237 },
    script_rear_r: { near: [-0.0022, -0.00466, 0.03971, -0.12074, 0.25279, 0.02413], street: -0.0022 },
  },
  43: {
    badge_front: { near: [-0.01625], street: -0.01633 },
    badge_rear: { near: [0.00649], street: 0.00006 },
    script_rear_r: { near: [0.00008, 0.00021, -0.0097, -0.00513, 0.04006, -0.08838], street: 0.00008 },
  },
  44: {
    badge_front: { near: [-0.001], street: -0.001 },
    badge_rear: { near: [-0.001], street: -0.001 },
  },
  45: {
    badge_front: { near: [-0.001], street: -0.001 },
    badge_rear: { near: [0.008, 0, 0, 0, 0, 0], street: 0.008 },
    nose1: { near: [-0.001, 0, 0, 0, 0, 0], street: -0.001 },
    nose2: { near: [0, 0, 0, 0, 0, 0], street: 0 },
  },
  46: {
    badge_front: { near: [0.00105], street: -0.00201 },
    badge_rear: { near: [0.00007, 0.00067, 0.03053], street: 0.00444 },
    script_rear_r: { near: [0.01071, -0.01068, 0.00927, 0.00016, -0.00384, 0.00217], street: 0.01071 },
    script_side_l: { near: [-0.0013, -0.00371, 0.00206], street: -0.00295 },
    script_side_r: { near: [-0.0013, 0.0037, 0.00189], street: -0.00293 },
  },
  47: {
    badge_front: { near: [-0.00138], street: -0.00138 },
    badge_rear: { near: [-0.001, 0.00002, 0.08736], street: -0.01381 },
  },
  48: {
    badge_front: { near: [-0.00846, -0.00004, -0.22478], street: -0.00363 },
    badge_rear: { near: [-0.00233, -0.01253, 0.00048, -0.02574, 0.0004, 0.00531], street: -0.00233 },
  },
}
