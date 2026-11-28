import { Download, LogOut } from 'lucide-react'
import { useState } from 'react'
import { Art } from '../components/Art'
import { PageHead, useToast } from '../components/ui'
import { backend } from '../lib/backend'
import { DEMO, type Who } from '../lib/config'
import { setCalmMotion, useCalmMotion } from '../lib/motion'
import { usePeople, useStore, useItems } from '../lib/store'
import { SECTIONS } from '../components/Nav'
import { useSections, type SectionState } from '../lib/sections'
import { useHomePrefs, WIDGETS } from '../lib/prefs'
import { exportAll } from '../lib/exportar'
import { lateNight, minimal } from '../lib/hogar'
import { searchCity, type Place } from '../lib/weather'

const AVATARS = ['1f98a', '1f431', '1f43c', '1f43b', '1f981', '1f43a', '1f42e', '1f438', '1f984', '1f427', '1f994', '1f9a6', '1f9a5', '1f422', '1f424', '1f98b', '1f407', '1f426', '1f989', '1f42c']

export default function Settings() {
  const isMin = minimal.use()
  const late = lateNight.use()
  const { settings, saveSettings, me, items } = useStore()
  const { shows, toggle } = useHomePrefs()
  const [exporting, setExporting] = useState('')
  const { P } = usePeople()
  const calm = useCalmMotion()
  const toast = useToast()
  const [names, setNames] = useState({ a: P.a.name, b: P.b.name })
  const { get } = useSections()
  const profiles = useItems<{ who: Who; tz: string }>('profile')
  const tzOf = (w: Who) => profiles.find((p) => p.data.who === w)?.data.tz
  const startTz = settings.startTz ?? tzOf('b')
  const setSection = (id: string, st: SectionState) => saveSettings({ sections: { ...settings.sections, [id]: st } })
  const savePerson = (w: Who, patch: Partial<(typeof P)['a']>) =>
    saveSettings({ people: { ...settings.people, [w]: { ...settings.people[w], ...patch } } })
  return (
    <div className="stack-l narrow">
      <PageHead art={{ img: 'key' }} title="Ajustes" />
      <section className="card stack-m">
        <h3 className="section-t">Nosotros</h3>
        {(['a', 'b'] as const).map((w) => (
          <div key={w} className="stack-s">
            <div className="row gap-s">
              <Art lottie={P[w].animal} size={40} play="still" />
              <input className="input grow" value={names[w]} onChange={(e) => setNames({ ...names, [w]: e.target.value })} onBlur={() => names[w].trim() && savePerson(w, { name: names[w].trim() })} aria-label="Nombre" />
            </div>
            <div className="avatar-row">
              {AVATARS.map((a) => (
                <button key={a} className={`avatar-opt ${P[w].animal === a ? 'on' : ''}`} onClick={() => savePerson(w, { animal: a })}><Art lottie={a} size={30} play="still" /></button>
              ))}
            </div>
          </div>
        ))}
      </section>
      <section className="card stack-m">
        <h3 className="section-t">Fechas</h3>
        <div className="row gap-s wrap">
          <label className="field grow">Empezamos el
            <input className="input" type="date" value={settings.start} onChange={(e) => e.target.value && saveSettings({ start: e.target.value })} />
          </label>
          <label className="field">a las
            <input className="input" type="time" value={settings.startTime ?? '14:00'} onChange={(e) => e.target.value && saveSettings({ startTime: e.target.value, startTz: Intl.DateTimeFormat().resolvedOptions().timeZone })} />
          </label>
        </div>
        {startTz && <p className="small muted">Esa hora cuenta en el huso horario de {startTz === tzOf('a') && startTz !== tzOf('b') ? P.a.name : startTz === tzOf('b') ? P.b.name : 'quien la guardó'} ({startTz.replace(/_/g, ' ')}).</p>}
        <p className="small muted">El próximo encuentro ahora se anota en la Agenda, como “Nos vemos”.</p>
      </section>
      <section className="card stack-m">
        <h3 className="section-t">Secciones</h3>
        <p className="small muted">Para arreglar una sección tranquilo: “Solo yo” la esconde para {P[me === 'a' ? 'b' : 'a'].name} mientras la trabajás, y “Apagada” la saca para los dos. Nada se borra.</p>
        <div className="stack-s">
          {SECTIONS.filter((x) => x.id).map(({ id, label, icon: Icon }) => {
            const st = get(id!)
            const val = st === 'on' ? 'on' : st === 'off' ? 'off' : st === me ? 'me' : 'other'
            return (
              <div key={id} className="row between gap-m section-row">
                <span className="row gap-s"><Icon size={18} strokeWidth={1.7} /> <b>{label}</b>{val === 'other' && <span className="small muted">(la está preparando {P[st as Who].name})</span>}</span>
                <div className="mini-seg" role="radiogroup" aria-label={label}>
                  {([['on', 'Los dos'], ['me', 'Solo yo'], ['off', 'Apagada']] as const).map(([v, l]) => (
                    <button key={v} role="radio" aria-checked={val === v} className={val === v ? 'on' : ''} onClick={() => setSection(id!, v === 'me' ? me : v)}>{l}</button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </section>
      <CityPicker />
      <section className="card stack-m">
        <h3 className="section-t">Qué ves en Hoy</h3>
        <p className="small muted">Es solo para vos: {P[me === 'a' ? 'b' : 'a'].name} elige lo suyo.</p>
        <div className="chips">
          {WIDGETS.map((w) => <button key={w.id} className={`chip ${shows(w.id) ? 'on' : ''}`} onClick={() => toggle(w.id)}>{w.label}</button>)}
        </div>
      </section>
      <section className="card stack-m">
        <h3 className="section-t">Guardar una copia de todo</h3>
        <p className="small muted">Baja un .zip con todo lo que ves acá (cartas, recuerdos con sus fotos, agenda, listas, juegos…) para guardarlo donde quieras. Lo privado de {P[me === 'a' ? 'b' : 'a'].name} no entra.</p>
        <button className="btn ghost" disabled={!!exporting} onClick={async () => {
          try { await exportAll([...items.values()], me, settings.people, setExporting); toast({ text: 'Copia descargada', art: { lottie: '1f381' } }) }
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
          <span><b>Modo minimalista</b><br /><span className="small muted">Esconde todo menos lo esencial: Hoy, Hogar, Cartas y Refugio. Para los días en que ver mucho junto abruma.</span></span>
          <input type="checkbox" className="switch" checked={isMin} onChange={(e) => minimal.set(e.target.checked)} />
        </label>
        <label className="row between gap-m toggle-row">
          <span><b>Noche de verdad</b><br /><span className="small muted">De 23 a 5, todo se apaga un poco: letras más grandes, sin brillos ni movimiento.</span></span>
          <input type="checkbox" className="switch" checked={late} onChange={(e) => lateNight.set(e.target.checked)} />
        </label>
        <div className="row between gap-m wrap">
          <span>Entraste como <b>{P[me].name}</b>, con tu propia clave.</span>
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
      <p className="small muted">{mine?.data.place ? <>Ahora: <b>{mine.data.place.name}</b>{mine.data.place.region ? `, ${mine.data.place.region}` : ''}. </> : null}Se usa solo la ciudad (nunca tu ubicación exacta) para mostrar el clima de los dos en Hoy. Se actualiza cada vez que entran.</p>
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
