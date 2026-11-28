import { Eraser, Send, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Photo } from '../../components/Photo'
import { Empty } from '../../components/ui'
import { normAnswer } from '../../lib/adivina'
import { backend } from '../../lib/backend'
import type { Who } from '../../lib/config'
import { usePeople } from '../../lib/store'
import { MatchHead, useMatch } from './match'

const INKS = ['#3b3340', '#d48f8b', '#e1b866', '#8dbb8f', '#7fa7c9', '#a58fc9', '#ffffff']
const SIZES = [3, 7, 14]

/** Lienzo simple para los juegos de dibujo. Devuelve una foto (jpg) lista para guardar. */
export function SketchPad({ onDone, label = 'Mandar dibujo' }: { onDone: (ref: string) => Promise<void> | void; label?: string }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const strokes = useRef<{ c: string; s: number; pts: [number, number][] }[]>([])
  const cur = useRef<{ c: string; s: number; pts: [number, number][] } | null>(null)
  const [ink, setInk] = useState(INKS[0])
  const [size, setSize] = useState(SIZES[1])
  const [n, setN] = useState(0)
  const [busy, setBusy] = useState(false)
  const SIDE = 480
  const paint = () => {
    const c = cv.current
    if (!c) return
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#fffdf9'; ctx.fillRect(0, 0, SIDE, SIDE)
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    for (const st of [...strokes.current, ...(cur.current ? [cur.current] : [])]) {
      ctx.strokeStyle = st.c; ctx.lineWidth = st.s * 2
      ctx.beginPath()
      st.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      if (st.pts.length === 1) ctx.lineTo(st.pts[0][0] + 0.1, st.pts[0][1])
      ctx.stroke()
    }
  }
  useEffect(() => { const c = cv.current!; c.width = SIDE; c.height = SIDE; paint() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const pos = (e: React.PointerEvent): [number, number] => {
    const r = cv.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * SIDE, ((e.clientY - r.top) / r.height) * SIDE]
  }
  const send = async () => {
    setBusy(true)
    try {
      const blob = await new Promise<Blob>((res) => cv.current!.toBlob((b) => res(b!), 'image/jpeg', 0.8))
      await onDone(await backend.uploadPhoto(blob))
      strokes.current = []; setN(0); paint()
    } finally { setBusy(false) }
  }
  return (
    <div className="stack-s sketch">
      <canvas
        ref={cv}
        className="sketch-cv"
        onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); cur.current = { c: ink, s: size, pts: [pos(e)] }; paint() }}
        onPointerMove={(e) => { if (!cur.current) return; cur.current.pts.push(pos(e)); paint() }}
        onPointerUp={() => { if (cur.current) { strokes.current.push(cur.current); cur.current = null; setN(strokes.current.length) } }}
        onPointerCancel={() => { cur.current = null; paint() }}
      />
      <div className="row between wrap gap-s">
        <div className="row gap-xs">
          {INKS.map((c) => <button key={c} className={`ink-dot ${ink === c ? 'on' : ''}`} style={{ background: c }} onClick={() => setInk(c)} aria-label={c === '#ffffff' ? 'Borrar con blanco' : 'Color'} />)}
        </div>
        <div className="row gap-xs">
          {SIZES.map((s) => <button key={s} className={`size-dot ${size === s ? 'on' : ''}`} onClick={() => setSize(s)} aria-label={`Trazo ${s}`}><i style={{ width: s + 4, height: s + 4 }} /></button>)}
        </div>
      </div>
      <div className="row between gap-s">
        <div className="row gap-xs">
          <button className="btn ghost small" disabled={!n} onClick={() => { strokes.current.pop(); setN(strokes.current.length); paint() }}><Undo2 size={14} /> Deshacer</button>
          <button className="btn ghost small" disabled={!n} onClick={() => { strokes.current = []; setN(0); paint() }}><Eraser size={14} /> Limpiar</button>
        </div>
        <button className="btn primary small" disabled={!n || busy} onClick={send}><Send size={14} /> {busy ? 'Mandando…' : label}</button>
      </div>
    </div>
  )
}

