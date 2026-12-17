import { allowance, type Sunday } from './sunday.ts'
import './peco-strip.css'

const tickets = Array.from(
  { length: 5 },
  (_, i) => '<i><strong>2</strong> L<small>Seria F · ' + (37 + i) + '</small></i>'
).join('')
export const voucher =
  '<div id="petrolBook"><div><b>PECO</b><span>Bonuri pentru benzină</span></div><div>' + tickets + '</div></div>'

export function pumpStrip(root: HTMLElement) {
  const meter = document.createElement('aside')
  meter.id = 'petrol'
  meter.hidden = true
  meter.innerHTML =
    '<header><i>PECO</i><b></b></header><div><span></span><strong></strong></div><div class="benzina"><i></i><b></b></div><footer></footer>'
  root.appendChild(meter)
  const plate = meter.querySelector('header b')!,
    display = meter.querySelector('span')!,
    unit = meter.querySelector('strong')!,
    label = meter.querySelector('footer')!
  const bar = meter.querySelector<HTMLElement>('.benzina i')!,
    target = meter.querySelector<HTMLElement>('.benzina b')!
  function write(element: Element, text: string) {
    if (element.textContent !== text) element.textContent = text
  }
  return (run: Sunday, blocked: boolean) => {
    meter.hidden = blocked || !run.phase
    if (meter.hidden) return
    const queue = run.phase === 'queue',
      drive = run.phase === 'drive'
    const amount = drive ? run.remaining : run.litres
    write(plate, run.plate)
    write(
      display,
      queue
        ? '0' + run.ahead
        : amount
            .toFixed(drive ? 1 : 2)
            .padStart(drive ? 4 : 5, '0')
            .replace('.', ',')
    )
    write(unit, queue ? 'ahead' : drive ? 'L left' : 'litri')
    write(
      label,
      queue
        ? 'Stația 23 August'
        : drive
          ? (run.metres / 1000).toFixed(2) + ' km   /   ' + (run.clean ? 'Intact · +25 lei' : 'On route')
          : run.cost + ' lei   /   9 lei pe litru'
    )
    const mark = queue ? 1 - run.ahead / 4 : amount / allowance
    meter.classList.toggle('low', drive && amount <= 1.5)
    bar.style.transform = 'scaleX(' + mark + ')'
    target.hidden = queue || drive
    if (!target.hidden) target.style.left = (run.trip.budget * 100) / allowance + '%'
  }
}
