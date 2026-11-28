import { AnimatePresence, motion } from 'motion/react'
import { Lock, Plus, Shuffle, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ambient } from '../../lib/ambient'
import { hash } from '../../lib/dates'
import { useCalmMotion } from '../../lib/motion'
import { useItems, useStore } from '../../lib/store'
import { Art } from '../Art'
import { Empty, useToast } from '../ui'

/* ---------- Escribir y soltar: las palabras se vuelven hojitas que se lleva el viento ---------- */
type Leaf = { id: number; word: string; x: number; y: number; dx: number; dy: number; rot: number; delay: number }
export function Leaves() {
  const [text, setText] = useState('')
  const [leaves, setLeaves] = useState<Leaf[]>([])
  const [gone, setGone] = useState(false)
  const calm = useCalmMotion()
  const release = () => {
    const words = text.trim().split(/\s+/).filter(Boolean).slice(0, 80)
    if (!words.length) return
    const base = Date.now()
    setLeaves(words.map((w, i) => ({
      id: base + i, word: w,
      x: 8 + (i % 6) * 15 + Math.random() * 6, y: 15 + Math.floor(i / 6) * 11 + Math.random() * 4,
      dx: 280 + Math.random() * 380, dy: -120 - Math.random() * 260, rot: 180 + Math.random() * 540, delay: i * 0.08,
    })))
    setText('')
    setGone(false)
    ambient.set('viento', 0.25)
    setTimeout(() => ambient.set('viento', 0), 6000)
  }
  return (
    <div className="game-wrap">
      <div className="leaf-sky">
        <AnimatePresence>
          {leaves.map((l) => (
            <motion.span
              key={l.id}
              className="leaf-word"
              style={{ left: `${l.x}%`, top: `${l.y}%` }}
              initial={{ opacity: 0, x: 0, y: 0, rotate: 0 }}
              animate={{ opacity: [0, 1, 1, 0], x: l.dx, y: l.dy, rotate: l.rot }}
              transition={{ duration: calm ? 5 : 7, delay: 1.2 + l.delay, ease: [0.4, 0, 0.7, 1] }}
              onAnimationComplete={() => setLeaves((x) => { const n = x.filter((y) => y.id !== l.id); if (!n.length) setGone(true); return n })}
            >
              <Art img="fallen_leaf" size={22} /> {l.word}
            </motion.span>
          ))}
        </AnimatePresence>
        {gone && !leaves.length && <p className="leaf-after">Se lo llevó el viento.</p>}
      </div>
      <textarea className="input" rows={4} placeholder="Escribí lo que sientas, como salga. Nadie lo va a leer." value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row between wrap gap-s">
        <p className="small muted">No se guarda nada. Las palabras se van con el viento.</p>
        <button className="btn primary" disabled={!text.trim()} onClick={release}>Soltarlo</button>
      </div>
    </div>
  )
}

/* ---------- El pensamiento es una nube: mirarlo pasar sin pelearse ---------- */
type Cloud = { id: number; text: string; top: number; dur: number; s: number }
export function Clouds() {
  const [text, setText] = useState('')
  const [list, setList] = useState<Cloud[]>([])
  const calm = useCalmMotion()
  const send = () => {
    const t = text.trim()
    if (!t) return
    setList((l) => [...l, { id: Date.now(), text: t, top: 10 + Math.random() * 45, dur: (calm ? 30 : 24) + Math.random() * 10, s: 0.9 + Math.random() * 0.25 }])
    setText('')
  }
  return (
    <div className="game-wrap">
      <div className="cloud-sky">
        <i className="cs-sun" />
        {list.length === 0 && <p className="cs-hint">Escribí el pensamiento que da vueltas. Se vuelve una nube y pasa.</p>}
        {list.map((c) => (
          <motion.div
            key={c.id}
            className="thought-cloud"
            style={{ top: `${c.top}%`, scale: c.s }}
            initial={{ left: '-45%', opacity: 0 }}
            animate={{ left: '110%', opacity: [0, 1, 1, 1, 0] }}
            transition={{ duration: c.dur, ease: 'linear' }}
            onAnimationComplete={() => setList((x) => x.filter((y) => y.id !== c.id))}
          >
            <span>{c.text}</span>
          </motion.div>
        ))}
      </div>
      <form className="row gap-s wrap" onSubmit={(e) => { e.preventDefault(); send() }}>
        <input className="input grow" maxLength={80} placeholder="Un pensamiento…" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn primary" disabled={!text.trim()}>Que pase</button>
      </form>
      <p className="small muted">Un pensamiento es solo un pensamiento. No hace falta creerle ni discutirle: lo mirás pasar, como una nube.</p>
    </div>
  )
}

