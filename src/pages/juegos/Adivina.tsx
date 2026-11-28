import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Lightbulb, Plus, Send, Shuffle, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { celebrate, Empty, Modal, useToast } from '../../components/ui'
import { BUILTIN_DECKS, initials, isRight, type Card, type Deck } from '../../lib/adivina'
import type { Who } from '../../lib/config'
import { dayKey } from '../../lib/dates'
import { useCalmMotion } from '../../lib/motion'
import { useItems, usePeople, useStore } from '../../lib/store'
import { hashStr, shuffled } from '../../lib/trivia'

/**
 * Motor "Adiviná": un solo juego, muchos temas (mazos) y muchas formas de jugar.
 * Suman al ranking la carta del día y los desafíos que te manda el otro; lo demás es práctica.
 */
type Guess = { deck: string; card: string; answer: string; mode: Mode; solved: boolean; used: number; pts: number; counts: boolean; day: string; chal?: string }
type Chal = { to: Who; card: Card; deckName: string; mode: Mode }
type StoredDeck = { name: string; emoji: string; cards: Card[] }
type Mode = 'pistas' | 'emojis' | 'iniciales' | 'foto' | 'cancion' | 'intruso' | 'masomenos' | 'ordenar' | 'dia' | 'mandar'
const MODES: { id: Mode; title: string; sub: string; needs?: 'year' | 'emoji' | 'wiki' | 'song' }[] = [
  { id: 'pistas', title: 'Pistas que se destapan', sub: 'Arranca la más difícil; cada pista nueva vale menos.' },
  { id: 'emojis', title: 'En emojis', sub: 'La respuesta contada solo con emojis.', needs: 'emoji' },
  { id: 'iniciales', title: 'Iniciales', sub: 'Solo las iniciales y cuántas letras tiene.' },
  { id: 'foto', title: 'Foto pixelada', sub: 'Arranca en cuadraditos y se va aclarando.', needs: 'wiki' },
  { id: 'cancion', title: 'Canción', sub: 'Un segundo, dos, cinco… ¿quién canta?', needs: 'song' },
  { id: 'intruso', title: 'El intruso', sub: 'Cuatro cartas: una no es de este mazo.' },
  { id: 'masomenos', title: '¿Antes o después?', sub: '¿Cuál salió primero?', needs: 'year' },
  { id: 'ordenar', title: 'Ordenar en el tiempo', sub: 'Cuatro cartas, de la más vieja a la más nueva.', needs: 'year' },
]

export function useDecks(): Deck[] {
  const custom = useItems<StoredDeck>('deck')
  return useMemo(() => [...custom.map((c) => ({ id: c.id, name: c.data.name, emoji: c.data.emoji, cards: c.data.cards, author: c.author ?? undefined })), ...BUILTIN_DECKS], [custom])
}
const ALL_BUILTIN = BUILTIN_DECKS.flatMap((d) => d.cards.map((c) => ({ deck: d, card: c })))
export const cardOfDay = (k = dayKey()) => ALL_BUILTIN[Math.floor(hashStr('carta' + k) * ALL_BUILTIN.length)]
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

export function useTodayCard() {
  const { me } = useStore()
  const all = useItems<Guess>('guess')
  const today = dayKey()
  return { mine: all.find((g) => g.author === me && g.data.mode === 'dia' && g.data.day === today), all }
}

