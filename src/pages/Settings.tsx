import { Download, LogOut } from 'lucide-react'
import { useState } from 'react'
import { Art } from '../components/Art'
import { ClaveForm, CuidaTuClave, PrimeraClave } from '../components/Clave'
import { PageHead, useToast } from '../components/ui'
import { backend } from '../lib/backend'
import { DEMO, type Who } from '../lib/config'
import { setCalmMotion, useCalmMotion } from '../lib/motion'
import { usePeople, useStore, useItems } from '../lib/store'
import { exportAll } from '../lib/exportar'
import { lateNight } from '../lib/hogar'
import { searchCity, type Place } from '../lib/weather'

const AVATARS = ['1f98a', '1f431', '1f43c', '1f43b', '1f981', '1f43a', '1f42e', '1f438', '1f984', '1f427', '1f994', '1f9a6', '1f9a5', '1f422', '1f424', '1f98b', '1f407', '1f426', '1f989', '1f42c']

export default function Settings() {
  const late = lateNight.use()
  const { settings, saveSettings, me, items } = useStore()
  const [exporting, setExporting] = useState('')
  const { P } = usePeople()
  const calm = useCalmMotion()
  const toast = useToast()
  const [changing, setChanging] = useState(false)
  const [peek, setPeek] = useState(false)
  const setAnimal = (animal: string) => saveSettings({ people: { ...settings.people, a: { ...settings.people.a, animal } } })
  if (peek) return <div className="peek-wrap"><PrimeraClave preview onDone={() => setPeek(false)} /><button className="btn ghost small peek-x" onClick={() => setPeek(false)}>Cerrar la vista previa</button></div>
  return (
    <div className="stack-l narrow">
      <PageHead art={{ img: 'key' }} title="Ajustes" />
      {me === 'b' && (
        <section className="card stack-m soft-note">
          <h3 className="section-t">Vista previa (esto lo ves solo vos)</h3>
          <p className="small">Estás viendo el refugio como lo va a ver {P.a.name}. Lo suyo que es privado no aparece. Cuando des el ok, tu entrada se cierra y queda solo ella.</p>
          <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setPeek(true)}>Ver la pantalla de contraseña que le aparece la primera vez</button>
        </section>
      )}
      <section className="card stack-m">
        <h3 className="section-t">Tu animalito</h3>
        <div className="row gap-s"><Art lottie={P.a.animal} size={48} play="still" /><span className="muted small">El que te acompaña en el inicio y en la entrada.</span></div>
        <div className="avatar-row">
          {AVATARS.map((x) => (
            <button key={x} className={`avatar-opt ${P.a.animal === x ? 'on' : ''}`} onClick={() => setAnimal(x)}><Art lottie={x} size={30} play="still" /></button>
          ))}
        </div>
      </section>
      <CityPicker />
      {me === 'a' && (
        <section className="card stack-m">
          <h3 className="section-t">Mi contraseña</h3>
          {!changing ? (
            <>
              <p className="small muted">Solo vos la sabés. Si querés, la podés cambiar cuando quieras.</p>
              <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setChanging(true)}>Cambiar mi contraseña</button>
            </>
          ) : (
            <>
              <CuidaTuClave />
              <ClaveForm label="Guardar la nueva" onSaved={() => { setChanging(false); toast({ text: 'Tu contraseña nueva quedó guardada', art: { img: 'key' } }) }} />
              <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setChanging(false)}>Mejor no</button>
            </>
          )}
        </section>
      )}
      <section className="card stack-m">
        <h3 className="section-t">Guardar una copia de todo</h3>
        <p className="small muted">Baja un .zip con lo tuyo (diario, tablero, plantas, lo que escribiste en el refugio…) para guardarlo donde quieras.</p>
        <button className="btn ghost" disabled={!!exporting} onClick={async () => {
          try { await exportAll([...items.values()].filter((i) => i.author === me || i.kind === 'settings'), me, settings.people, setExporting); toast({ text: 'Copia descargada', art: { lottie: '1f381' } }) }
          catch (e) { toast({ text: `No se pudo armar la copia (${(e as Error).message})` }) }
          finally { setExporting('') }
        }}><Download size={15} /> {exporting || 'Descargar copia (.zip)'}</button>
      </section>
      <section className="card stack-m">
        <h3 className="section-t">En este dispositivo</h3>
        <label className="row between gap-m toggle-row">
          <span><b>Movimiento tranquilo</b><br /><span className="small muted">Menos animaciones, nada que salte. Ideal para días sensibles.</span></span>
          <input type="checkbox" className="switch" checked={calm} onChange={(e) => setCalmMotion(e.target.checked)} />
        </label>
        <label className="row between gap-m toggle-row">
          <span><b>Noche de verdad</b><br /><span className="small muted">De 23 a 5, todo se apaga un poco: letras más grandes, sin brillos ni movimiento.</span></span>
          <input type="checkbox" className="switch" checked={late} onChange={(e) => lateNight.set(e.target.checked)} />
        </label>
        <div className="row between gap-m wrap">
          <span>{me === 'a' ? 'Entraste con tu contraseña.' : `Entraste como ${P.b.name} (vista previa).`}</span>
          <button className="btn ghost small" onClick={async () => { await backend.signOut(); location.reload() }}><LogOut size={15} /> Cerrar sesión</button>
        </div>
        {DEMO && (
          <button className="btn ghost small" onClick={() => { localStorage.removeItem('nl-demo-items'); localStorage.removeItem('nl-achievements-seen'); toast({ text: 'Vista previa reiniciada' }); setTimeout(() => location.reload(), 600) }}>
            Reiniciar la vista previa
          </button>
        )}
      </section>
      <p className="small muted center">Animaciones: Noto Emoji de Google (CC BY 4.0). Ilustraciones 3D: Fluent Emoji de Microsoft (MIT).</p>
    </div>
  )
}

