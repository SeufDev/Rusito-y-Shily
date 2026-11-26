import { AnimatePresence, motion } from 'motion/react'
import { Check, LogOut, Pause, PenLine, Play, SkipBack, SkipForward, Sparkle } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { backend } from '../lib/backend'
import { fmtTime, readMeta, TRACKS, type Meta } from '../lib/music'
import { useCalmMotion } from '../lib/motion'
import { useItems, usePeople, useStore } from '../lib/store'
import { Art } from './Art'
import '../farewell.css'

type Carta = { text: string }

/**
 * La carta. El texto no vive en el código: se guarda en la base, detrás de la clave de cada uno,
 * así nadie que no haya entrado puede leerlo. Solo Rusito la puede escribir o cambiar.
 */
export function Farewell() {
  const { me, P } = usePeople()
  const { add, update } = useStore()
  const cartas = useItems<Carta>('carta')
  const carta = cartas[cartas.length - 1]
  const canWrite = me === 'b'
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)

  const open = () => { setDraft(carta?.data.text ?? ''); setEditing(true) }
  const save = async () => {
    setSaving(true)
    try {
      if (carta) await update<Carta>(carta.id, { text: draft.trim() })
      else await add<Carta>('carta', { text: draft.trim() })
      setEditing(false)
    } finally {
      setSaving(false)
    }
  }

  const paragraphs = useMemo(() => (carta?.data.text ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean), [carta])

  return (
    <>
      <StarField />
      <main className="fw">
        <motion.header className="fw-head" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}>
          <p className="fw-initials">R <span>&</span> S</p>
          <div className="fw-pair">
            <figure className="fw-person">
              <span className="fw-glow"><Art lottie={P.a.animal} size={68} /></span>
              <figcaption>{P.a.name}</figcaption>
            </figure>
            <div className="fw-thread" aria-hidden>
              <i /><Sparkle size={14} /><i />
            </div>
            <figure className="fw-person">
              <span className="fw-glow"><Art lottie={P.b.animal} size={68} /></span>
              <figcaption>{P.b.name}</figcaption>
            </figure>
          </div>
          <p className="fw-date">Desde el 14 de noviembre de 2026</p>
        </motion.header>

        <motion.article className="fw-letter" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.4, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}>
          {editing ? (
            <div className="fw-edit">
              <p className="fw-hint">Escribí la carta como quieras. Dejá una línea en blanco entre párrafos. Solo vos la podés cambiar; ella la ve tal cual la guardes.</p>
              <textarea value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus rows={18} placeholder={`${P.a.name}:\n\n…`} />
              <div className="fw-edit-row">
                <button className="fw-btn ghost" onClick={() => setEditing(false)} disabled={saving}>Cancelar</button>
                <button className="fw-btn" onClick={save} disabled={saving || !draft.trim()}><Check size={15} /> {saving ? 'Guardando…' : 'Guardar'}</button>
              </div>
            </div>
          ) : paragraphs.length ? (
            <div className="fw-text">
              {paragraphs.map((p, i) => (
                <motion.p
                  key={i}
                  className={i === 0 && p.length < 40 ? 'fw-greet' : i === paragraphs.length - 1 && p.length < 60 ? 'fw-sign' : undefined}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1.1, delay: 1 + i * 0.35 }}
                >
                  {p.split('\n').map((line, j, all) => (
                    <span key={j}>{line}{j < all.length - 1 && <br />}</span>
                  ))}
                </motion.p>
              ))}
            </div>
          ) : (
            <p className="fw-empty">{canWrite ? 'Todavía no hay carta. Tocá “Escribir la carta” para dejarla acá.' : 'Hay algo escrito para vos. Volvé en un ratito.'}</p>
          )}
        </motion.article>

        <footer className="fw-foot">
          {canWrite && !editing && <button className="fw-btn ghost" onClick={open}><PenLine size={15} /> {carta ? 'Cambiar la carta' : 'Escribir la carta'}</button>}
          <button className="fw-link" onClick={() => backend.signOut().then(() => location.reload())}><LogOut size={13} /> Salir</button>
        </footer>
      </main>
      {TRACKS.length > 0 && <Player />}
    </>
  )
}