export function Adivina() {
  const { me } = useStore()
  const { other, P } = usePeople()
  const decks = useDecks()
  const chals = useItems<Chal>('guesschal')
  const { mine: todayMine, all: guesses } = useTodayCard()
  const [view, setView] = useState<{ mode: Mode; deck?: string; chal?: string } | null>(null)
  const [deckId, setDeckId] = useState(decks[0]?.id)
  const [editing, setEditing] = useState<Deck | 'new' | null>(null)
  const forMe = chals.filter((c) => c.data.to === me && !guesses.some((g) => g.data.chal === c.id && g.author === me))
  const sent = chals.filter((c) => c.author === me).slice(-5).reverse()
  const today = cardOfDay()
  const theirToday = guesses.find((g) => g.author === other && g.data.mode === 'dia' && g.data.day === dayKey())
  const deck = decks.find((d) => d.id === deckId) ?? decks[0]

  if (view) {
    const back = () => setView(null)
    if (view.mode === 'dia') return <Round key="dia" deck={today.deck} card={today.card} mode="dia" counts onBack={back} />
    if (view.chal) {
      const c = chals.find((x) => x.id === view.chal)
      if (c) return <Round key={c.id} deck={{ id: 'chal', name: c.data.deckName, emoji: '💌', cards: [c.data.card] }} card={c.data.card} mode={c.data.mode} counts chal={c.id} onBack={back} />
    }
    const dk = decks.find((d) => d.id === view.deck) ?? deck
    if (view.mode === 'mandar') return <SendChallenge decks={decks} onBack={back} />
    if (view.mode === 'intruso') return <Intruder deck={dk} decks={decks} onBack={back} />
    if (view.mode === 'masomenos') return <Before deck={dk} onBack={back} />
    if (view.mode === 'ordenar') return <Order deck={dk} onBack={back} />
    return <FreePlay deck={dk} mode={view.mode} onBack={back} />
  }
  const has = (n?: string) => !n || deck?.cards.filter((c) => c[n as 'year' | 'emoji' | 'wiki' | 'song']).length >= (n === 'year' ? 4 : 1)
  return (
    <div className="stack-l">
      <div className="card adv-day">
        <div className="grow stack-s">
          <p className="eyebrow">Carta del día · la misma para los dos · suma al ranking</p>
          <h3 className="display">{today.deck.emoji} {today.deck.name}</h3>
          <p className="small muted">
            {todayMine ? (todayMine.data.solved ? `La sacaste con ${todayMine.data.used} pista${todayMine.data.used === 1 ? '' : 's'}: +${todayMine.data.pts}.` : 'Hoy no salió. Mañana hay otra.') : 'Todavía no la jugaste.'}
            {todayMine && theirToday ? ` ${P[other].name}: ${theirToday.data.solved ? `con ${theirToday.data.used} pistas` : 'no le salió'}.` : ''}
          </p>
        </div>
        <button className="btn primary" onClick={() => setView({ mode: 'dia' })}>{todayMine ? 'Ver' : 'Jugar'}</button>
      </div>
      {forMe.length > 0 && (
        <section className="stack-s">
          <h3 className="section-t">Desafíos que te mandó {P[other].name}</h3>
          {forMe.map((c) => <button key={c.id} className="card adv-chal" onClick={() => setView({ mode: c.data.mode, chal: c.id })}><span className="grow"><b>{c.data.deckName}</b><span className="small muted"> · {MODES.find((m) => m.id === c.data.mode)?.title ?? 'Pistas'}</span></span><span className="tag">Suma</span></button>)}
        </section>
      )}
      <section className="stack-m">
        <div className="row between wrap gap-s">
          <h3 className="section-t">Elegí un mazo</h3>
          <button className="btn ghost small" onClick={() => setEditing('new')}><Plus size={14} /> Armar un mazo</button>
        </div>
        <div className="chips">
          {decks.map((d) => <button key={d.id} className={`chip ${deck?.id === d.id ? 'on' : ''}`} onClick={() => setDeckId(d.id)}>{d.emoji} {d.name}</button>)}
        </div>
        {deck?.author === me && <button className="btn ghost small" onClick={() => setEditing(deck)}>Editar “{deck.name}”</button>}
      </section>
      <section className="stack-s">
        <h3 className="section-t">¿Cómo jugamos? <span className="small muted">(práctica, no suma)</span></h3>
        <div className="act-grid">
          {MODES.filter((m) => has(m.needs)).map((m) => (
            <button key={m.id} className="act" onClick={() => setView({ mode: m.id, deck: deck?.id })}><span><b>{m.title}</b><span className="small muted">{m.sub}</span></span></button>
          ))}
          <button className="act path-compania" onClick={() => setView({ mode: 'mandar' })}><span><b>Te lo mando</b><span className="small muted">Elegí una carta (o inventá una) y mandásela a {P[other].name} como desafío.</span></span></button>
        </div>
      </section>
      {sent.length > 0 && (
        <section className="stack-s">
          <h3 className="section-t">Los desafíos que mandaste</h3>
          {sent.map((c) => {
            const g = guesses.find((x) => x.data.chal === c.id)
            return <div key={c.id} className="bucket-item small"><span className="grow">{c.data.card.answer}</span><span className="muted">{g ? (g.data.solved ? `La sacó con ${g.data.used} pistas` : 'No le salió') : 'Todavía no la jugó'}</span></div>
          })}
        </section>
      )}
      <DeckEditor deck={editing} onClose={() => setEditing(null)} />
    </div>
  )
}