/* Ciudad para el clima: solo la ciudad, nunca la ubicación exacta. */
function CityPicker() {
  const { me, update } = useStore()
  const toast = useToast()
  const profiles = useItems<{ who: Who; tz: string; place?: Place }>('profile')
  const mine = profiles.find((p) => p.data.who === me)
  const [q, setQ] = useState('')
  const [res, setRes] = useState<Place[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const search = async () => {
    setBusy(true); setErr('')
    try { setRes(await searchCity(q.trim())) } catch (e) { setErr(`No pude buscar (${(e as Error).message}). Probá de nuevo.`) } finally { setBusy(false) }
  }
  const pick = async (p: Place | undefined) => {
    if (!mine) return
    const data = { ...mine.data, place: p }
    if (!p) delete data.place
    await update(mine.id, data)
    setRes(null); setQ('')
    toast({ text: p ? `Listo: el clima de ${p.name}` : 'Sacaste tu ciudad' })
  }
  return (
    <section className="card stack-m">
      <h3 className="section-t">Mi ciudad, para el clima</h3>
      <p className="small muted">{mine?.data.place ? <>Ahora: <b>{mine.data.place.name}</b>{mine.data.place.region ? `, ${mine.data.place.region}` : ''}. </> : null}Se usa solo la ciudad (nunca tu ubicación exacta) para el saludo del inicio y las estaciones.</p>
      <form className="row gap-s" onSubmit={(e) => { e.preventDefault(); if (q.trim().length > 1) search() }}>
        <input className="input grow" placeholder="Escribí tu ciudad…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn primary" disabled={busy || q.trim().length < 2}>{busy ? 'Buscando…' : 'Buscar'}</button>
      </form>
      {err && <p className="small muted">{err}</p>}
      {res && (res.length ? (
        <div className="chips">
          {res.map((p) => <button key={`${p.lat},${p.lon}`} className="chip" onClick={() => pick(p)}>{p.name}{p.region ? `, ${p.region}` : ''}{p.country ? ` (${p.country})` : ''}</button>)}
        </div>
      ) : <p className="small muted">No encontré esa ciudad. Probá escribirla de otra forma.</p>)}
      {mine?.data.place && <button className="btn ghost small" onClick={() => pick(undefined)}>Sacar mi ciudad</button>}
    </section>
  )
}