/* ---------- Reproductor: las canciones de la carpeta src/audios/carta ---------- */
function Player() {
  const audio = useRef<HTMLAudioElement>(null)
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const [dur, setDur] = useState(0)
  const [metas, setMetas] = useState<Record<string, Meta>>({})
  const track = TRACKS[i]
  const meta = metas[track.id] ?? {}

  useEffect(() => {
    TRACKS.forEach((tr) => readMeta(tr).then((m) => setMetas((x) => ({ ...x, [tr.id]: m }))))
  }, [])
  useEffect(() => {
    const a = audio.current
    if (!a) return
    if (playing) a.play().catch(() => setPlaying(false))
    else a.pause()
  }, [playing, i])

  const go = (n: number) => { setI((n + TRACKS.length) % TRACKS.length); setT(0) }
  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const a = audio.current
    if (a && dur) a.currentTime = ((e.clientX - r.left) / r.width) * dur
  }

  return (
    <motion.aside className="fw-player" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1.2, delay: 1.2 }} aria-label="Canciones">
      <audio
        ref={audio}
        src={track.url}
        preload="metadata"
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onEnded={() => (i < TRACKS.length - 1 ? go(i + 1) : (setPlaying(false), go(0)))}
      />
      <div className={`fw-cover ${playing ? 'spin' : ''}`}>
        {meta.cover ? <img src={meta.cover} alt="" /> : <Sparkle size={26} />}
      </div>
      <div className="fw-track">
        <AnimatePresence mode="wait">
          <motion.div key={track.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
            <b>{meta.title || track.title}</b>
            <span>{meta.artist || track.artist || ' '}</span>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="fw-bar" onClick={seek} role="presentation">
        <i style={{ width: `${dur ? (t / dur) * 100 : 0}%` }} />
      </div>
      <div className="fw-times"><span>{fmtTime(t)}</span><span>{fmtTime(dur)}</span></div>
      <div className="fw-controls">
        {TRACKS.length > 1 && <button onClick={() => go(i - 1)} aria-label="Anterior"><SkipBack size={16} /></button>}
        <button className="fw-play" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pausa' : 'Reproducir'}>
          {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
        </button>
        {TRACKS.length > 1 && <button onClick={() => go(i + 1)} aria-label="Siguiente"><SkipForward size={16} /></button>}
      </div>
      {TRACKS.length > 1 && (
        <ol className="fw-list">
          {TRACKS.map((tr, n) => (
            <li key={tr.id}>
              <button className={n === i ? 'on' : ''} onClick={() => { go(n); setPlaying(true) }}>
                <span>{n + 1}</span> {metas[tr.id]?.title || tr.title}
              </button>
            </li>
          ))}
        </ol>
      )}
    </motion.aside>
  )
}

/* ---------- El cielo: estrellas que titilan y, cada tanto, una fugaz ---------- */
function StarField() {
  const cv = useRef<HTMLCanvasElement>(null)
  const calm = useCalmMotion()
  useEffect(() => {
    const canvas = cv.current!
    const ctx = canvas.getContext('2d')!
    const still = calm || matchMedia('(prefers-reduced-motion: reduce)').matches
    let W = 0, H = 0, raf = 0
    type Star = { x: number; y: number; r: number; p: number; s: number; c: string }
    let stars: Star[] = []
    let shoot: { x: number; y: number; vx: number; vy: number; life: number } | null = null
    let nextShoot = performance.now() + 6000
    const tints = ['255,255,255', '255,232,240', '226,232,255', '255,240,214']
    const resize = () => {
      const dpr = Math.min(2, devicePixelRatio || 1)
      W = innerWidth; H = innerHeight
      canvas.width = W * dpr; canvas.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.round((W * H) / 5200)
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        r: Math.random() < 0.06 ? 1.3 + Math.random() * 0.9 : 0.35 + Math.random() * 0.8,
        p: Math.random() * Math.PI * 2, s: 0.4 + Math.random() * 1.2,
        c: tints[(Math.random() * tints.length) | 0],
      }))
    }
    const draw = (now: number) => {
      ctx.clearRect(0, 0, W, H)
      for (const s of stars) {
        const a = still ? 0.75 : 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(s.p + (now / 1000) * s.s))
        ctx.fillStyle = `rgba(${s.c},${a})`
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill()
        if (s.r > 1.3) {
          const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 6)
          g.addColorStop(0, `rgba(${s.c},${a * 0.35})`); g.addColorStop(1, `rgba(${s.c},0)`)
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 6, 0, Math.PI * 2); ctx.fill()
        }
      }
      if (!still) {
        if (!shoot && now > nextShoot) {
          shoot = { x: Math.random() * W * 0.7, y: Math.random() * H * 0.35, vx: 7 + Math.random() * 4, vy: 2.5 + Math.random() * 2, life: 1 }
          nextShoot = now + 9000 + Math.random() * 12000
        }
        if (shoot) {
          const { x, y, vx, vy, life } = shoot
          const g = ctx.createLinearGradient(x, y, x - vx * 14, y - vy * 14)
          g.addColorStop(0, `rgba(255,255,255,${life})`); g.addColorStop(1, 'rgba(255,255,255,0)')
          ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.lineCap = 'round'
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - vx * 14, y - vy * 14); ctx.stroke()
          shoot.x += vx; shoot.y += vy; shoot.life -= 0.018
          if (shoot.life <= 0 || shoot.x > W + 50) shoot = null
        }
        raf = requestAnimationFrame(draw)
      }
    }
    resize()
    draw(performance.now())
    const onResize = () => { resize(); if (still) draw(performance.now()) }
    addEventListener('resize', onResize)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', onResize) }
  }, [calm])
  return <canvas ref={cv} className="fw-stars" aria-hidden />
}
