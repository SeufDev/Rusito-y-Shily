import { AnimatePresence, motion } from 'motion/react'
import { Mic, Pause, Play, Square, Trash2, Upload } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { backend, type Item } from '../../lib/backend'
import type { Who } from '../../lib/config'
import { fmtDay, dayKey } from '../../lib/dates'
import { useItems, usePeople, useStore } from '../../lib/store'
import { Art } from '../Art'
import { Empty, Modal, useToast } from '../ui'

/* ---------- Audios guardados para esos momentos ---------- */
export const MOMENTS = [
  { id: 'respirar', label: 'Respirá conmigo', art: { img: 'wind_face' } },
  { id: 'dormir', label: 'Para dormir', art: { lottie: '1f634' } },
  { id: 'feo', label: 'Para un día feo', art: { lottie: '1f90d' } },
  { id: 'reir', label: 'Para reírte', art: { lottie: '1f60a' } },
  { id: 'siempre', label: 'Cuando quieras', art: { lottie: '1f497' } },
] as const
type Moment = (typeof MOMENTS)[number]['id']
type Voice = { to: Who; title: string; moment: Moment; ref: string; secs?: number }

function useUrl(ref?: string) {
  const [url, setUrl] = useState<string>()
  useEffect(() => { if (ref) backend.photoUrl(ref).then(setUrl) }, [ref])
  return url
}
function VoiceRow({ v, mine }: { v: Item<Voice>; mine?: boolean }) {
  const { remove } = useStore()
  const url = useUrl(v.data.ref)
  const a = useRef<HTMLAudioElement>(null)
  const [on, setOn] = useState(false)
  return (
    <div className="voice-row">
      <button className="voice-play" disabled={!url} onClick={() => { if (on) a.current?.pause(); else { window.dispatchEvent(new Event('nl-player-pause')); a.current?.play() } }} aria-label={on ? 'Pausar' : 'Escuchar'}>
        {on ? <Pause size={18} /> : <Play size={18} />}
      </button>
      <div className="grow">
        <b>{v.data.title || MOMENTS.find((m) => m.id === v.data.moment)?.label}</b>
        <p className="small muted">{MOMENTS.find((m) => m.id === v.data.moment)?.label}{v.data.secs ? ` · ${Math.max(1, Math.round(v.data.secs / 60))} min` : ''}</p>
      </div>
      {mine && <button className="icon-btn" onClick={() => remove(v.id)} aria-label="Borrar audio"><Trash2 size={15} /></button>}
      {url && <audio ref={a} src={url} preload="none" onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => setOn(false)} />}
    </div>
  )
}

export function Voices() {
  const { me } = useStore()
  const { other, P } = usePeople()
  const all = useItems<Voice>('comfortaudio')
  const forMe = all.filter((v) => v.data.to === me)
  const fromMe = all.filter((v) => v.author === me)
  const [rec, setRec] = useState(false)
  return (
    <div className="stack-l">
      {forMe.length ? (
        MOMENTS.map((m) => {
          const list = forMe.filter((v) => v.data.moment === m.id)
          if (!list.length) return null
          return (
            <section key={m.id} className="stack-s">
              <h3 className="section-t row gap-s"><Art {...m.art} size={24} play="still" /> {m.label}</h3>
              <div className="card stack-s">{list.map((v) => <VoiceRow key={v.id} v={v} />)}</div>
            </section>
          )
        })
      ) : (
        <Empty art={{ lottie: '1f4ac' }}>Acá van a estar los audios que {P[other].name} te deje: su voz para respirar, para dormir o para un día feo.</Empty>
      )}
      <div className="card stack-m">
        <div className="row between wrap gap-s">
          <p className="muted">Dejale a {P[other].name} tu voz para cuando la necesite.</p>
          <button className="btn primary" onClick={() => setRec(true)}><Mic size={15} /> Grabar un audio</button>
        </div>
        {fromMe.length > 0 && <div className="stack-s">{fromMe.map((v) => <VoiceRow key={v.id} v={v} mine />)}</div>}
      </div>
      <Recorder open={rec} onClose={() => setRec(false)} />
    </div>
  )
}

