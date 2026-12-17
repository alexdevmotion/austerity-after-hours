// The studies have no castling, promotion or en passant positions.
export type Kind = 'k' | 'q' | 'r' | 'b' | 'n' | 'p'
export type Man = { kind: Kind; white: boolean; at: number }
export type Move = { from: number; to: number }
export const notation = (at: number) => 'abcdefgh'[at % 8] + (1 + (at >> 3))
const names = { k: 'King', q: 'Queen', p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook' }
export const square = (s: string) => s.charCodeAt(0) - 97 + 8 * (Number(s[1]) - 1)
export function position(pieces: string) {
  return pieces.split(' ').map((piece) => ({
    kind: piece[0].toLowerCase() as Kind,
    white: piece[0] === piece[0].toUpperCase(),
    at: square(piece.slice(1)),
  }))
}
export const studies = [
  {
    title: 'Last rank',
    layout: 'Ke1 Ra1 kg8 pf7 pg7 ph7',
    moves: 1,
    focus: 'a1',
    note: 'The three pawns block every escape down the board.',
  },
  {
    title: 'The knight’s reach',
    layout: 'Ke1 Nf6 Rd7 kh8',
    moves: 1,
    focus: 'd7',
    note: 'Your knight protects two squares next to their king.',
  },
  {
    title: 'The last train',
    layout: 'Kf6 Qa1 kh7',
    moves: 2,
    focus: 'a1',
    note: 'Pin the king to the edge, then use your own king for cover.',
  },
] as const

function threatens(board: Man[], p: Man, at: number) {
  const dx = (at & 7) - (p.at & 7),
    dy = (at >> 3) - (p.at >> 3)
  const x = Math.abs(dx),
    y = Math.abs(dy)
  if (!x && !y) return false
  if (p.kind === 'p') return x === 1 && dy === (p.white ? 1 : -1)
  if (p.kind === 'n') return x * y === 2
  if (p.kind === 'k') return Math.max(x, y) === 1
  if (x !== y && x && y) return false
  if ((p.kind === 'b' && x !== y) || (p.kind === 'r' && x === y)) return false
  const stride = Math.sign(dx) + 8 * Math.sign(dy)
  for (let i = p.at + stride; i !== at; i += stride) if (board.some((m) => m.at === i)) return false
  return true
}

export function inCheck(board: Man[], white: boolean) {
  const king = board.find((p) => p.kind === 'k' && p.white === white)!
  return board.some((p) => p.white !== white && threatens(board, p, king.at))
}
export function moved(board: Man[], m: Move) {
  return board.filter((p) => p.at !== m.to).map((p) => (p.at === m.from ? { ...p, at: m.to } : p))
}
export function legal(board: Man[], white: boolean) {
  const moves: Move[] = []
  for (const p of board) {
    if (p.white !== white) continue
    for (let to = 0; to < 64; to++) {
      const victim = board.find((m) => m.at === to)
      if (victim && (victim.white === white || victim.kind === 'k')) continue
      if (p.kind === 'p' && !victim) {
        const dir = white ? 8 : -8
        if (
          to !== p.at + dir &&
          !(to === p.at + dir * 2 && p.at >> 3 === (white ? 1 : 6) && !board.some((m) => m.at === p.at + dir))
        )
          continue
      } else if (!threatens(board, p, to)) continue
      const move = { from: p.at, to }
      if (!inCheck(moved(board, move), white)) moves.push(move)
    }
  }
  return moves
}

/** A winning first move has to work against every legal black reply.
 * Stalemate never satisfies the study. Only evaluated when a player
 * attempts a move or asks for help, outside the render loop. */
export function forces(board: Man[], move: Move, limit: number): boolean {
  const after = moved(board, move)
  const replies = legal(after, false)
  if (!replies.length) return inCheck(after, false)
  return (
    limit > 1 &&
    replies.every((r) => {
      const result = moved(after, r)
      return legal(result, true).some((a) => forces(result, a, limit - 1))
    })
  )
}

export class GardenChess {
  index: number
  board: Man[]
  cursor: number
  selected = -1
  played = 0
  time = 0
  previous?: Move
  slide?: Move & { since: number; white: boolean }
  private reply?: Move
  private retry = 0
  won = false
  comment = ''
  hint?: Move
  constructor(index: number) {
    this.index = index
    this.board = position(this.study.layout)
    this.cursor = square(this.study.focus)
  }
  get study() {
    return studies[this.index]
  }
  get left() {
    return this.study.moves - this.played
  }
  get label() {
    const from = this.selected
    const piece = this.board.find((p) => p.at === (from < 0 ? this.cursor : from))
    const name = piece ? names[piece.kind] + ' ' : ''
    return name + (from >= 0 && from !== this.cursor ? notation(from) + ' → ' : '') + notation(this.cursor)
  }
  get choices() {
    return this.selected < 0 ? [] : legal(this.board, true).filter((m) => m.from === this.selected)
  }
  get waiting() {
    return !!(this.slide || this.reply || this.retry)
  }
  private play(m: Move, white: boolean) {
    this.previous = m
    this.slide = { ...m, since: this.time, white }
    this.board = moved(this.board, m)
  }
  tick(dt: number) {
    this.time += dt
    if (this.retry && this.time > this.retry) {
      this.restart()
      return
    }
    if (!this.slide || this.time < this.slide.since + 0.41) return
    if (this.reply) {
      if (this.time < this.slide.since + 0.79) return
      this.play(this.reply, false)
      this.reply = undefined
      this.comment = inCheck(this.board, true) ? 'Check. Protect your king.' : 'Now finish the combination.'
      return
    }
    this.slide = undefined
  }
  restart() {
    Object.assign(this, new GardenChess(this.index))
  }
  assist() {
    if (this.waiting || this.won) return
    this.hint = legal(this.board, true).find((m) => forces(this.board, m, this.left))
    if (!this.hint) return
    this.selected = this.hint.from
    this.cursor = this.hint.to
    this.comment = notation(this.hint.from) + ' → ' + notation(this.hint.to) + '   ·   ' + this.study.note
  }
  walk(dx: number, dy: number) {
    if (this.waiting || this.won) return
    this.cursor = ((this.cursor + dx + 8) & 7) + 8 * (((this.cursor >> 3) + dy + 8) & 7)
  }
  select(to = this.cursor) {
    if (this.waiting || this.won || to < 0 || to >= 64 || !Number.isInteger(to)) return
    this.cursor = to
    if (this.board.some((p) => p.white && p.at === to)) {
      this.hint = undefined
      this.selected = this.selected === to ? -1 : to
      this.comment = this.selected < 0 ? 'Select a white piece.' : 'Choose a lit square.'
      return
    }
    if (this.selected < 0) {
      this.comment = 'Select an ivory piece first.'
      return
    }
    const move = this.choices.find((m) => m.to === to)
    if (!move) {
      this.comment = 'That square is out of reach.'
      return
    }
    const good = forces(this.board, move, this.left)
    this.play(move, true)
    this.hint = undefined
    this.selected = -1
    this.played++
    const replies = legal(this.board, false)
    if (good && !replies.length) {
      this.won = true
      this.comment = 'Șah mat!'
    } else if (good) {
      this.comment = inCheck(this.board, false) ? 'Check!' : 'Blue to move.'
      this.reply = replies[0]
    } else {
      const escape = replies.find((r) => this.board.some((p) => !p.white && p.kind === 'k' && p.at === r.from))
      this.comment = !replies.length
        ? 'Stalemate. The king is not in check.'
        : !inCheck(this.board, false)
          ? 'No forced mate here. Try a different line.'
          : escape
            ? 'The king can escape to ' + notation(escape.to) + '.'
            : 'Blue can reply ' + notation(replies[0].from) + ' → ' + notation(replies[0].to) + '.'
      this.retry = this.time + 1.6
    }
  }
}
