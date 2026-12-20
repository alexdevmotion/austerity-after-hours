export const surname = 'Bolojănescu'
export const cast = {
  ilie: 'Ilie ' + surname,
  nicu: 'Nicușor Dănescu',
  mara: 'Mara Scărescu',
  alex: 'Alex Socotescu',
  anica: 'Anica Toderescu',
}

// The short speaker IDs also select recordings, musical cues and facial
// animation. Expand them only where the player reads a name.
const credits = new Map([
  ['Ilie', cast.ilie],
  ['Mara', cast.mara],
  ['Alex', cast.alex],
  ['Alex, contabilul', cast.alex + ', contabilul'],
  ['Nicu, antenistul', cast.nicu + ', antenistul'],
  ['Tanti Anica', 'Tanti ' + cast.anica],
  ['Tanti Mioara', 'Tanti Mioara Portocălescu'],
  ['Doina', 'Doina Cartelescu'],
  ['Rodica', 'Rodica Popescu'],
  ['Vasile', 'Vasile Vasilescu'],
  ['Maistrul Sandu', 'Maistrul Sandu Ionescu'],
  ['Nelu', 'Nelu Șurubescu'],
  ['Geta', 'Geta Georgescu'],
])

export function speakerName(id: string) {
  const end = id.indexOf(' · ')
  if (end < 0) return credits.get(id) ?? id
  const name = credits.get(id.slice(0, end))
  return name ? name + id.slice(end) : id
}