/* ---------- una ronda de adivinar con pistas (sirve para varios modos) ---------- */
function Round({ deck, card, mode, counts, chal, onBack, onNext }: { deck: Deck; card: Card; mode: Mode; counts?: boolean; chal?: string; onBack: () => void; onNext?: () => void }) {
  const { add, me } = useStore()
  const { other, P } = usePeople()
  const toast = useToast()
  const calm = useCalmMotion()
  const all = useItems<Guess>('guess')
  const done = mode === 'dia' ? all.find((g) => g.author === me && g.data.mode === 'dia' && g.data.day === dayKey()) : chal ? all.find((g) => g.author === me && g.data.chal === chal) : undefined
  const startsWithClue = mode === 'pistas' || mode === 'dia'
  const [shown, setShown] = useState(startsWithClue ? 1 : 0)
  const [text, setText] = useState('')
  const [result, setResult] = useState<{ solved: boolean; pts: number } | null>(done ? { solved: done.data.solved, pts: done.data.pts } : null)
  const [wrong, setWrong] = useState(0)
  const [pix, setPix] = useState(0)
  const own = deck.author === me
  const realCounts = !!counts && !own
  const max = card.clues.length + (startsWithClue ? 0 : 1)
  const used = shown + (mode === 'foto' || mode === 'cancion' ? pix : 0)
  const finish = async (solved: boolean) => {
    const pts = solved ? Math.max(1, max - used + (startsWithClue ? 1 : 0)) : 0
    setResult({ solved, pts })
    await add<Guess>('guess', { deck: deck.id, card: card.id, answer: card.answer, mode, solved, used: Math.max(1, used), pts, counts: realCounts, day: dayKey(), chal })
    if (solved) { celebrate(calm); toast({ text: realCounts ? <>¡Bien! <b>+{pts}</b> al ranking</> : '¡Bien!', art: { lottie: '1f973' } }) }
  }
  const tryIt = () => {
    if (!text.trim() || result) return
    if (isRight(text, card)) finish(true)
    else { setWrong((w) => w + 1); setText('') }
  }
  const theirs = mode === 'dia' ? all.find((g) => g.author === other && g.data.mode === 'dia' && g.data.day === dayKey()) : undefined
  return (
    <div className="stack-l">
      <div className="row gap-s wrap">
        <button className="btn ghost small" onClick={onBack}><ArrowLeft size={15} /> Volver</button>
        <h2 className="display grow">{mode === 'dia' ? 'Carta del día' : deck.name}</h2>
        <span className={`tag ${realCounts ? '' : 'off'}`}>{realCounts ? 'Suma al ranking' : 'Práctica'}</span>
      </div>
      <div className="card stack-m adv-card">
        <p className="eyebrow">{deck.emoji} {deck.name}</p>
        {mode === 'emojis' && card.emoji && <p className="adv-emoji">{card.emoji}</p>}
        {mode === 'iniciales' && <p className="adv-init display">{initials(card.answer)}</p>}
        {mode === 'foto' && card.wiki && <Pixel title={card.wiki} level={result ? 9 : pix} />}
        {mode === 'cancion' && card.song && <SongClip term={card.song} level={result ? 4 : pix} />}
        <div className="stack-s">
          {card.clues.slice(0, result ? card.clues.length : shown).map((c, i) => (
            <motion.p key={i} className="adv-clue" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}><Lightbulb size={14} /> {c}</motion.p>
          ))}
        </div>
        {result ? (
          <div className="stack-s center">
            <p className="display adv-answer">{card.answer}</p>
            <p>{result.solved ? (realCounts ? `+${result.pts} puntos` : '¡La sacaste!') : 'Esta vez no salió.'}</p>
            {theirs && <p className="small muted">{P[other].name}: {theirs.data.solved ? `la sacó con ${theirs.data.used} pistas` : 'no le salió'}</p>}
            {onNext && <button className="btn primary" onClick={onNext}><Shuffle size={14} /> Otra carta</button>}
          </div>
        ) : (
          <>
            <form className="row gap-s" onSubmit={(e) => { e.preventDefault(); tryIt() }}>
              <input className="input grow" placeholder="Tu respuesta" value={text} onChange={(e) => setText(e.target.value)} autoFocus />
              <button className="btn primary" disabled={!text.trim()}>Probar</button>
            </form>
            <AnimatePresence>{wrong > 0 && <motion.p key={wrong} className="small muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>No es esa. Probá otra o pedí una pista.</motion.p>}</AnimatePresence>
            <div className="row gap-s wrap">
              {mode === 'foto' && pix < 4 && <button className="btn ghost small" onClick={() => setPix(pix + 1)}>Más nítida</button>}
              {mode === 'cancion' && pix < 3 && <button className="btn ghost small" onClick={() => setPix(pix + 1)}>Un poco más</button>}
              {shown < card.clues.length && <button className="btn ghost small" onClick={() => setShown(shown + 1)}><Lightbulb size={14} /> {shown ? 'Otra pista' : 'Una pista'}</button>}
              <button className="btn ghost small" onClick={() => finish(false)}>Me rindo</button>
            </div>
            {realCounts && <p className="small muted">Vale {Math.max(1, max - used + (startsWithClue ? 1 : 0))} puntos si la sacás ahora.</p>}
          </>
        )}
      </div>
    </div>
  )
}