/* ---------- Dibujá y adiviná (cooperativo, por turnos) ---------- */
const DRAW_WORDS = (
  'gato perro casa árbol sol luna nube lluvia flor corazón pizza helado mate auto bicicleta avión barco playa montaña pez ' +
  'tortuga conejo pájaro mariposa guitarra piano reloj anteojos sombrero zapato paraguas libro taza cama sillón ventana llave ' +
  'globo torta regalo estrella arcoíris volcán castillo dragón fantasma robot cohete planeta pulpo caracol jirafa elefante ' +
  'pingüino oso abeja hongo cactus manzana banana frutilla huevo hamburguesa empanada asado tren semáforo faro carpa fogata ' +
  'muñeco de nieve sirena unicornio corona dinosaurio tiburón ballena lámpara teléfono cámara auriculares mochila beso abrazo'
).split(/ (?=[a-záéíóúñ])/).reduce<string[]>((acc, w) => {
  // "muñeco de nieve" va junto
  if (acc.length && (w === 'de' || acc[acc.length - 1].endsWith(' de'))) acc[acc.length - 1] += ' ' + w
  else acc.push(w)
  return acc
}, [])
const three = () => [...DRAW_WORDS].sort(() => Math.random() - 0.5).slice(0, 3)

type Dib = { options: string[]; word?: string; img?: string; guesses: string[] }
export function Dibujo() {
  const g = useMatch<Dib>('dibujo')
  const { P } = usePeople()
  const { cur, me, other, over } = g
  const st = cur?.data.state
  const drawer: Who | undefined = cur?.data.starter
  const [guess, setGuess] = useState('')
  const iDraw = drawer === me
  const tryIt = () => {
    if (!cur || !st?.word || !guess.trim()) return
    const right = normAnswer(guess) === normAnswer(st.word)
    const guesses = [...st.guesses, guess.trim()]
    g.save(cur, { state: { ...st, guesses }, done: right || guesses.length >= 5, teamPts: right ? Math.max(1, 4 - st.guesses.length) : 0 })
    setGuess('')
  }
  const solved = !!st?.word && st.guesses.some((x) => normAnswer(x) === normAnswer(st.word!))
  const status = !st ? undefined
    : cur!.data.left ? 'Partida dejada'
    : over ? (solved ? `¡Lo adivinaron! Era “${st.word}”` : `Era “${st.word}”. ¡La próxima sale!`)
    : !st.img ? (iDraw ? 'Te toca dibujar' : `${P[other].name} está dibujando`)
    : iDraw ? `${P[other].name} tiene que adivinar` : 'Te toca adivinar'
  return (
    <MatchHead game={g} status={status} onNew={() => g.start({ options: three(), guesses: [] }, { coop: true })}>
      {!st ? (
        <Empty art={{ lottie: '1f308' }}>Uno dibuja, el otro adivina cuando entra. Juegan del mismo lado: si sale, suman puntos de equipo (más rápido, más puntos).</Empty>
      ) : over ? (
        <div className="stack-s center-x">{st.img && <Photo path={st.img} className="sketch-img" />}{st.guesses.length > 0 && <p className="small muted center">Probó: {st.guesses.join(', ')}</p>}</div>
      ) : !st.img ? (
        iDraw ? (
          !st.word ? (
            <div className="stack-s">
              <p className="center">Elegí qué dibujar:</p>
              <div className="adv-opts">{st.options.map((w) => <button key={w} className="trivia-opt" onClick={() => g.save(cur!, { state: { ...st, word: w } })}>{w}</button>)}</div>
            </div>
          ) : (
            <div className="stack-s">
              <p className="center">Dibujá: <b>{st.word}</b> <span className="muted small">(sin letras, vale todo lo demás)</span></p>
              <SketchPad onDone={(img) => g.save(cur!, { state: { ...st, img }, turn: other })} />
            </div>
          )
        ) : <p className="muted center">Cuando termine el dibujo, te aparece acá para adivinar.</p>
      ) : (
        <div className="stack-s">
          <Photo path={st.img} className="sketch-img" />
          {st.guesses.length > 0 && <p className="small muted center">Probó: {st.guesses.join(', ')} · quedan {5 - st.guesses.length}</p>}
          {!iDraw && <form className="row gap-s" onSubmit={(e) => { e.preventDefault(); tryIt() }}><input className="input grow" placeholder="¿Qué es?" value={guess} onChange={(e) => setGuess(e.target.value)} /><button className="btn primary" disabled={!guess.trim()}>Probar</button></form>}
        </div>
      )}
    </MatchHead>
  )
}

