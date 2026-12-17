/** Keep the same take through pause and the final photograph. Increment on replay. */
export type FamilySound = { take: number; time: number }

/** Seconds on the family scene clock. The offline voice renderer reads the same lines. */
export const familyCaptions = [
  { start: 1.65, end: 5.85, text: 'E roșie, măi Ilie. Cum am trecut pe cerere.' },
  { start: 8.15, end: 10.86, text: 'Am păstrat și ziarul, să știi.' },
  { start: 14.28, end: 17.72, text: 'Stai puțin. Hai și tu în poză!' },
] as const

export const familyDuration = 20.4
export const familySpeechEnd = familyCaptions[familyCaptions.length - 1].end