/** Foto de Wikipedia en cuadraditos: cada nivel la aclara un poco. */
const LEVELS = [7, 12, 20, 34, 60]
function Pixel({ title, level }: { title: string; level: number }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [fail, setFail] = useState(false)
  useEffect(() => {
    setImg(null); setFail(false)
    fetch(`https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`)
      .then((r) => r.json())
      .then((j) => {
        const src = j?.thumbnail?.source ?? j?.originalimage?.source
        if (!src) throw new Error('sin foto')
        const im = new Image()
        im.crossOrigin = 'anonymous'
        im.onload = () => setImg(im)
        im.onerror = () => setFail(true)
        im.src = src
      })
      .catch(() => setFail(true))
  }, [title])
  useEffect(() => {
    const c = cv.current
    if (!c || !img) return
    const full = level >= LEVELS.length
    const w = full ? img.width : LEVELS[level]
    const h = Math.max(1, Math.round((w * img.height) / img.width))
    c.width = w; c.height = h
    c.getContext('2d')!.drawImage(img, 0, 0, w, h)
  }, [img, level])
  if (fail) return <p className="small muted">No pude traer la foto (puede ser la conexión). Usá las pistas.</p>
  return <div className="adv-pix">{img ? <canvas ref={cv} style={{ imageRendering: level >= LEVELS.length ? 'auto' : 'pixelated' }} /> : <span className="small muted">Buscando la foto…</span>}</div>
}