/* ---------- Teletipo de dibujos: frase → dibujo → frase → dibujo… ---------- */
type Step = { who: Who; kind: 'text' | 'draw'; v: string }
type Tele = { steps: Step[]; total: number }
export function Teletipo() {
  const g = useMatch<Tele>('teletipo')
  const { P } = usePeople()
  const { cur, me, other, over, myTurn } = g
  const st = cur?.data.state
  const [text, setText] = useState('')
  const last = st?.steps.at(-1)
  const nextKind: Step['kind'] = !last || last.kind === 'draw' ? 'text' : 'draw'
  const push = (v: string) => {
    if (!cur || !st) return
    const steps = [...st.steps, { who: me, kind: nextKind, v }]
    const done = steps.length >= st.total
    g.save(cur, { state: { ...st, steps }, turn: other, done, teamPts: done ? 2 : undefined })
    setText('')
  }
  return (
    <MatchHead game={g} status={st && over ? '¡Miren cómo cambió!' : st ? `Paso ${Math.min(st.steps.length + 1, st.total)} de ${st.total} · ${myTurn ? 'te toca' : `le toca a ${P[other].name}`}` : undefined} onNew={() => g.start({ steps: [], total: 6 }, { coop: true })}>
      {!st ? (
        <Empty art={{ lottie: '1f4ac' }}>Uno escribe una frase, el otro la dibuja, el primero describe el dibujo (sin ver la frase), y así. Al final se ve todo junto y uno se ríe.</Empty>
      ) : over ? (
        <div className="stack-s tele-reveal">
          {st.steps.map((s, i) => (
            <div key={i} className="card stack-xs">
              <p className="eyebrow">{P[s.who].name} {s.kind === 'text' ? (i ? 'vio el dibujo y escribió' : 'empezó con') : 'dibujó'}</p>
              {s.kind === 'text' ? <p className="tele-text">“{s.v}”</p> : <Photo path={s.v} className="sketch-img" />}
            </div>
          ))}
        </div>
      ) : myTurn ? (
        <div className="stack-s">
          {last && (last.kind === 'text' ? <p className="tele-text center">“{last.v}”</p> : <Photo path={last.v} className="sketch-img" />)}
          {nextKind === 'draw' ? (
            <><p className="center muted small">Dibujá esa frase como te salga.</p><SketchPad onDone={push} /></>
          ) : (
            <form className="stack-s" onSubmit={(e) => { e.preventDefault(); if (text.trim()) push(text.trim()) }}>
              <p className="center muted small">{last ? '¿Qué ves en el dibujo? Escribilo en una frase.' : 'Escribí una frase para arrancar (cuanto más rara, mejor).'}</p>
              <input className="input" maxLength={120} placeholder={last ? 'Veo…' : 'Un pingüino tomando mate en la playa'} value={text} onChange={(e) => setText(e.target.value)} />
              <button className="btn primary" disabled={!text.trim()}><Send size={14} /> Pasar</button>
            </form>
          )}
        </div>
      ) : <p className="muted center">Ya pasaste lo tuyo. Cuando {P[other].name} siga, te toca de nuevo.</p>}
    </MatchHead>
  )
}
