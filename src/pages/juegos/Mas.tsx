import { AnimatePresence, motion } from 'motion/react'
import { Lightbulb, Lock, LockOpen, Plus, Send, Shuffle, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { celebrate, Empty, Modal, useToast } from '../../components/ui'
import { BUILTIN_DECKS, isRight, normAnswer, type Card } from '../../lib/adivina'
import type { Who } from '../../lib/config'
import { useCalmMotion } from '../../lib/motion'
import { useItems, usePeople, useStore } from '../../lib/store'
import { MatchHead, useMatch } from './match'

const pickOne = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const ALL_CARDS = BUILTIN_DECKS.flatMap((d) => d.cards)

/* ---------- Tutti frutti (Basta) ---------- */
type Basta = { letter: string; cats: string[]; answers: Partial<Record<Who, Record<string, string>>>; nulls: Partial<Record<Who, string[]>> }
const LETTERS = 'ABCDEFGHIJLMNOPRSTUV'
const DEFAULT_CATS = ['Nombre', 'Animal', 'Color', 'Comida', 'País o ciudad', 'Cosa', 'Canción o banda', 'Algo nuestro']
const ok = (s: string | undefined, l: string) => !!s && normAnswer(s).toUpperCase().startsWith(l)
function bastaScore(st: Basta) {
  const t = { a: 0, b: 0 }
  for (const c of st.cats) {
    const va = ok(st.answers.a?.[c], st.letter) && !st.nulls.b?.includes(c)
    const vb = ok(st.answers.b?.[c], st.letter) && !st.nulls.a?.includes(c)
    if (va && vb) { const same = normAnswer(st.answers.a![c]) === normAnswer(st.answers.b![c]); t.a += same ? 5 : 10; t.b += same ? 5 : 10 }
    else if (va) t.a += 20
    else if (vb) t.b += 20
  }
  return t
}
export function Basta() {
  const g = useMatch<Basta>('basta')
  const { P } = usePeople()
  const { cur, me, other } = g
  const [cats, setCats] = useState(DEFAULT_CATS.slice(0, 6))
  const [custom, setCustom] = useState('')
  const [mine, setMine] = useState<Record<string, string>>({})
  const st = cur?.data.state
  const sent = !!st?.answers[me]
  const both = !!st?.answers.a && !!st?.answers.b
  const score = st ? bastaScore(st) : { a: 0, b: 0 }
  const finish = (s: Basta) => { const t = bastaScore(s); return s.answers.a && s.answers.b ? (t.a === t.b ? 'empate' : t.a > t.b ? 'a' : 'b') : undefined }
  const submit = () => { if (!cur || !st) return; const s = { ...st, answers: { ...st.answers, [me]: mine } }; g.save(cur, { state: s, turn: other, winner: finish(s) as Who | 'empate' | undefined, pts: 3 }); setMine({}) }
  const toggleNull = (c: string) => { if (!cur || !st) return; const n = st.nulls[me] ?? []; const s = { ...st, nulls: { ...st.nulls, [me]: n.includes(c) ? n.filter((x) => x !== c) : [...n, c] } }; g.save(cur, { state: s, winner: finish(s) as Who | 'empate' | undefined }) }
  return (
    <MatchHead game={g} onNew={() => g.start({ letter: pickOne([...LETTERS]), cats, answers: {}, nulls: {} })} status={st && !both ? (sent ? `Esperando las respuestas de ${P[other].name}…` : `Letra ${st.letter}: completá lo que puedas`) : undefined}>
      {!cur || g.over && !both ? (
        <div className="card stack-m">
          <p>Elijan las categorías. Sale una letra al azar y cada uno completa cuando puede.</p>
          <div className="chips">{[...new Set([...DEFAULT_CATS, ...cats])].map((c) => <button key={c} className={`chip ${cats.includes(c) ? 'on' : ''}`} onClick={() => setCats(cats.includes(c) ? cats.filter((x) => x !== c) : [...cats, c])}>{c}</button>)}</div>
          <form className="row gap-s" onSubmit={(e) => { e.preventDefault(); if (custom.trim()) { setCats([...cats, custom.trim()]); setCustom('') } }}><input className="input grow" placeholder="Otra categoría" value={custom} onChange={(e) => setCustom(e.target.value)} /><button className="btn ghost small">Sumar</button></form>
        </div>
      ) : st && (
        <>
          <p className="center display basta-letter">{st.letter}</p>
          {!sent ? (
            <div className="card stack-s">
              {st.cats.map((c) => <label key={c} className="basta-row"><span className="small strong">{c}</span><input className="input" value={mine[c] ?? ''} onChange={(e) => setMine({ ...mine, [c]: e.target.value })} placeholder={`${st.letter}…`} /></label>)}
              <button className="btn primary" onClick={submit}>¡Basta para mí!</button>
            </div>
          ) : both ? (
            <div className="card stack-s">
              <div className="basta-table">
                <b className="small">Categoría</b><b className="small">{P[me].name}</b><b className="small">{P[other].name}</b>
                {st.cats.map((c) => {
                  const m = st.answers[me]?.[c], o = st.answers[other]?.[c]
                  const mNull = st.nulls[other]?.includes(c), oNull = st.nulls[me]?.includes(c)
                  return [
                    <span key={c + 'c'} className="small muted">{c}</span>,
                    <span key={c + 'm'} className={!ok(m, st.letter) || mNull ? 'basta-bad' : ''}>{m || '—'}</span>,
                    <button key={c + 'o'} className={`basta-ans ${!ok(o, st.letter) || oNull ? 'basta-bad' : ''}`} onClick={() => toggleNull(c)} title="Tocá para anular o des-anular">{o || '—'}</button>,
                  ]
                })}
              </div>
              <p className="center strong">{P[me].name} {score[me]} · {P[other].name} {score[other]}</p>
              <p className="small muted">10 si es distinta, 5 si coinciden, 20 si el otro no puso nada. Si una respuesta de {P[other].name} no vale, tocala para anularla.</p>
            </div>
          ) : <Empty art={{ lottie: '1f4e6' }}>Listo, mandaste tus respuestas. Cuando {P[other].name} complete, se comparan.</Empty>}
        </>
      )}
    </MatchHead>
  )
}

/* ---------- Carrera de tipeo ---------- */
type Tipeo = { phrase: string; res: Partial<Record<Who, { ms: number; errors: number }>> }
const PHRASES = [
  'Ojalá que llueva café en el campo y que nos toque mirar la lluvia juntos.',
  'Te elegiría en todas las vidas, incluso en la que somos dos gatos.',
  'Un mate, una manta y vos del otro lado de la pantalla.',
  'La distancia es solo un número cuando la llamada dura hasta las tres.',
  'Prometo regar las plantas y no olvidarme de vos ni un solo día.',
  'Hoy el cielo estaba lindo y pensé que te tenía que contar.',
  'Si tuviera que guardar un momento en un frasco, elegiría tu risa.',
  'Somos un equipo raro, pero el mejor equipo que conozco.',
]
export function Tipeo() {
  const g = useMatch<Tipeo>('tipeo')
  const { P } = usePeople()
  const { cur, me, other } = g
  const [text, setText] = useState('')
  const [t0, setT0] = useState<number | null>(null)
  const [errs, setErrs] = useState(0)
  const st = cur?.data.state
  const mine = st?.res[me], theirs = st?.res[other]
  const type = (v: string) => {
    if (!st || mine) return
    if (t0 === null) setT0(performance.now())
    if (v.length > text.length && v[v.length - 1] !== st.phrase[v.length - 1]) setErrs((e) => e + 1)
    setText(v)
    if (v === st.phrase && cur) {
      const ms = Math.round(performance.now() - (t0 ?? performance.now()))
      const res = { ...st.res, [me]: { ms, errors: errs } }
      const both = res.a && res.b
      g.save(cur, { state: { ...st, res }, turn: other, winner: both ? (res.a!.ms === res.b!.ms ? 'empate' : res.a!.ms < res.b!.ms ? 'a' : 'b') : undefined, pts: 2 })
    }
  }
  return (
    <MatchHead game={g} onNew={() => { setText(''); setT0(null); setErrs(0); g.start({ phrase: pickOne(PHRASES), res: {} }) }} status={st && !g.over ? (mine ? `Hiciste ${(mine.ms / 1000).toFixed(1)} s. Esperando a ${P[other].name}…` : 'Escribí la frase tal cual. El reloj arranca con la primera letra.') : undefined}>
      {st ? (
        <div className="card stack-m">
          <p className="tipeo-phrase">{[...st.phrase].map((c, i) => <span key={i} className={i < text.length ? (text[i] === c ? 'ok' : 'bad') : ''}>{c}</span>)}</p>
          {!mine && <textarea className="input" rows={3} value={text} onChange={(e) => type(e.target.value)} autoFocus spellCheck={false} />}
          {(mine || theirs) && (
            <div className="row gap-m center-x">
              {([me, other] as Who[]).map((w) => <span key={w} className="small">{P[w].name}: <b>{st.res[w] ? `${(st.res[w]!.ms / 1000).toFixed(1)} s` : '…'}</b>{st.res[w] ? ` · ${st.res[w]!.errors} errores` : ''}</span>)}
            </div>
          )}
        </div>
      ) : <Empty art={{ lottie: '1f4ac' }}>La misma frase para los dos. Gana quien la escribe más rápido, cada uno cuando pueda.</Empty>}
    </MatchHead>
  )
}

/* ---------- Palabra secreta a medias (cooperativo) ---------- */
type Secreta = { card: Card; guesses: { who: Who; text: string }[]; msgs: { who: Who; text: string }[]; solved?: boolean }
export function Secreta() {
  const g = useMatch<Secreta>('secreta')
  const { P } = usePeople()
  const { cur, me, other } = g
  const st = cur?.data.state
  const [msg, setMsg] = useState('')
  const [guess, setGuess] = useState('')
  const myClues = st ? st.card.clues.filter((_, i) => (me === 'a' ? i % 2 === 0 : i % 2 === 1)) : []
  const say = () => { if (!cur || !st || !msg.trim()) return; g.save(cur, { state: { ...st, msgs: [...st.msgs, { who: me, text: msg.trim() }] } }); setMsg('') }
  const tryIt = () => {
    if (!cur || !st || !guess.trim()) return
    const solved = isRight(guess, st.card)
    g.save(cur, { state: { ...st, guesses: [...st.guesses, { who: me, text: guess.trim() }], solved }, done: solved || st.guesses.length + 1 >= 6, teamPts: solved ? 3 : 0 })
    setGuess('')
  }
  return (
    <MatchHead game={g} onNew={() => g.start({ card: pickOne(ALL_CARDS), guesses: [], msgs: [] }, { coop: true })} status={st ? (st.solved ? `¡La sacaron! Era “${st.card.answer}”` : g.over ? `Era “${st.card.answer}”` : 'Juegan juntos: cada uno tiene la mitad de las pistas') : undefined}>
      {st ? (
        <div className="stack-m">
          <div className="card stack-s">
            <p className="eyebrow">Tus pistas (las de {P[other].name} son otras)</p>
            {myClues.map((c, i) => <p key={i} className="adv-clue"><Lightbulb size={14} /> {c}</p>)}
          </div>
          <div className="card stack-s secreta-chat">
            {st.msgs.length === 0 && <p className="small muted">Cuéntense sus pistas acá, como quieran.</p>}
            {st.msgs.map((m, i) => <p key={i} className={`chat-b ${m.who === me ? 'me' : ''}`}><b className="small">{P[m.who].name}</b> {m.text}</p>)}
            {!g.over && <form className="row gap-s" onSubmit={(e) => { e.preventDefault(); say() }}><input className="input grow" placeholder="Escribile…" value={msg} onChange={(e) => setMsg(e.target.value)} /><button className="btn ghost small" disabled={!msg.trim()}><Send size={14} /></button></form>}
          </div>
          {st.guesses.length > 0 && <p className="small muted">Intentos: {st.guesses.map((x) => `${x.text} (${P[x.who].name})`).join(', ')} · quedan {Math.max(0, 6 - st.guesses.length)}</p>}
          {!g.over && <form className="row gap-s" onSubmit={(e) => { e.preventDefault(); tryIt() }}><input className="input grow" placeholder="¿Qué es?" value={guess} onChange={(e) => setGuess(e.target.value)} /><button className="btn primary" disabled={!guess.trim()}>Probar</button></form>}
        </div>
      ) : <Empty art={{ lottie: '1fac2' }}>Una palabra secreta, cuatro pistas: dos las ve cada uno. Tienen que charlarlo para sacarla. Suma puntos de equipo.</Empty>}
    </MatchHead>
  )
}

/* ---------- ¿Quién soy? (preguntas de sí o no) ---------- */
type QuienSoy = { card: Card; chooser: Who; qa: { q: string; a?: 'si' | 'no' | 'masomenos' }[]; guesses: string[] }
export function QuienSoy() {
  const g = useMatch<QuienSoy>('quiensoy')
  const { P } = usePeople()
  const { cur, me, other } = g
  const st = cur?.data.state
  const [q, setQ] = useState('')
  const [guess, setGuess] = useState('')
  const chooser = st?.chooser === me
  const pending = st?.qa.at(-1)?.a === undefined && !!st?.qa.length
  const ask = () => { if (!cur || !st || !q.trim()) return; g.save(cur, { state: { ...st, qa: [...st.qa, { q: q.trim() }] }, turn: st.chooser }); setQ('') }
  const answer = (a: 'si' | 'no' | 'masomenos') => { if (!cur || !st) return; const qa = [...st.qa]; qa[qa.length - 1] = { ...qa[qa.length - 1], a }; g.save(cur, { state: { ...st, qa }, turn: other }) }
  const tryIt = () => {
    if (!cur || !st || !guess.trim()) return
    const right = isRight(guess, st.card)
    const guesses = [...st.guesses, guess.trim()]
    g.save(cur, { state: { ...st, guesses }, winner: right ? me : guesses.length >= 3 || st.qa.length >= 20 ? st.chooser : undefined, pts: 3 })
    setGuess('')
  }
  const mine = useMemo(() => pickOne(ALL_CARDS), [])
  return (
    <MatchHead game={g} onNew={() => g.start({ card: mine, chooser: g.me, qa: [], guesses: [] }, { turn: g.other })} status={st && !g.over ? (chooser ? `Sos “${st.card.answer}”. ${pending ? 'Te hicieron una pregunta.' : `Esperando la pregunta de ${P[other].name}.`}` : pending ? `Esperando la respuesta de ${P[other].name}` : 'Preguntá algo de sí o no, o arriesgá') : undefined}>
      {st ? (
        <div className="stack-m">
          <div className="card stack-xs">
            {st.qa.length === 0 && <p className="small muted">Hasta 20 preguntas de sí o no, y 3 intentos para adivinar.</p>}
            {st.qa.map((x, i) => <div key={i} className="bucket-item small"><span className="grow">{i + 1}. {x.q}</span><span className="tag">{x.a === 'si' ? 'Sí' : x.a === 'no' ? 'No' : x.a ? 'Más o menos' : '…'}</span></div>)}
          </div>
          {chooser && pending && !g.over && <div className="row gap-s center-x">{(['si', 'no', 'masomenos'] as const).map((a) => <button key={a} className="btn ghost" onClick={() => answer(a)}>{a === 'si' ? 'Sí' : a === 'no' ? 'No' : 'Más o menos'}</button>)}</div>}
          {!chooser && !pending && !g.over && (
            <>
              <form className="row gap-s" onSubmit={(e) => { e.preventDefault(); ask() }}><input className="input grow" placeholder="¿Es un animal?" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn ghost" disabled={!q.trim()}>Preguntar</button></form>
              <form className="row gap-s" onSubmit={(e) => { e.preventDefault(); tryIt() }}><input className="input grow" placeholder="¿Quién o qué es?" value={guess} onChange={(e) => setGuess(e.target.value)} /><button className="btn primary" disabled={!guess.trim()}>Arriesgar</button></form>
            </>
          )}
          {g.over && <p className="center strong">Era “{st.card.answer}”</p>}
          {st.guesses.length > 0 && <p className="small muted">Intentos: {st.guesses.join(', ')}</p>}
        </div>
      ) : <Empty art={{ lottie: '1f914' }}>Uno es una carta secreta (sale al azar de los mazos de Adiviná). El otro pregunta cosas de sí o no hasta adivinarla.</Empty>}
    </MatchHead>
  )
}

/* ---------- Conexión: ¿qué tienen en común? ---------- */
const CONNECT: { items: string[]; link: string; keys: string[] }[] = [
  { items: ['Mercurio', 'Venus', 'Marte', 'Saturno'], link: 'Planetas', keys: ['planeta'] },
  { items: ['Kempes', 'Maradona', 'Messi', 'Di María'], link: 'Campeones del mundo con Argentina', keys: ['campeon', 'mundial', 'seleccion'] },
  { items: ['Rubí', 'Esmeralda', 'Zafiro', 'Diamante'], link: 'Piedras preciosas', keys: ['piedra', 'gema', 'joya'] },
  { items: ['Woody', 'Buzz', 'Jessie', 'Rex'], link: 'Personajes de Toy Story', keys: ['toy story'] },
  { items: ['Tango', 'Cumbia', 'Salsa', 'Vals'], link: 'Bailes', keys: ['baile', 'danza', 'ritmo'] },
  { items: ['Gryffindor', 'Slytherin', 'Ravenclaw', 'Hufflepuff'], link: 'Casas de Hogwarts', keys: ['hogwarts', 'harry', 'casas'] },
  { items: ['Do', 'Re', 'Mi', 'Sol'], link: 'Notas musicales', keys: ['nota'] },
  { items: ['Aries', 'Tauro', 'Leo', 'Piscis'], link: 'Signos del zodíaco', keys: ['signo', 'zodiaco', 'horoscopo'] },
  { items: ['Pikachu', 'Charmander', 'Bulbasaur', 'Squirtle'], link: 'Pokémon', keys: ['pokemon'] },
  { items: ['Rosario', 'Córdoba', 'Mendoza', 'Salta'], link: 'Ciudades argentinas', keys: ['ciudad', 'argentin', 'provincia'] },
  { items: ['Jirafa', 'Cebra', 'León', 'Elefante'], link: 'Animales de la sabana africana', keys: ['sabana', 'africa', 'safari'] },
  { items: ['Nilo', 'Amazonas', 'Paraná', 'Danubio'], link: 'Ríos', keys: ['rio'] },
  { items: ['Monopoly', 'Uno', 'Jenga', 'Ajedrez'], link: 'Juegos de mesa', keys: ['juego'] },
  { items: ['Sushi', 'Ramen', 'Tempura', 'Mochi'], link: 'Comida japonesa', keys: ['japon'] },
  { items: ['Cerati', 'Spinetta', 'Charly', 'Fito'], link: 'Músicos del rock argentino', keys: ['rock', 'music', 'cantante'] },
]
export function Conexion() {
  const [i, setI] = useState(() => Math.floor(Math.random() * CONNECT.length))
  const [text, setText] = useState('')
  const [res, setRes] = useState<'ok' | 'no' | null>(null)
  const p = CONNECT[i % CONNECT.length]
  const check = () => { const n = normAnswer(text); setRes(p.keys.some((k) => n.includes(k)) || normAnswer(p.link) === n ? 'ok' : 'no') }
  return (
    <div className="stack-l">
      <span className="tag off" style={{ alignSelf: 'flex-start' }}>Práctica</span>
      <div className="conn-grid">{p.items.map((x) => <motion.span key={x + i} className="card conn-item" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>{x}</motion.span>)}</div>
      {res === 'ok' ? <p className="center strong">¡Sí! {p.link}.</p> : res === 'no' ? <p className="center muted">Mmm, no. ¿Otra idea?</p> : null}
      <form className="row gap-s" onSubmit={(e) => { e.preventDefault(); check() }}><input className="input grow" placeholder="¿Qué tienen en común?" value={text} onChange={(e) => { setText(e.target.value); setRes(null) }} /><button className="btn primary" disabled={!text.trim()}>Probar</button></form>
      <div className="row gap-s center-x">
        <button className="btn ghost small" onClick={() => setRes('ok')}>Ver la respuesta</button>
        <button className="btn ghost small" onClick={() => { setI(i + 1); setText(''); setRes(null) }}><Shuffle size={14} /> Otra</button>
      </div>
    </div>
  )
}

/* ---------- ¿Quién lo dijo? (con lo que escribieron en la web) ---------- */
export function QuienLoDijo() {
  const { me } = useStore()
  const { P } = usePeople()
  const words = useItems<{ word: string; meaning: string }>('word')
  const loves = useItems<{ text: string }>('love')
  const answers = useItems<{ q: string; text: string }>('answer')
  const pool = useMemo(() => [
    ...loves.map((l) => ({ id: l.id, who: l.author, text: l.data.text, ctx: 'Algo que ama del otro' })),
    ...answers.map((a) => ({ id: a.id, who: a.author, text: a.data.text, ctx: a.data.q })),
    ...words.map((w) => ({ id: w.id, who: w.author, text: `${w.data.word}: ${w.data.meaning}`, ctx: 'Del diccionario de los dos' })),
  ].filter((x) => x.who && x.text && x.text.trim().length >= 4), [loves, answers, words])
  const [i, setI] = useState(() => Math.floor(Math.random() * 1000))
  const [pickd, setPickd] = useState<Who | null>(null)
  const [hits, setHits] = useState(0)
  if (pool.length < 3) return <Empty art={{ lottie: '1f914' }}>Cuando escriban más cosas (respuestas del día, lo que aman del otro, el diccionario), este juego se arma solo.</Empty>
  const cur = pool[i % pool.length]
  return (
    <div className="stack-l">
      <span className="tag off" style={{ alignSelf: 'flex-start' }}>Práctica</span>
      <div className="card stack-m center">
        <p className="eyebrow">{cur.ctx}</p>
        <p className="display quien-text">“{cur.text}”</p>
        <div className="row gap-s center-x">
          {(['a', 'b'] as Who[]).map((w) => <button key={w} className={`btn ${pickd ? (w === cur.who ? 'primary' : 'ghost') : 'ghost'}`} disabled={!!pickd} onClick={() => { setPickd(w); if (w === cur.who) setHits(hits + 1) }}>{w === me ? 'Yo' : P[w].name}</button>)}
        </div>
        {pickd && <><p>{pickd === cur.who ? '¡Sí!' : `No: lo dijo ${P[cur.who!].name}.`}</p><button className="btn ghost small" onClick={() => { setI(i + 1 + Math.floor(Math.random() * 3)); setPickd(null) }}>Otra</button></>}
      </div>
      {hits > 0 && <p className="small muted center">{hits} bien en esta tanda</p>}
    </div>
  )
}

/* ---------- Escape room de nosotros ---------- */
type EscapeLock = { q: string; a: string; hint?: string }
type Escape = { to: Who; title: string; intro: string; prize: string; locks: EscapeLock[]; opened: number; hintsUsed?: number; solvedAt?: string }
export function EscapeRoom() {
  const { me, update } = useStore()
  const { other, P } = usePeople()
  const toast = useToast()
  const calm = useCalmMotion()
  const rooms = useItems<Escape>('escape')
  const forMe = rooms.filter((r) => r.data.to === me)
  const mine = rooms.filter((r) => r.author === me)
  const [play, setPlay] = useState<string | null>(null)
  const [make, setMake] = useState(false)
  const [text, setText] = useState('')
  const [hint, setHint] = useState(false)
  const [wrong, setWrong] = useState(0)
  const room = rooms.find((r) => r.id === play)
  useEffect(() => { setText(''); setHint(false); setWrong(0) }, [play, room?.data.opened])
  if (room) {
    const lock = room.data.locks[room.data.opened]
    const tryIt = () => {
      if (!lock) return
      const right = isRight(text, { id: 'x', answer: lock.a, clues: [] })
      if (!right) { setWrong(wrong + 1); return }
      const opened = room.data.opened + 1
      const done = opened >= room.data.locks.length
      update<Escape>(room.id, { ...room.data, opened, hintsUsed: (room.data.hintsUsed ?? 0) + (hint ? 1 : 0), solvedAt: done ? new Date().toISOString() : undefined })
      if (done) { celebrate(calm); toast({ text: '¡Salieron! Era un escape de los dos', art: { lottie: '1f973' } }) }
    }
    return (
      <div className="stack-l">
        <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setPlay(null)}>← Salas</button>
        <div className="card stack-m escape-room">
          <h2 className="display">{room.data.title}</h2>
          {room.data.opened === 0 && <p className="muted">{room.data.intro}</p>}
          <div className="escape-locks">{room.data.locks.map((_, i) => <span key={i} className={i < room.data.opened ? 'open' : ''}>{i < room.data.opened ? <LockOpen size={18} /> : <Lock size={18} />}</span>)}</div>
          <AnimatePresence mode="wait">
            {lock ? (
              <motion.div key={room.data.opened} className="stack-m" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <p className="display escape-q">{lock.q}</p>
                {hint && lock.hint && <p className="adv-clue"><Lightbulb size={14} /> {lock.hint}</p>}
                <form className="row gap-s" onSubmit={(e) => { e.preventDefault(); tryIt() }}><input className="input grow" value={text} onChange={(e) => setText(e.target.value)} placeholder="La clave" /><button className="btn primary" disabled={!text.trim()}>Abrir</button></form>
                {wrong > 0 && <p className="small muted">El candado no cede. Probá de otra forma{lock.hint && !hint ? ' o pedí la pista' : ''}.</p>}
                {lock.hint && !hint && <button className="btn ghost small" onClick={() => setHint(true)}>Ver pista</button>}
              </motion.div>
            ) : (
              <motion.div key="end" className="stack-m center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <p className="eyebrow">Abriste todos los candados</p>
                <p className="display escape-q">{room.data.prize}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    )
  }
  return (
    <div className="stack-l">
      <div className="row between wrap gap-m">
        <p className="muted grow">Uno arma una sala con candados que se abren con cosas de ustedes. El otro la resuelve. Al final hay un premio.</p>
        <button className="btn primary" onClick={() => setMake(true)}><Plus size={15} /> Armar una sala</button>
      </div>
      {forMe.length ? forMe.slice().reverse().map((r) => (
        <button key={r.id} className="card adv-chal" onClick={() => setPlay(r.id)}><span className="grow"><b>{r.data.title}</b><span className="small muted"> · de {P[r.author!].name} · {r.data.opened}/{r.data.locks.length} candados</span></span>{r.data.solvedAt ? <span className="tag">Resuelta</span> : <span className="tag">Jugar</span>}</button>
      )) : <Empty art={{ img: 'old_key' }}>Cuando {P[other].name} te arme una sala, aparece acá.</Empty>}
      {mine.length > 0 && <section className="stack-s"><h3 className="section-t">Las que armaste</h3>{mine.map((r) => <div key={r.id} className="bucket-item small"><span className="grow">{r.data.title}</span><span className="muted">{r.data.solvedAt ? 'Resuelta' : `${r.data.opened}/${r.data.locks.length}`}</span></div>)}</section>}
      <MakeRoom open={make} onClose={() => setMake(false)} />
    </div>
  )
}
function MakeRoom({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { add } = useStore()
  const { other, P } = usePeople()
  const [title, setTitle] = useState('')
  const [intro, setIntro] = useState('')
  const [prize, setPrize] = useState('')
  const [locks, setLocks] = useState<EscapeLock[]>([{ q: '', a: '' }, { q: '', a: '' }, { q: '', a: '' }])
  const valid = locks.filter((l) => l.q.trim() && l.a.trim())
  const set = (i: number, p: Partial<EscapeLock>) => setLocks(locks.map((l, j) => (j === i ? { ...l, ...p } : l)))
  return (
    <Modal open={open} onClose={onClose} label="Armar una sala" wide>
      <h2 className="display">Una sala para {P[other].name}</h2>
      <div className="stack-m mt-m">
        <input className="input" placeholder="Nombre: “El cofre de nuestro primer mes”" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea className="input" rows={2} placeholder="La historia para arrancar (opcional)" value={intro} onChange={(e) => setIntro(e.target.value)} />
        {locks.map((l, i) => (
          <div key={i} className="card stack-s">
            <div className="row gap-s"><b className="grow">Candado {i + 1}</b><button className="icon-btn" onClick={() => setLocks(locks.filter((_, j) => j !== i))} aria-label="Sacar"><Trash2 size={14} /></button></div>
            <input className="input" placeholder="La pregunta: “¿En qué fecha nos conocimos?”" value={l.q} onChange={(e) => set(i, { q: e.target.value })} />
            <div className="row gap-s wrap"><input className="input grow" placeholder="La clave" value={l.a} onChange={(e) => set(i, { a: e.target.value })} /><input className="input grow" placeholder="Pista (opcional)" value={l.hint ?? ''} onChange={(e) => set(i, { hint: e.target.value || undefined })} /></div>
          </div>
        ))}
        <button className="btn ghost" onClick={() => setLocks([...locks, { q: '', a: '' }])}><Plus size={15} /> Otro candado</button>
        <textarea className="input" rows={2} placeholder="El premio al final: un mensaje, un plan, una promesa…" value={prize} onChange={(e) => setPrize(e.target.value)} />
        <button className="btn primary" disabled={!title.trim() || !valid.length || !prize.trim()} onClick={async () => {
          await add<Escape>('escape', { to: other, title: title.trim(), intro: intro.trim(), prize: prize.trim(), locks: valid.map((l) => ({ q: l.q.trim(), a: l.a.trim(), hint: l.hint?.trim() || undefined })), opened: 0 })
          setTitle(''); setIntro(''); setPrize(''); setLocks([{ q: '', a: '' }, { q: '', a: '' }, { q: '', a: '' }]); onClose()
        }}>Mandar la sala</button>
        <p className="small muted">Las claves no distinguen mayúsculas ni tildes, y aceptan un error de tipeo chiquito.</p>
      </div>
    </Modal>
  )
}

