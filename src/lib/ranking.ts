import { useMemo } from 'react'
import type { Item } from './backend'
import type { Who } from './config'
import { dayKey, parseDay } from './dates'
import { useStore } from './store'

/**
 * El ranking no se guarda aparte: se calcula con las partidas mismas.
 * Así nadie puede "cargarse" puntos y todo lo viejo cuenta igual.
 * Regla de oro: lo que cargó uno (una palabra, una pregunta, una carta) no le suma a ese mismo.
 */
export type GameId = 'palabra' | 'trivia' | 'adivina' | 'tateti' | 'flor' | 'quiz' | 'linea' | 'naval' | 'cajitas' | 'ajedrez' | 'basta' | 'ppt' | 'tipeo' | 'pong' | 'dibujo' | 'escape' | 'secreta' | 'quiensoy' | 'teletipo'
export const GAME_NAMES: Record<GameId, string> = {
  palabra: 'Palabra del día', trivia: 'Trivia', adivina: 'Adiviná', tateti: 'Ta-te-tí', flor: 'La flor', quiz: '¿Cuánto me conocés?',
  linea: '4 en línea', naval: 'Batalla naval', cajitas: 'Timbiriche', ajedrez: 'Ajedrez', basta: 'Tutti frutti', ppt: 'Piedra, papel o tijera',
  tipeo: 'Carrera de tipeo', pong: 'Pong', dibujo: 'Dibujá y adiviná', escape: 'Escape room', secreta: 'Palabra secreta a medias', quiensoy: '¿Quién soy?', teletipo: 'Teletipo de dibujos',
}
export type Ev = { who: Who; pts: number; day: string; game: GameId; duel?: boolean }
export type Team = { day: string; game: GameId; pts: number }

const day = (i: Item) => (i.data?.day as string | undefined) ?? dayKey(new Date(i.created_at))