function pickType() {
  const opts = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']
  return opts.find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(t)) ?? ''
}
function Recorder({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { add } = useStore()
  const { other, P } = usePeople()
  const toast = useToast()
  const [moment, setMoment] = useState<Moment>('feo')
  const [title, setTitle] = useState('')
  const [blob, setBlob] = useState<Blob | null>(null)
  const [secs, setSecs] = useState(0)
  const [state, setState] = useState<'idle' | 'rec' | 'saving'>('idle')
  const [err, setErr] = useState('')
  const mr = useRef<MediaRecorder | null>(null)
  const started = useRef(0)
  const preview = useMemo(() => (blob ? URL.createObjectURL(blob) : undefined), [blob])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])
  useEffect(() => {
    if (state !== 'rec') return
    const t = setInterval(() => {
      const s = Math.round((Date.now() - started.current) / 1000)
      setSecs(s)
      if (s >= 300) mr.current?.stop()
    }, 500)
    return () => clearInterval(t)
  }, [state])
  const start = async () => {
    setErr('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const type = pickType()
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined)
      const chunks: Blob[] = []
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        setBlob(new Blob(chunks, { type: r.mimeType || type || 'audio/webm' }))
        setState('idle')
      }
      mr.current = r
      started.current = Date.now()
      setSecs(0)
      r.start()
      setState('rec')
    } catch {
      setErr('No pude usar el micrófono. Fijate que el navegador tenga permiso, o subí un audio que ya tengas.')
    }
  }
  const save = async () => {
    if (!blob) return
    setState('saving')
    try {
      const type = blob.type || 'audio/webm'
      const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : type.includes('mpeg') ? 'mp3' : 'webm'
      const ref = await backend.uploadFile(blob, type.split(';')[0], ext)
      await add<Voice>('comfortaudio', { to: other, title: title.trim(), moment, ref, secs: secs || undefined })
      toast({ text: `Guardado para ${P[other].name}`, art: { lottie: '1f4ac' } })
      setBlob(null); setTitle(''); setSecs(0)
      onClose()
    } catch (e) {
      setErr('No se pudo guardar el audio. Probá de nuevo en un ratito.')
      console.error(e)
    }
    setState('idle')
  }
  return (
    <Modal open={open} onClose={() => { if (state !== 'rec') onClose() }} label="Grabar un audio">
      <h2 className="display">Un audio para {P[other].name}</h2>
      <div className="stack-m mt-m">
        <div className="chips">{MOMENTS.map((m) => <button key={m.id} className={`chip ${moment === m.id ? 'on' : ''}`} onClick={() => setMoment(m.id)}>{m.label}</button>)}</div>
        <input className="input" placeholder="Nombre (opcional): “Respiremos juntos”, “Un cuento”…" value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="rec-box">
          {state === 'rec' ? (
            <>
              <span className="rec-dot" /> <b>Grabando · {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</b>
              <button className="btn primary small" onClick={() => mr.current?.stop()}><Square size={13} /> Terminar</button>
            </>
          ) : blob ? (
            <>
              <audio src={preview} controls className="grow" />
              <button className="btn ghost small" onClick={() => setBlob(null)}>Otra vez</button>
            </>
          ) : (
            <>
              <button className="btn primary" onClick={start}><Mic size={15} /> Empezar a grabar</button>
              <label className="btn ghost small"><Upload size={14} /> Subir uno<input type="file" accept="audio/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) { setBlob(f); setSecs(0) } }} /></label>
            </>
          )}
        </div>
        {err && <p className="small" style={{ color: 'var(--accent)' }}>{err}</p>}
        <button className="btn primary" disabled={!blob || state !== 'idle'} onClick={save}>{state === 'saving' ? 'Guardando…' : 'Guardar'}</button>
        <p className="small muted">Hasta 5 minutos. Hablale tranqui, como si estuvieras al lado.</p>
      </div>
    </Modal>
  )
}

/* ---------- Cartas "abrir cuando…" a mano ---------- */
type Letter = { to: Who; title: string; lock: string; when?: string; body?: string; openedAt?: string }
export function OpenWhen() {
  const { me, update } = useStore()
  const { name, other, P } = usePeople()
  const list = useItems<Letter>('letter').filter((l) => l.data.to === me && l.data.lock === 'when')
  const [open, setOpen] = useState<Item<Letter> | null>(null)
  return (
    <div className="stack-l">
      {list.length ? (
        <div className="letters">
          {list.map((l) => (
            <button key={l.id} className="card letter-card" onClick={() => { setOpen(l); if (!l.data.openedAt) update<Letter>(l.id, { ...l.data, openedAt: new Date().toISOString() }) }}>
              <Art img="love_letter" size={40} />
              <span className="grow"><b>Abrir cuando {l.data.when}</b><span className="small muted">{l.data.title} · de {name(l.author)}</span></span>
            </button>
          ))}
        </div>
      ) : (
        <Empty art={{ img: 'love_letter' }}>Cuando {P[other].name} te escriba una carta “abrir cuando…”, la vas a tener a mano acá.</Empty>
      )}
      <p className="small muted center">Para escribirle una a {P[other].name}, andá a <Link to="/cartas">Cartas</Link> y elegí “Abrir cuando…”.</p>
      <Modal open={!!open} onClose={() => setOpen(null)} label="Carta" wide>
        {open && (
          <article className="paper stack-m">
            <p className="eyebrow">Abrir cuando {open.data.when}</p>
            <h2 className="display">{open.data.title}</h2>
            <p className="paper-body">{open.data.body}</p>
            <p className="small muted">— {name(open.author)}</p>
          </article>
        )}
      </Modal>
    </div>
  )
}

/* ---------- Avisarle tranquilo que estoy en el Refugio ---------- */
export function Accompany() {
  const { add, me } = useStore()
  const { other, P } = usePeople()
  const mine = useItems<{ at: string }>('refugenote').filter((n) => n.author === me)
  const lastAt = mine.at(-1)?.data.at
  const recent = lastAt ? Date.now() - new Date(lastAt).getTime() < 30 * 60_000 : false
  const [sent, setSent] = useState(false)
  return (
    <div className="card center stack-m accompany">
      <Art lottie="1fac2" size={86} />
      <AnimatePresence mode="wait">
        {sent || recent ? (
          <motion.div key="ok" className="stack-s" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h2 className="display">Le llegó un aviso tranquilo</h2>
            <p className="muted">{P[other].name} sabe que estás acá. No tenés que explicarle nada ni contestar nada.</p>
          </motion.div>
        ) : (
          <motion.div key="ask" className="stack-m" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <h2 className="display">¿Querés que {P[other].name} sepa que estás acá?</h2>
            <p className="muted">Le llega un aviso suave: que estás un ratito en el Refugio. No le cuenta qué pasa, y no hace falta que contestes.</p>
            <button className="btn primary" onClick={async () => { await add('refugenote', { at: new Date().toISOString(), day: dayKey() }); setSent(true) }}>Avisarle</button>
          </motion.div>
        )}
      </AnimatePresence>
      {lastAt && <p className="small muted">Último aviso: {fmtDay(dayKey(new Date(lastAt)), { day: 'numeric', month: 'long' })}</p>}
    </div>
  )
}
