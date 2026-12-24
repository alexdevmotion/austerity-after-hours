const thanks = {
  Game: 'Alex Constantin and collaborators',
  Voices: 'Recorder Talks, Ce Ne Enervează · Google Gemini',
  'Music and sound': 'ElevenLabs · Freesound recordists · Versilian Studios · Ciprian Porumbescu',
  'Bodies and movement': 'MakeHuman · CMU Graphics Lab Motion Capture Database · cgspeed',
  Surfaces: 'Poly Haven',
  'Built with': 'three.js · Planck.js · Barlow',
  'Small print':
    'Fiction. The people and institutions are invented or satirised. The makers of Grand Theft Auto had nothing to do with it.',
}
const documents = ['/people/NOTICE.txt', '/audio/NOTICES.txt', '/NOTICES.txt']

/** Who made what, followed by the full notices and licences. The single-file
 * build carries those in a template because it has nowhere to fetch them from. */
export async function creditsPage(page: HTMLElement) {
  const notices = document.createElement('pre')
  page.innerHTML = Object.entries(thanks)
    .map(([part, names]) => '<div><b>' + part + '</b><span>' + names + '</span></div>')
    .join('')
  page.append(notices)
  const bundled = document.querySelector<HTMLTemplateElement>('#third-party-notices')
  try {
    notices.textContent =
      bundled?.content.textContent ??
      (
        await Promise.all(
          documents.map(async (path) => {
            const reply = await fetch(path)
            if (!reply.ok) throw Error(path + ' ' + reply.status)
            return reply.text()
          })
        )
      ).join('\n\n\n')
  } catch (error) {
    console.error(error)
    notices.textContent = 'The sources and licences could not load. Check your connection and try again.'
  }
}
