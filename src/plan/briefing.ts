import { garageName, type DriveMode } from '../fleet.ts'
import { district } from '../world.ts'
import { stamp, type Archive } from './archive.ts'
import { jobs, offices, papers, type Job } from './districts.ts'
import './briefing.css'

const posters = import.meta.glob<string>('./posters/*.webp', { query: '?url', import: 'default', eager: true })
const covers = jobs.map((id) => posters['./posters/' + id + '.webp'])
const assignment: Record<Job, { style: number; mode: DriveMode; type: string }> = {
  press: { style: 8, mode: 'Sunset', type: 'Underground press' },
  power: { style: 15, mode: 'Night', type: 'Switchboard' },
  video: { style: 20, mode: 'Night', type: 'Five-star getaway' },
  taxi: { style: 13, mode: 'Sunset', type: 'Last service' },
  rally: { style: 21, mode: 'Sunset', type: 'Time trial' },
}
export type Assignment = { job: Job; style: number; mode: DriveMode }
const num = (n: number) => String(n).padStart(2, '0')

/** Quick starts borrow Garage's sandbox. The suggested car is optional, and
 * the player's current story, including a parked vehicle, stays in memory. */
export class Briefing {
  private index = 0
  private cards: HTMLButtonElement[]
  private archive!: Archive
  constructor(
    readonly node: HTMLElement,
    back: () => void,
    private start: (at: Assignment, change: boolean) => void
  ) {
    node.innerHTML = `
      <div class="jobwall">
        <header>
          <div><small><i></i> București &nbsp; / &nbsp; Street jobs</small><h2>Planul cincinal</h2></div>
          <div class="index-stamp"><b></b><small></small></div>
        </header>
        <div class="prints" role="group" aria-label="Choose a street job">${jobs
          .map(
            (id, i) => `<button data-job="${id}" aria-keyshortcuts="${i + 1}">
          <img alt="" src="${covers[i]}" draggable="false">
          <span><i>${num(i + 1)}</i><b>${papers[id].name}</b></span>
          <strong hidden></strong>
        </button>`
          )
          .join('')}</div>
        <div class="briefing-foot">
          <div class="synopsis" aria-live="polite"><small></small><p></p></div>
          <div class="begin"><button type="button" class="car-picker"><kbd>G</kbd> <span></span> &nbsp; ↗</button>
          <button type="button" class="begin-job">Start job <b>↵</b></button></div>
        </div>
        <footer><button class="job-back"><kbd>Esc</kbd> Back</button>
          <span><kbd>←</kbd> <kbd>→</kbd> Select &nbsp; <kbd>1–5</kbd> Jump</span>
          <span>Records saved &nbsp; · &nbsp; Story unchanged</span>
        </footer>
      </div>`
    this.cards = Array.from(node.querySelectorAll<HTMLButtonElement>('[data-job]'))
    for (const [i, card] of this.cards.entries()) {
      card.onfocus = () => {
        if (this.index !== i) this.select(i)
      }
      card.onclick = () => this.select(i)
    }
    node.querySelector<HTMLButtonElement>('.job-back')!.onclick = () => {
      this.hide()
      back()
    }
    node.querySelector<HTMLButtonElement>('.begin-job')!.onclick = () => this.play(false)
    node.querySelector<HTMLButtonElement>('.car-picker')!.onclick = () => this.play(true)
    window.addEventListener('keydown', (e) => {
      if (node.hidden || e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return
      const k = e.key
      if (k === 'ArrowRight' || k === 'ArrowDown') this.select(this.index + 1)
      else if (k === 'ArrowLeft' || k === 'ArrowUp') this.select(this.index - 1)
      else if (e.repeat) return
      else if (/^[1-5]$/.test(k)) this.select(Number(k) - 1)
      else if (k === 'Escape') {
        this.hide()
        back()
      } else if (k.toLowerCase() === 'g' && offices[jobs[this.index]].car) this.play(true)
      else if (
        k === 'Enter' &&
        (this.cards.includes(document.activeElement as HTMLButtonElement) ||
          document.activeElement === document.body)
      )
        this.play(false)
      else return
      e.preventDefault()
    })
  }
  open(archive: Archive) {
    this.archive = archive
    this.node.hidden = false
    const a = archive
    this.node.querySelector('.index-stamp b')!.textContent = num(a.count) + ' / 05'
    this.node.querySelector('.index-stamp small')!.textContent = a.complete
      ? 'Fleet unlocked'
      : 'Annexes recovered'
    for (const [i, card] of this.cards.entries()) {
      const id = jobs[i],
        score = a.best[id],
        seal = card.querySelector('strong')!
      seal.hidden = !a.done.has(id)
      seal.textContent = id === 'rally' && a.medal ? '★ Erou al volanului' : '✓ Recuperat'
      card.title = score ? 'Record · ' + stamp(id, score) : papers[id].brief
    }
    this.select(this.index)
  }
  private hide() {
    this.node.hidden = true
  }
  private select(i: number) {
    this.index = (i + jobs.length) % jobs.length
    for (const [j, card] of this.cards.entries()) card.setAttribute('aria-pressed', String(j === this.index))
    const job = jobs[this.index],
      { style, type } = assignment[job],
      best = this.archive.best[job]
    const picker = this.node.querySelector<HTMLButtonElement>('.car-picker')!
    picker.hidden = !offices[job].car
    picker.querySelector('span')!.textContent = 'Change car  /  ' + garageName(style)
    this.node.querySelector('.synopsis small')!.textContent =
      district(offices[job]) +
      '   ·   ' +
      type +
      '   /   ' +
      (best ? 'Best  ' + stamp(job, best) : offices[job].car ? 'Drive' : 'On foot')
    this.node.querySelector('.synopsis p')!.textContent = papers[job].brief
    this.cards[this.index].focus({ preventScroll: true })
  }
  private play(garage: boolean) {
    const job = jobs[this.index]
    this.hide()
    this.start({ job, ...assignment[job] }, garage)
  }
}
