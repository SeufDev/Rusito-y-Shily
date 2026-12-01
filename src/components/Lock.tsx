import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { backend } from '../lib/backend'
import { avisarOlvido, avisoReciente } from '../lib/aviso'
import { DEMO, DEMO_PASSWORDS, PREVIEW_RODRI, type Who } from '../lib/config'
import { cachedPeople } from '../lib/store'
import { Art } from './Art'
import { ClaveForm, CuidaTuClave } from './Clave'

type View = 'entrar' | 'olvido' | 'avisado' | 'nueva'

/** Entrada al refugio: es de Shil, con su propia contraseña. */
export function Lock({ onOpen }: { onOpen: (w: Who) => void }) {
  const [who, setWho] = useState<Who>('a')
  const [pw, setPw] = useState('')
  const [why, setWhy] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'no' | 'down'>('idle')
  const [view, setView] = useState<View>('entrar')
  const [sending, setSending] = useState(false)
  const [sendErr, setSendErr] = useState('')
  const [P] = useState(cachedPeople)
  // si Rodri le habilitó una contraseña nueva, se le ofrece apenas llega
  useEffect(() => { backend.estado().then((e) => e?.resetOpen && setView('nueva')) }, [])
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setState('busy')
    // Nunca queda "Abriendo…" para siempre: si la base no contesta, se avisa.
    const timeout = new Promise<'slow'>((r) => setTimeout(() => r('slow'), 15000))
    const res = await Promise.race([backend.signIn(who, pw).catch((e) => { setWhy(e?.message || ''); return 'down' as const }), timeout])
    if (res === true) onOpen(who)
    else setState(res === 'slow' || res === 'down' ? 'down' : 'no')
  }
  const avisar = async () => {
    setSending(true); setSendErr('')
    try { await avisarOlvido(); setView('avisado') }
    catch { setSendErr('No pude mandar el aviso. Revisá la conexión y probá de nuevo.') }
    finally { setSending(false) }
  }
  return (
    <div className="center-screen">
      <motion.div className="lock" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <Art lottie={P[who].animal} size={72} />
        <h1 className="display">{who === 'a' ? `Hola, ${P.a.name}` : 'Vista previa'}</h1>
        <p className="muted">{who === 'a' ? 'Tu refugio. Un lugar para estar con vos.' : `Entrás como ${P.b.name} para ver cómo quedó.`}</p>
        <AnimatePresence mode="wait">
          {view === 'entrar' && (
            <motion.form key="pw" className="lock-form" onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <motion.input
                className="input lock-input"
                type="password"
                placeholder="Tu contraseña"
                autoComplete="current-password"
                value={pw}
                autoFocus
                onChange={(e) => { setPw(e.target.value); setState('idle') }}
                animate={state === 'no' ? { x: [0, -6, 6, -4, 4, 0] } : {}}
                transition={{ duration: 0.4 }}
                aria-label="Contraseña"
              />
              <button className="btn primary" disabled={!pw || state === 'busy'}>{state === 'busy' ? 'Abriendo…' : 'Entrar'}</button>
              <p className="hint">{state === 'no' ? 'Mmm, esa no es. Probá de nuevo, sin apuro.' : state === 'down' ? `No pude conectar${why ? ` (${why})` : ''}. Probá de nuevo en un ratito.` : DEMO ? `Vista previa: la clave es "${DEMO_PASSWORDS[who]}".` : ' '}</p>
              {who === 'a' && <button type="button" className="door-link" onClick={() => setView('olvido')}>Me olvidé mi contraseña</button>}
              {PREVIEW_RODRI && (
                <button type="button" className="small muted link-soft lock-swap" onClick={() => { setWho(who === 'a' ? 'b' : 'a'); setPw(''); setState('idle') }}>
                  {who === 'a' ? `Soy ${P.b.name} (vista previa)` : `Volver a la entrada de ${P.a.name}`}
                </button>
              )}
            </motion.form>
          )}
          {view === 'olvido' && (
            <motion.div key="olvido" className="lock-form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <p>Le pasa a cualquiera. Tranqui.</p>
              <p className="small muted">Si tocás el botón, le llega un aviso a {P.b.name} para que te habilite una contraseña nueva. No ve nada de lo tuyo: solo abre la puerta para que elijas otra. Cuando esté lista, al volver acá te va a aparecer para elegirla.</p>
              <button className="btn primary" disabled={sending} onClick={avisar}>{sending ? 'Mandando…' : avisoReciente() ? 'Mandar el aviso otra vez' : 'Pedir una contraseña nueva'}</button>
              <p className="hint">{sendErr || ' '}</p>
              <button className="btn ghost small" onClick={() => setView('entrar')}><ArrowLeft size={14} /> Volver</button>
            </motion.div>
          )}
          {view === 'avisado' && (
            <motion.div key="avisado" className="lock-form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Art lottie="1f48c" size={56} />
              <p>Listo, el aviso salió.</p>
              <p className="small muted">Puede tardar un poquito. Cuando esté habilitada, entrá a la web de nuevo y te va a aparecer para elegir tu contraseña nueva.</p>
              <button className="btn ghost small" onClick={() => setView('entrar')}><ArrowLeft size={14} /> Volver</button>
            </motion.div>
          )}
          {view === 'nueva' && (
            <motion.div key="nueva" className="lock-form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <p>Ya podés elegir tu contraseña nueva.</p>
              <CuidaTuClave />
              <ClaveForm
                label="Guardar y entrar"
                after={async (clave) => { await backend.signIn('a', clave) }}
                onSaved={() => onOpen('a')}
              />
              <button className="btn ghost small" onClick={() => setView('entrar')}>Me acordé la de antes</button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
