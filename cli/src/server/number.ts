/**
 * One number for everything the server answers, which only goes up. An answer that took the number N before it asked cmod
 * holds every write numbered N or lower. It starts at the clock, so a server that starts again begins above its last number.
 */
let number = Date.now()

export const numberNow = (): number => number

export const raiseNumber = (): number => (number += 1)
