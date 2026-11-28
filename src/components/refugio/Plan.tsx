import { Lock, Pencil, Share2 } from 'lucide-react'
import { useState } from 'react'
import { useItems, usePeople, useStore } from '../../lib/store'
import { Art } from '../Art'
import { useToast } from '../ui'

/** Su plan para días difíciles: lo arma en un día tranquilo, para solo leerlo en uno feo. */
const FIELDS = [
  { id: 'senales', t: 'Cómo me doy cuenta de que se viene un mal momento', ph: 'Duermo mal, me cuesta comer, reviso todo muchas veces…', art: { lottie: '1f440' } },
  { id: 'ayuda', t: 'Lo que me ayuda', ph: 'Una ducha caliente, salir a caminar, mi playlist, que me hablen de otra cosa…', art: { lottie: '1f90d' } },
  { id: 'no', t: 'Lo que no me ayuda', ph: 'Que me pregunten mucho por qué, quedarme en la cama todo el día…', art: { img: 'cloud' } },
  { id: 'otro', t: 'Lo que me sirve que haga el otro', ph: 'Que me mande un audio, que no me deje en visto, que me dé espacio un rato…', art: { lottie: '1fac2' } },
  { id: 'personas', t: 'A quién puedo escribirle', ph: 'Nombres y cómo contactarlos', art: { lottie: '1f4ac' } },
  { id: 'calma', t: 'Lugares o cosas que me calman', ph: 'Mi cuarto, la plaza, el gato, una serie de siempre…', art: { img: 'potted_plant' } },
  { id: 'terapia', t: 'Lo que me recomienda mi terapeuta', ph: 'Si tenés, lo que te dijo que hagas en esos momentos', art: { img: 'books' } },
  { id: 'decirme', t: 'Lo que me quiero decir a mí en ese momento', ph: 'Una frase tuya para vos', art: { lottie: '1f31f' } },
]
type Plan = { fields: Record<string, string>; private: boolean }

export function DayPlan() {
  const { add, update, me } = useStore()
  const { other, P } = usePeople()
  const toast = useToast()
  const plans = useItems<Plan>('plan')
  const mine = plans.find((p) => p.author === me)
  const theirs = plans.find((p) => p.author === other && !p.data.private)
  const [edit, setEdit] = useState(!mine)
  const [f, setF] = useState<Record<string, string>>(mine?.data.fields ?? {})
  const filled = FIELDS.filter((x) => mine?.data.fields[x.id]?.trim())
  const save = async () => {
    const fields = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v))
    if (mine) await update<Plan>(mine.id, { ...mine.data, fields })
    else await add<Plan>('plan', { fields, private: true })
    setEdit(false)
    toast({ text: 'Tu plan quedó guardado', art: { lottie: '1f90d' } })
  }
  return (
    <div className="stack-l">
      {edit ? (
        <div className="card stack-m">
          <p>Armalo en un día tranquilo. En uno difícil, solo lo leés: no hay que pensar nada.</p>
          {FIELDS.map((x) => (
            <label key={x.id} className="stack-s">
              <span className="strong">{x.t}</span>
              <textarea className="input" rows={2} placeholder={x.ph} value={f[x.id] ?? ''} onChange={(e) => setF({ ...f, [x.id]: e.target.value })} />
            </label>
          ))}
          <div className="row gap-s"><button className="btn primary" onClick={save}>Guardar</button>{mine && <button className="btn ghost" onClick={() => { setF(mine.data.fields); setEdit(false) }}>Cancelar</button>}</div>
        </div>
      ) : mine && (
        <>
          <div className="plan-read">
            {filled.length ? filled.map((x) => (
              <div key={x.id} className="card plan-card">
                <Art {...x.art} size={34} play="still" />
                <div><p className="eyebrow">{x.t}</p><p className="pre">{mine.data.fields[x.id]}</p></div>
              </div>
            )) : <p className="muted">Todavía está vacío.</p>}
          </div>
          <div className="row gap-s wrap">
            <button className="btn ghost" onClick={() => { setF(mine.data.fields); setEdit(true) }}><Pencil size={14} /> Cambiarlo</button>
            <button className="btn ghost" onClick={() => update<Plan>(mine.id, { ...mine.data, private: !mine.data.private })}>
              {mine.data.private ? <><Share2 size={14} /> Compartirlo con {P[other].name}</> : <><Lock size={14} /> Volverlo solo mío</>}
            </button>
          </div>
          <p className="small muted">{mine.data.private ? `Es solo tuyo. Si lo compartís, ${P[other].name} va a saber mejor cómo acompañarte.` : `${P[other].name} lo puede leer, para saber cómo acompañarte.`}</p>
        </>
      )}
      {theirs && (
        <section className="stack-m">
          <h3 className="section-t">El plan de {P[other].name}, para saber cómo acompañar</h3>
          <div className="plan-read">
            {FIELDS.filter((x) => theirs.data.fields[x.id]).map((x) => (
              <div key={x.id} className="card plan-card"><Art {...x.art} size={30} play="still" /><div><p className="eyebrow">{x.t}</p><p className="pre">{theirs.data.fields[x.id]}</p></div></div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

/** Abajo de todo, discreto y siempre visible. */
export function HelpLines() {
  return (
    <footer className="help-lines">
      <p><b>Si algún día es más que un mal día,</b> no estás sola ni solo. En Argentina, el Centro de Asistencia al Suicida atiende las 24 horas: <a href="tel:135">135</a> (gratis desde CABA y Gran Buenos Aires) o <a href="tel:08003451435">0800 345 1435</a> desde todo el país. En una emergencia, <a href="tel:107">107</a> o <a href="tel:911">911</a>.</p>
      <p className="small muted">Este lugar acompaña, pero no reemplaza a un profesional.</p>
    </footer>
  )
}
