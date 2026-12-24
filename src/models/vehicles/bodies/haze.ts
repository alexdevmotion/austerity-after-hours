/** Share of a lamp's halo at this distance in metres. The mist that carries it
 * lies between the lamp and the eye, so beside the car the lens itself shows. */
export const haze = (distance: number) => Math.min(1, 0.2 + distance / 24)
