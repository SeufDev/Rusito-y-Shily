import { motion } from 'motion/react'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { backend } from '../lib/backend'
import { cachedPeople } from '../lib/store'
import { Art } from './Art'

/** Lo que se le dice a Shil cada vez que elige contraseña. */
export function CuidaTuClave() {
  return (
    <div className="clave-care">
      <ShieldCheck size={18} strokeWidth={1.8} />
      <p>
        <b>Esta contraseña es solo tuya.</b> Nadie más la sabe: desde ahora este lugar es solo para vos.
        Cuidala mucho: anotala en un lugar seguro (un papelito bien guardado o el gestor de contraseñas del celu) y no se la pases a nadie.
        Si algún día te la olvidás, abajo de la entrada hay un botón para pedir una nueva.
      </p>
    </div>
  )
}

/** Elegir contraseña: dos veces, mínimo 8 letras. `preview` no guarda nada (para que Rodri vea cómo es). */
export function ClaveForm({ onSaved, label = 'Guardar mi contraseña', preview, after }: { onSaved: (clave: string) => void; label?: string; preview?: boolean; after?: (clave: string) => Promise<void> }) {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const short = a.length > 0 && a.length < 8
  const differ = b.length > 0 && a !== b
  const ok = a.length >= 8 && a === b
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ok) return
    if (preview) { onSaved(a); return }
    setBusy(true); setErr('')
    try {
      const saved = await backend.nuevaClave(a)
      if (!saved) { setErr('No se pudo guardar. Probá de nuevo en un ratito.'); return }
      if (after) await after(a)
      onSaved(a)
    } catch (e) {
      setErr(`No se pudo guardar (${(e as Error).message}). Probá de nuevo en un ratito.`)
    } finally { setBusy(false) }
  }
  return (
    <form className="clave-form" onSubmit={submit}>
      <div className="clave-field">
        <input className="input lock-input" type={show ? 'text' : 'password'} placeholder="Tu contraseña nueva" autoComplete="new-password" value={a} onChange={(e) => { setA(e.target.value); setErr('') }} aria-label="Contraseña nueva" autoFocus />
        <button type="button" className="icon-btn clave-eye" onClick={() => setShow(!show)} aria-label={show ? 'Ocultar' : 'Mostrar'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
      </div>
      <input className="input lock-input" type={show ? 'text' : 'password'} placeholder="Otra vez, para estar segura" autoComplete="new-password" value={b} onChange={(e) => { setB(e.target.value); setErr('') }} aria-label="Repetir contraseña" />
      <p className="hint">{err || (short ? 'Que tenga por lo menos 8 letras o números.' : differ ? 'Todavía no coinciden.' : ok ? 'Perfecto.' : ' ')}</p>
      <button className="btn primary" disabled={!ok || busy}>{busy ? 'Guardando…' : label}</button>
    </form>
  )
}

/** La primera vez que Shil entra después del cambio: elige su contraseña antes de pasar. */
export function PrimeraClave({ onDone, preview }: { onDone: () => void; preview?: boolean }) {
  const [P] = useState(cachedPeople)
  const [done, setDone] = useState(false)
  return (
    <div className="center-screen clave-screen">
      <motion.div className="lock clave-box" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
        <Art lottie={P.a.animal} size={72} />
        {!done ? (
          <>
            <h1 className="display">Bienvenida a tu refugio</h1>
            <p className="muted">Antes de entrar, elegí una contraseña nueva. Es la que vas a usar de ahora en adelante.</p>
            <CuidaTuClave />
            <ClaveForm preview={preview} onSaved={() => setDone(true)} />
            {preview && <p className="small muted">Vista previa: esto no guarda nada.</p>}
          </>
        ) : (
          <>
            <h1 className="display">Listo</h1>
            <p className="muted">Tu contraseña quedó guardada. Este lugar es tuyo.</p>
            <button className="btn primary" onClick={onDone}>Entrar</button>
          </>
        )}
      </motion.div>
    </div>
  )
}