/** Fragmento de iTunes: se escucha 1, 2, 5 o 10 segundos según el nivel. */
const SECS = [1, 2, 5, 10, 30]
let jsonpN = 0
function itunes(term: string): Promise<string> {
  return new Promise((res, rej) => {
    const cb = `__nlItunes${++jsonpN}`
    const sc = document.createElement('script')
    const clean = () => { delete (window as any)[cb]; sc.remove() }
    const t = setTimeout(() => { clean(); rej(new Error('tiempo')) }, 8000)
    ;(window as any)[cb] = (j: any) => { clearTimeout(t); clean(); const u = j?.results?.find((r: any) => r.previewUrl)?.previewUrl; u ? res(u) : rej(new Error('sin fragmento')) }
    sc.src = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=3&country=AR&callback=${cb}`
    sc.onerror = () => { clearTimeout(t); clean(); rej(new Error('red')) }
    document.body.appendChild(sc)
  })
}
function SongClip({ term, level }: { term: string; level: number }) {
  const [url, setUrl] = useState('')
  const [fail, setFail] = useState(false)
  const [playing, setPlaying] = useState(false)
  const au = useRef<HTMLAudioElement | null>(null)
  const stop = useRef<number>(0)
  useEffect(() => {
    setUrl(''); setFail(false)
    itunes(term).then(setUrl).catch(() => setFail(true))
    return () => { au.current?.pause(); clearTimeout(stop.current) }
  }, [term])
  const play = () => {
    if (!url) return
    window.dispatchEvent(new Event('nl-player-pause'))
    const a = (au.current ??= new Audio(url))
    a.currentTime = 0; clearTimeout(stop.current)
    a.play().then(() => setPlaying(true)).catch(() => setFail(true))
    stop.current = window.setTimeout(() => { a.pause(); setPlaying(false) }, SECS[level] * 1000)
  }
  if (fail) return <p className="small muted">No pude traer la canción (puede ser la conexión). Usá las pistas.</p>
  return (
    <div className="adv-song">
      <button className={`btn ${playing ? 'soft' : 'primary'} adv-song-btn`} disabled={!url || playing} onClick={play}>{!url ? 'Buscando…' : playing ? 'Sonando…' : `▶ Escuchar ${SECS[level]} s`}</button>
      <div className="adv-song-bars">{SECS.slice(0, 4).map((s, i) => <i key={s} className={i <= level ? 'on' : ''} />)}</div>
    </div>
  )
}

function FreePlay({ deck, mode, onBack }: { deck: Deck; mode: Mode; onBack: () => void }) {
  const pool = deck.cards.filter((c) => (mode === 'emojis' ? c.emoji : mode === 'foto' ? c.wiki : mode === 'cancion' ? c.song : true))
  const [card, setCard] = useState(() => pick(pool))
  const [n, setN] = useState(0)
  if (!card) return <Empty art={{ lottie: '1f914' }}>Este mazo no tiene cartas para este modo.</Empty>
  return <Round key={card.id + n} deck={deck} card={card} mode={mode} onBack={onBack} onNext={() => { setCard(pick(pool.filter((c) => c.id !== card.id)) ?? card); setN(n + 1) }} />
}

/* ---------- el intruso ---------- */
function Intruder({ deck, decks, onBack }: { deck: Deck; decks: Deck[]; onBack: () => void }) {
  const make = () => {
    const others = decks.filter((d) => d.id !== deck.id && d.cards.length)
    const odd = pick(pick(others).cards)
    const three = shuffled(deck.cards, String(Math.random())).slice(0, 3)
    return { odd, cards: shuffled([...three, odd], String(Math.random())) }
  }
  const [r, setR] = useState(make)
  const [picked, setPicked] = useState<string | null>(null)
  const [hits, setHits] = useState(0)
  return (
    <div className="stack-l">
      <div className="row gap-s wrap"><button className="btn ghost small" onClick={onBack}><ArrowLeft size={15} /> Volver</button><h2 className="display grow">El intruso</h2><span className="tag off">Práctica</span></div>
      <p className="muted">Tres son de “{deck.name}”. ¿Cuál se coló?</p>
      <div className="adv-opts">
        {r.cards.map((c) => (
          <button key={c.id} className={`trivia-opt ${picked ? (c.id === r.odd.id ? 'right' : c.id === picked ? 'wrong' : 'dim') : ''}`} disabled={!!picked} onClick={() => { setPicked(c.id); if (c.id === r.odd.id) setHits(hits + 1) }}>{c.emoji ? `${c.emoji.slice(0, 4)} ` : ''}{c.answer}</button>
        ))}
      </div>
      {picked && <button className="btn primary" onClick={() => { setR(make()); setPicked(null) }}>Otra</button>}
      {hits > 0 && <p className="small muted">Llevás {hits} bien en esta tanda.</p>}
    </div>
  )
}

/* ---------- ¿antes o después? ---------- */
function Before({ deck, onBack }: { deck: Deck; onBack: () => void }) {
  const pool = deck.cards.filter((c) => c.year)
  const make = (): Card[] => { for (;;) { const [a, b] = shuffled(pool, String(Math.random())); if (a.year !== b.year) return [a, b] } }
  const [pair, setPair] = useState(make)
  const [picked, setPicked] = useState<string | null>(null)
  const [run, setRun] = useState(0)
  const first = pair[0].year! < pair[1].year! ? pair[0] : pair[1]
  return (
    <div className="stack-l">
      <div className="row gap-s wrap"><button className="btn ghost small" onClick={onBack}><ArrowLeft size={15} /> Volver</button><h2 className="display grow">¿Cuál fue primero?</h2><span className="tag off">Práctica</span></div>
      <div className="adv-vs">
        {pair.map((c) => (
          <button key={c.id} className={`card adv-vs-card ${picked ? (c.id === first.id ? 'right' : 'wrong') : ''}`} disabled={!!picked} onClick={() => { setPicked(c.id); setRun(c.id === first.id ? run + 1 : 0) }}>
            <span className="adv-emoji small">{c.emoji}</span><b>{c.answer}</b>{picked && <span className="display">{c.year}</span>}
          </button>
        ))}
      </div>
      {picked && <button className="btn primary" onClick={() => { setPair(make()); setPicked(null) }}>Otra</button>}
      {run > 1 && <p className="small muted">¡{run} seguidas!</p>}
    </div>
  )
}

/* ---------- ordenar en el tiempo ---------- */
function Order({ deck, onBack }: { deck: Deck; onBack: () => void }) {
  const pool = deck.cards.filter((c) => c.year)
  const make = () => shuffled(pool, String(Math.random())).slice(0, 4)
  const [cards, setCards] = useState(make)
  const [order, setOrder] = useState<string[]>([])
  const right = [...cards].sort((a, b) => a.year! - b.year!).map((c) => c.id)
  const done = order.length === cards.length
  const ok = done && order.every((id, i) => id === right[i])
  return (
    <div className="stack-l">
      <div className="row gap-s wrap"><button className="btn ghost small" onClick={onBack}><ArrowLeft size={15} /> Volver</button><h2 className="display grow">Ordenar en el tiempo</h2><span className="tag off">Práctica</span></div>
      <p className="muted">Tocalas de la más vieja a la más nueva.</p>
      <div className="adv-opts">
        {cards.map((c) => {
          const at = order.indexOf(c.id)
          return <button key={c.id} className={`trivia-opt ${at >= 0 ? 'on' : ''} ${done ? (right.indexOf(c.id) === at ? 'right' : 'wrong') : ''}`} disabled={at >= 0 || done} onClick={() => setOrder([...order, c.id])}>{at >= 0 && <b>{at + 1}. </b>}{c.answer}{done && <span className="muted"> · {c.year}</span>}</button>
        })}
      </div>
      {done && <p className="strong">{ok ? '¡Perfecto!' : 'Casi. Mirá los años.'}</p>}
      <div className="row gap-s">{order.length > 0 && !done && <button className="btn ghost small" onClick={() => setOrder([])}>Empezar de nuevo</button>}{done && <button className="btn primary" onClick={() => { setCards(make()); setOrder([]) }}>Otra</button>}</div>
    </div>
  )
}

/* ---------- te lo mando: elegir o inventar una carta y mandarla ---------- */
function SendChallenge({ decks, onBack }: { decks: Deck[]; onBack: () => void }) {
  const { add } = useStore()
  const { other, P } = usePeople()
  const toast = useToast()
  const [deckId, setDeckId] = useState(decks[0]?.id)
  const [mode, setMode] = useState<Mode>('pistas')
  const [own, setOwn] = useState({ answer: '', clues: ['', '', '', ''], emoji: '' })
  const deck = decks.find((d) => d.id === deckId)
  const send = async (card: Card, deckName: string) => {
    await add<Chal>('guesschal', { to: other, card, deckName, mode: mode === 'emojis' && !card.emoji ? 'pistas' : mode })
    toast({ text: `Desafío mandado a ${P[other].name}`, art: { lottie: '1f48c' } })
    onBack()
  }
  return (
    <div className="stack-l">
      <div className="row gap-s wrap"><button className="btn ghost small" onClick={onBack}><ArrowLeft size={15} /> Volver</button><h2 className="display grow">Te lo mando</h2></div>
      <div className="chips">{(['pistas', 'emojis', 'iniciales'] as Mode[]).map((m) => <button key={m} className={`chip ${mode === m ? 'on' : ''}`} onClick={() => setMode(m)}>{MODES.find((x) => x.id === m)!.title}</button>)}</div>
      <div className="card stack-m">
        <b>Inventá una carta</b>
        <input className="input" placeholder="La respuesta (ej: nuestra primera cita)" value={own.answer} onChange={(e) => setOwn({ ...own, answer: e.target.value })} />
        {own.clues.map((c, i) => <input key={i} className="input" placeholder={i === 0 ? 'Pista más difícil' : i === 3 ? 'Pista más fácil' : `Pista ${i + 1}`} value={c} onChange={(e) => setOwn({ ...own, clues: own.clues.map((x, j) => (j === i ? e.target.value : x)) })} />)}
        <input className="input" placeholder="Emojis (opcional)" value={own.emoji} onChange={(e) => setOwn({ ...own, emoji: e.target.value })} />
        <button className="btn primary" disabled={!own.answer.trim() || !own.clues.some((c) => c.trim())} onClick={() => send({ id: crypto.randomUUID().slice(0, 8), answer: own.answer.trim(), clues: own.clues.map((c) => c.trim()).filter(Boolean), emoji: own.emoji.trim() || undefined }, 'Inventada')}><Send size={14} /> Mandar</button>
      </div>
      <div className="card stack-m">
        <b>O elegí una de un mazo</b>
        <div className="chips">{decks.map((d) => <button key={d.id} className={`chip ${deckId === d.id ? 'on' : ''}`} onClick={() => setDeckId(d.id)}>{d.emoji} {d.name}</button>)}</div>
        <div className="adv-send-list">
          {deck?.cards.map((c) => <button key={c.id} className="bucket-item" onClick={() => send(c, deck.name)}><span className="grow">{c.answer}</span><Send size={14} /></button>)}
        </div>
      </div>
    </div>
  )
}

/* ---------- armar o editar un mazo propio ---------- */
type CardDraft = { id?: string; answer: string; alts: string; clues: string; emoji: string; year: string; song: string }
function DeckEditor({ deck, onClose }: { deck: Deck | 'new' | null; onClose: () => void }) {
  const { add, update, remove } = useStore()
  const stored = useItems<StoredDeck>('deck')
  const existing = deck && deck !== 'new' ? stored.find((s) => s.id === deck.id) : undefined
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🃏')
  const [cards, setCards] = useState<CardDraft[]>([])
  const [bulk, setBulk] = useState('')
  const [key, setKey] = useState<string | null>(null)
  const k = deck === 'new' ? 'new' : deck?.id ?? null
  if (k !== key) {
    setKey(k)
    setName(existing?.data.name ?? '')
    setEmoji(existing?.data.emoji ?? '🃏')
    setCards(existing ? existing.data.cards.map((c) => ({ id: c.id, answer: c.answer, alts: (c.alts ?? []).join(', '), clues: c.clues.join('\n'), emoji: c.emoji ?? '', year: c.year ? String(c.year) : '', song: c.song ?? '' })) : [{ answer: '', alts: '', clues: '', emoji: '', year: '', song: '' }])
  }
  const set = (i: number, p: Partial<CardDraft>) => setCards(cards.map((x, j) => (j === i ? { ...x, ...p } : x)))
  const valid = cards.filter((c) => c.answer.trim() && c.clues.trim())
  const save = async () => {
    const data: StoredDeck = {
      name: name.trim(), emoji: emoji.trim() || '🃏',
      cards: valid.map((c) => ({ id: c.id ?? crypto.randomUUID().slice(0, 8), answer: c.answer.trim(), alts: c.alts.split(',').map((x) => x.trim()).filter(Boolean), clues: c.clues.split('\n').map((x) => x.trim()).filter(Boolean), emoji: c.emoji.trim() || undefined, year: +c.year || undefined, song: c.song.trim() || undefined })),
    }
    if (existing) await update<StoredDeck>(existing.id, data)
    else await add<StoredDeck>('deck', data)
    onClose()
  }
  return (
    <Modal open={!!deck} onClose={onClose} label="Mazo" wide>
      <h2 className="display">{existing ? 'Editar mazo' : 'Un mazo nuevo'}</h2>
      <div className="stack-m mt-m">
        <div className="row gap-s">
          <input className="input" style={{ width: 70, textAlign: 'center' }} value={emoji} onChange={(e) => setEmoji(e.target.value)} aria-label="Emoji" />
          <input className="input grow" placeholder="Tema: series, jugadores, personajes de anime…" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        {cards.map((c, i) => (
          <div key={i} className="card stack-s">
            <div className="row gap-s"><input className="input grow" placeholder="Respuesta" value={c.answer} onChange={(e) => set(i, { answer: e.target.value })} /><button className="icon-btn" onClick={() => setCards(cards.filter((_, j) => j !== i))} aria-label="Sacar"><Trash2 size={14} /></button></div>
            <textarea className="input" rows={3} placeholder={'Pistas, una por línea, de la más difícil a la más fácil'} value={c.clues} onChange={(e) => set(i, { clues: e.target.value })} />
            <div className="row gap-s wrap">
              <input className="input grow" placeholder="También vale (separado por comas)" value={c.alts} onChange={(e) => set(i, { alts: e.target.value })} />
              <input className="input" style={{ width: 120 }} placeholder="Emojis" value={c.emoji} onChange={(e) => set(i, { emoji: e.target.value })} />
              <input className="input" style={{ width: 90 }} placeholder="Año" inputMode="numeric" value={c.year} onChange={(e) => set(i, { year: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
            </div>
            <input className="input" placeholder="Canción para el modo Canción (opcional): artista + tema" value={c.song} onChange={(e) => set(i, { song: e.target.value })} />
          </div>
        ))}
        <button className="btn ghost" onClick={() => setCards([...cards, { answer: '', alts: '', clues: '', emoji: '', year: '', song: '' }])}><Plus size={15} /> Otra carta</button>
        <details className="card">
          <summary className="strong">Cargar muchas de una vez</summary>
          <p className="small muted mt-s">Una por línea: <code>Respuesta | pista difícil | pista | pista fácil</code></p>
          <textarea className="input mt-s" rows={5} value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder="Messi | Nació en Rosario | Jugó en el Barcelona | Campeón del mundo en 2022" />
          <button className="btn ghost small mt-s" disabled={!bulk.trim()} onClick={() => { setCards([...cards.filter((c) => c.answer.trim()), ...bulk.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((p) => p.length >= 2 && p[0]).map((p) => ({ answer: p[0], alts: '', clues: p.slice(1).join('\n'), emoji: '', year: '', song: '' }))]); setBulk('') }}>Agregar estas</button>
        </details>
        <div className="row gap-s wrap">
          <button className="btn primary" disabled={!name.trim() || !valid.length} onClick={save}>Guardar ({valid.length} cartas)</button>
          {existing && <button className="btn ghost" onClick={() => { remove(existing.id); onClose() }}><Trash2 size={14} /> Borrar mazo</button>}
        </div>
        <p className="small muted">Las cartas de tus mazos no te suman a vos (ya las sabés), pero el otro las puede jugar y mandar.</p>
      </div>
    </Modal>
  )
}