/* ---------- Caja para después: una preocupación guardada con llave hasta un horario ---------- */
type Worry = { text: string; until: string; private: true }
const LATER: { label: string; at: () => Date }[] = [
  { label: 'En una hora', at: () => new Date(Date.now() + 3600_000) },
  { label: 'Esta noche, 21 h', at: () => { const d = new Date(); d.setHours(21, 0, 0, 0); if (d.getTime() < Date.now() + 1800_000) d.setDate(d.getDate() + 1); return d } },
  { label: 'Mañana a la mañana', at: () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(10, 0, 0, 0); return d } },
  { label: 'Mañana a la tarde', at: () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(18, 0, 0, 0); return d } },
]
const fmtAt = (iso: string) => new Date(iso).toLocaleString('es-AR', { weekday: 'long', hour: '2-digit', minute: '2-digit' })
export function WorryBox() {
  const { add, update, remove, me } = useStore()
  const toast = useToast()
  const all = useItems<Worry>('worry').filter((w) => w.author === me)
  const [text, setText] = useState('')
  const [when, setWhen] = useState(1)
  const [open, setOpen] = useState<string | null>(null)
  const now = Date.now()
  const locked = all.filter((w) => new Date(w.data.until).getTime() > now)
  const ready = all.filter((w) => new Date(w.data.until).getTime() <= now)
  return (
    <div className="stack-l">
      <div className="card stack-m">
        <p>A veces una preocupación no se puede resolver ahora. La guardás en la caja con llave y la volvés a ver a la hora que elijas. Hasta entonces, no hace falta pensarla.</p>
        <textarea className="input" rows={3} placeholder="Lo que me preocupa es…" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="chips">{LATER.map((l, i) => <button key={l.label} className={`chip ${when === i ? 'on' : ''}`} onClick={() => setWhen(i)}>{l.label}</button>)}</div>
        <button className="btn primary" disabled={!text.trim()} onClick={async () => {
          await add<Worry>('worry', { text: text.trim(), until: LATER[when].at().toISOString(), private: true })
          setText('')
          ambient.chime(392, 0.05)
          toast({ text: 'Guardada con llave. Por ahora, podés soltarla.', art: { img: 'locked' } })
        }}><Lock size={15} /> Guardar en la caja</button>
        <p className="small muted">Es solo tuya: nadie más la ve.</p>
      </div>
      {ready.length > 0 && (
        <section className="stack-m">
          <h3 className="section-t">Ya se pueden abrir</h3>
          {ready.map((w) => (
            <div key={w.id} className="card worry ready">
              <Art img="package" size={44} />
              <div className="grow stack-s">
                {open === w.id ? <p>{w.data.text}</p> : <p className="muted">Una preocupación que guardaste. Podés mirarla, o dejarla ir sin abrirla.</p>}
                <div className="row gap-s wrap">
                  {open !== w.id && <button className="btn ghost small" onClick={() => setOpen(w.id)}>Mirarla</button>}
                  <button className="btn primary small" onClick={() => { remove(w.id); ambient.chime(523, 0.05); toast({ text: 'La dejaste ir', art: { lottie: '1f54a_fe0f' } }) }}>Dejarla ir</button>
                  {open === w.id && <button className="btn ghost small" onClick={() => { update<Worry>(w.id, { ...w.data, until: LATER[2].at().toISOString() }); setOpen(null) }}>Guardarla hasta mañana</button>}
                </div>
              </div>
            </div>
          ))}
        </section>
      )}
      {locked.length > 0 && (
        <section className="stack-m">
          <h3 className="section-t">Guardadas con llave</h3>
          <div className="worry-shelf">
            {locked.map((w) => (
              <div key={w.id} className="worry-box" title="Todavía no se abre">
                <Art img="locked" size={34} />
                <span className="small muted">Se abre el {fmtAt(w.data.until)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

/* ---------- Dibujar sin pensar: pinceles suaves, sin borrar ni guardar ---------- */
const INKS = ['#e79a9a', '#f0b98a', '#f1d58e', '#a9cf9f', '#8fc4c4', '#8fb0dc', '#b39ddb', '#d8a7c8', '#7d756c', '#ffffff']
type Brush = 'acuarela' | 'tiza' | 'fino'
export function Draw() {
  const cv = useRef<HTMLCanvasElement>(null)
  const last = useRef<{ x: number; y: number } | null>(null)
  const [ink, setInk] = useState(INKS[5])
  const [brush, setBrush] = useState<Brush>('acuarela')
  const [fading, setFading] = useState(false)
  useEffect(() => {
    const c = cv.current!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr
    c.getContext('2d')!.scale(dpr, dpr)
  }, [])
  const dab = (x: number, y: number) => {
    const ctx = cv.current!.getContext('2d')!
    if (brush === 'acuarela') {
      const r = 16 + Math.random() * 6
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, ink + '30'); g.addColorStop(1, ink + '00')
      ctx.fillStyle = g
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
    } else if (brush === 'tiza') {
      ctx.fillStyle = ink + '88'
      for (let i = 0; i < 6; i++) ctx.fillRect(x + (Math.random() - 0.5) * 9, y + (Math.random() - 0.5) * 9, 1.6, 1.6)
    } else {
      ctx.fillStyle = ink + 'cc'
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill()
    }
  }
  const move = (e: React.PointerEvent) => {
    if (!last.current) return
    const r = cv.current!.getBoundingClientRect()
    const p = { x: e.clientX - r.left, y: e.clientY - r.top }
    const d = Math.hypot(p.x - last.current.x, p.y - last.current.y)
    const step = brush === 'fino' ? 1.5 : 4
    for (let s = 0; s < d; s += step) dab(last.current.x + ((p.x - last.current.x) * s) / d, last.current.y + ((p.y - last.current.y) * s) / d)
    last.current = p
  }
  const fresh = () => {
    setFading(true)
    setTimeout(() => { const c = cv.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); setFading(false) }, 900)
  }
  return (
    <div className="game-wrap">
      <canvas
        ref={cv}
        className={`draw-paper ${fading ? 'fading' : ''}`}
        onPointerDown={(e) => { const r = cv.current!.getBoundingClientRect(); last.current = { x: e.clientX - r.left, y: e.clientY - r.top }; dab(last.current.x, last.current.y); (e.target as Element).setPointerCapture(e.pointerId) }}
        onPointerMove={move}
        onPointerUp={() => (last.current = null)}
        onPointerCancel={() => (last.current = null)}
      />
      <div className="row between wrap gap-s">
        <div className="inks">{INKS.map((c) => <button key={c} className={`ink ${ink === c ? 'on' : ''}`} style={{ background: c }} onClick={() => setInk(c)} aria-label="Color" />)}</div>
        <div className="chips">
          {(['acuarela', 'tiza', 'fino'] as Brush[]).map((b) => <button key={b} className={`chip ${brush === b ? 'on' : ''}`} onClick={() => setBrush(b)}>{b === 'acuarela' ? 'Acuarela' : b === 'tiza' ? 'Tiza' : 'Pincel fino'}</button>)}
          <button className="chip" onClick={fresh}>Hoja nueva</button>
        </div>
      </div>
      <p className="small muted">No tiene que parecerse a nada. Rayas, manchas, círculos: lo que salga. No se guarda.</p>
    </div>
  )
}

/* ---------- Mandalas para colorear tocando ---------- */
const PALETTE = ['#f6c1c1', '#f7d3b0', '#f6e6a8', '#cfe5b8', '#b5ddd5', '#b9d0ef', '#cdbde9', '#e9c3dc', '#fffaf2', '#9a8f84']
const polar = (r: number, a: number) => [50 + r * Math.cos(a), 50 + r * Math.sin(a)].map((v) => v.toFixed(2)).join(' ')
function mandala(seed: number) {
  const shapes: { id: string; d: string }[] = []
  const rings = [6, 13, 21, 29, 37, 45]
  const k = [6, 8, 10, 12, 16][Math.floor(hash('mk' + seed) * 5)]
  shapes.push({ id: 'c', d: `M ${polar(rings[0], 0)} A ${rings[0]} ${rings[0]} 0 1 1 ${polar(rings[0], Math.PI)} A ${rings[0]} ${rings[0]} 0 1 1 ${polar(rings[0], 0)} Z` })
  for (let ri = 1; ri < rings.length; ri++) {
    const r1 = rings[ri - 1], r2 = rings[ri]
    const n = ri % 2 ? k : k * (hash('mn' + seed + ri) > 0.5 ? 2 : 1)
    const style = Math.floor(hash('ms' + seed + ri) * 3)
    const off = ri % 2 ? 0 : Math.PI / n
    for (let i = 0; i < n; i++) {
      const a0 = off + (i / n) * Math.PI * 2, a1 = off + ((i + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2
      let d: string
      if (style === 0) d = `M ${polar(r1, a0)} L ${polar(r2, a0)} A ${r2} ${r2} 0 0 1 ${polar(r2, a1)} L ${polar(r1, a1)} A ${r1} ${r1} 0 0 0 ${polar(r1, a0)} Z`
      else if (style === 1) d = `M ${polar(r1, a0)} Q ${polar(r2 * 1.02, a0)} ${polar(r2, am)} Q ${polar(r2 * 1.02, a1)} ${polar(r1, a1)} Z`
      else d = `M ${polar(r1, am)} Q ${polar((r1 + r2) / 2, a0)} ${polar(r2, am)} Q ${polar((r1 + r2) / 2, a1)} ${polar(r1, am)} Z`
      shapes.push({ id: `${ri}-${i}`, d })
    }
  }
  return shapes
}
export function Mandala() {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1000))
  const [color, setColor] = useState(PALETTE[0])
  const [fill, setFill] = useState<Record<string, string>>({})
  const shapes = useMemo(() => mandala(seed), [seed])
  return (
    <div className="game-wrap center-x">
      <svg viewBox="0 0 100 100" className="mandala">
        <circle cx="50" cy="50" r="47" fill="var(--card-solid)" stroke="var(--line)" />
        {shapes.map((s) => (
          <path key={s.id + seed} d={s.d} fill={fill[s.id] ?? 'transparent'} stroke="#9a8f84" strokeWidth=".35" strokeLinejoin="round" style={{ transition: 'fill .5s' }}
            onClick={() => { setFill((f) => ({ ...f, [s.id]: color })); ambient.plop(0.04) }} />
        ))}
      </svg>
      <div className="inks">{PALETTE.map((c) => <button key={c} className={`ink ${color === c ? 'on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label="Color" />)}</div>
      <button className="btn ghost small" onClick={() => { setSeed(seed + 1); setFill({}) }}><Shuffle size={14} /> Otro mandala</button>
      <p className="small muted center">Tocá una parte para pintarla. No hay que terminarlo.</p>
    </div>
  )
}

/* ---------- Lo que sé que es cierto: frases de un día bueno para leer en uno malo ---------- */
type Truth = { text: string; private: true }
export function Truths() {
  const { add, remove, me } = useStore()
  const list = useItems<Truth>('truth').filter((t) => t.author === me)
  const [i, setI] = useState(() => Math.floor(Math.random() * 100))
  const [text, setText] = useState('')
  const [adding, setAdding] = useState(false)
  const cur = list.length ? list[i % list.length] : null
  return (
    <div className="stack-l">
      {cur ? (
        <AnimatePresence mode="wait">
          <motion.div key={cur.id} className="card truth center stack-m" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <p className="eyebrow">Lo escribiste en un día bueno</p>
            <p className="display truth-text">{cur.data.text}</p>
            <div className="row gap-s center-x">
              {list.length > 1 && <button className="btn ghost small" onClick={() => setI(i + 1)}><Shuffle size={14} /> Otra</button>}
              <button className="btn ghost small" onClick={() => remove(cur.id)} aria-label="Borrar esta frase"><Trash2 size={14} /></button>
            </div>
          </motion.div>
        </AnimatePresence>
      ) : (
        <Empty art={{ lottie: '1f31f' }}>Cuando estés bien, escribí acá cosas que sabés que son ciertas. En un día feo, la cabeza miente; estas frases no.</Empty>
      )}
      {adding ? (
        <div className="card stack-m">
          <textarea className="input" rows={3} placeholder="Por ejemplo: “Ya pasé días así y se fueron.” “Soy alguien que cuida a los que quiere.”" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="row gap-s"><button className="btn primary" disabled={!text.trim()} onClick={async () => { await add<Truth>('truth', { text: text.trim(), private: true }); setText(''); setAdding(false); setI(list.length) }}>Guardar</button><button className="btn ghost" onClick={() => setAdding(false)}>Ahora no</button></div>
          <p className="small muted">Solo las ves vos.</p>
        </div>
      ) : (
        <button className="btn ghost" onClick={() => setAdding(true)}><Plus size={15} /> Escribir una cosa cierta</button>
      )}
    </div>
  )
}