/** Cada juego cuenta sus puntos acá. Los juegos nuevos suman su regla en este mismo lugar. */
export function scoreEvents(items: Iterable<Item>): { evs: Ev[]; team: Team[] } {
  const evs: Ev[] = []
  const team: Team[] = []
  const list = [...items]
  const by = (k: string) => list.filter((i) => i.kind === k)
  // Palabra del día: solo la primera del día ("la única"); 6 intentos → 1 punto, 1 intento → 6
  for (const w of by('wordle')) if (w.data.official && w.data.solved && w.author) evs.push({ who: w.author, pts: 7 - w.data.guesses.length, day: w.data.day, game: 'palabra' })
  // Trivia: cada pregunta se contesta una sola vez; bien = 1 punto (las preguntas que cargaste vos no cuentan)
  for (const a of by('trivans')) if (a.data.right && a.data.counts && a.author) evs.push({ who: a.author, pts: 1, day: day(a), game: 'trivia' })
  // Adiviná: carta del día y desafíos mandados; más pistas usadas, menos puntos
  for (const g of by('guess')) if (g.data.counts && g.data.solved && g.author) evs.push({ who: g.author, pts: g.data.pts ?? 1, day: day(g), game: 'adivina' })
  // Ta-te-tí: ganar 3, empate 1 cada uno
  for (const t of by('ttt')) {
    const d = dayKey(new Date(t.updated_at))
    if (t.data.winner === 'a' || t.data.winner === 'b') evs.push({ who: t.data.winner, pts: 3, day: d, game: 'tateti', duel: true })
    else if (t.data.winner === 'empate') { evs.push({ who: 'a', pts: 1, day: d, game: 'tateti' }); evs.push({ who: 'b', pts: 1, day: d, game: 'tateti' }) }
  }
  // La flor: adivinar la palabra suma los pétalos que quedaron
  for (const h of by('hang')) {
    const w = String(h.data.word).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
    const g = String(h.data.guesses ?? '')
    const misses = [...g].filter((c) => !w.includes(c)).length
    const solved = !h.data.gaveUp && misses < 6 && [...w].every((c) => !/[A-ZÑ]/.test(c) || g.includes(c))
    if (solved) evs.push({ who: h.data.for, pts: 6 - misses, day: dayKey(new Date(h.updated_at)), game: 'flor' })
  }
  // ¿Cuánto me conocés?: cada acierto 1 punto
  const quiz = new Map(by('quiz').map((q) => [q.id, q]))
  for (const a of by('quizans')) { const q = quiz.get(a.data.quiz); if (q && a.author && a.data.choice === q.data.answer) evs.push({ who: a.author, pts: 1, day: day(a), game: 'quiz' }) }
  // Juegos por turnos de la etapa 3: cada partida guarda su ganador
  for (const g of by('match')) {
    const d = dayKey(new Date(g.updated_at))
    if (g.data.winner === 'a' || g.data.winner === 'b') evs.push({ who: g.data.winner, pts: g.data.pts ?? 3, day: d, game: g.data.game, duel: true })
    else if (g.data.winner === 'empate') { evs.push({ who: 'a', pts: 1, day: d, game: g.data.game }); evs.push({ who: 'b', pts: 1, day: d, game: g.data.game }) }
    if (g.data.coop && g.data.done && g.data.teamPts !== 0) team.push({ day: d, game: g.data.game, pts: g.data.teamPts ?? 3 })
  }
  // Escape room: abrir todos los candados suma al equipo (menos pistas, más puntos)
  for (const e of by('escape')) if (e.data.solvedAt) team.push({ day: dayKey(new Date(e.data.solvedAt)), game: 'escape', pts: Math.max(2, 5 - (e.data.hintsUsed ?? 0)) })
  // Puntos de equipo: coincidir en "¿Qué preferís?" y "¿Quién es más probable?"
  for (const k of ['wyr', 'mlt']) {
    const bucket = new Map<string, Item[]>()
    for (const i of by(k)) bucket.set(i.data.q, [...(bucket.get(i.data.q) ?? []), i])
    for (const [, l] of bucket) {
      const a = l.find((x) => x.author === 'a'), b = l.find((x) => x.author === 'b')
      if (a && b && a.data.pick === b.data.pick) team.push({ day: dayKey(new Date(a.created_at > b.created_at ? a.created_at : b.created_at)), game: 'quiz', pts: 1 })
    }
  }
  return { evs, team }
}

export type Period = 'hoy' | 'semana' | 'mes' | 'siempre'
/** Lunes de la semana del día dado */
export function weekStart(d = new Date()) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x }
export function inPeriod(k: string, p: Period, now = new Date()) {
  if (p === 'siempre') return true
  if (p === 'hoy') return k === dayKey(now)
  if (p === 'mes') return k.slice(0, 7) === dayKey(now).slice(0, 7)
  const d = parseDay(k)
  const s = weekStart(now)
  const e = new Date(s); e.setDate(e.getDate() + 7)
  return d >= s && d < e
}
export function totals(evs: Ev[], p: Period, now = new Date()) {
  const t: Record<Who, number> = { a: 0, b: 0 }
  for (const e of evs) if (inPeriod(e.day, p, now)) t[e.who] += e.pts
  return t
}

export function useScores() {
  const { items, version } = useStore()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => scoreEvents(items.values()), [items, version])
}

/** Días en que jugaron los dos algo (lo que más importa). */
export function daysTogether(items: Iterable<Item>) {
  const by = new Map<string, Set<string>>()
  for (const i of items) {
    if (!['wordle', 'trivans', 'guess', 'ttt', 'hang', 'quizans', 'wyr', 'mlt', 'match', 'escape'].includes(i.kind) || !i.author) continue
    const d = dayKey(new Date(i.updated_at ?? i.created_at))
    by.set(d, new Set([...(by.get(d) ?? []), i.author]))
  }
  return [...by.values()].filter((s) => s.size === 2).length
}
