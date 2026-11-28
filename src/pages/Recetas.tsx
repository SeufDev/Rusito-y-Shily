import { motion } from 'motion/react'
import { ChefHat, ExternalLink, Plus } from 'lucide-react'
import { useState } from 'react'
import { Empty, Modal, useToast } from '../components/ui'
import type { Item } from '../lib/backend'
import { dayKey, fmtDay } from '../lib/dates'
import { useItems, usePeople, useStore } from '../lib/store'
import { ConfirmDelete } from './Memories'

/** Recetario: lo que cocinamos (o queremos cocinar), también a la distancia y a la vez. */
type Recipe = { title: string; ingredients: string; steps?: string; url?: string; cooked?: string[]; note?: string }
export function Recetas() {
  const list = useItems<Recipe>('recipe')
  const [adding, setAdding] = useState(false)
  const [open, setOpen] = useState<Item<Recipe> | null>(null)
  return (
    <div className="stack-l">
      <div className="row between gap-s">
        <p className="small muted grow">Recetas para cocinar juntos por llamada, o las que cada uno quiere enseñarle al otro.</p>
        <button className="btn primary" onClick={() => setAdding(true)}><Plus size={16} /> Receta</button>
      </div>
      {!list.length && <Empty art={{ lottie: '1f36a' }}>La primera receta del recetario de los dos.</Empty>}
      <div className="wl-grid">
        {list.slice().reverse().map((r) => (
          <motion.button layout key={r.id} className="card wl-card recipe" onClick={() => setOpen(r)}>
            <ChefHat size={22} strokeWidth={1.6} />
            <h3 className="display wl-title">{r.data.title}</h3>
            <p className="small muted">{r.data.cooked?.length ? `La cocinamos ${r.data.cooked.length} ${r.data.cooked.length === 1 ? 'vez' : 'veces'}` : 'Todavía no la cocinamos'}</p>
          </motion.button>
        ))}
      </div>
      <RecipeView r={open ? list.find((x) => x.id === open.id) ?? null : null} onClose={() => setOpen(null)} />
      <AddRecipe open={adding} onClose={() => setAdding(false)} />
    </div>
  )
}

function RecipeView({ r, onClose }: { r: Item<Recipe> | null; onClose: () => void }) {
  const { update, remove, me } = useStore()
  const { name } = usePeople()
  const toast = useToast()
  return (
    <Modal open={!!r} onClose={onClose} label="Receta" wide>
      {r && (
        <div className="stack-m">
          <p className="eyebrow">De {name(r.author)}</p>
          <h2 className="display">{r.data.title}</h2>
          <div className="recipe-cols">
            <section><h3 className="section-t">Ingredientes</h3><p className="pre">{r.data.ingredients}</p></section>
            {r.data.steps && <section><h3 className="section-t">Pasos</h3><p className="pre">{r.data.steps}</p></section>}
          </div>
          {r.data.note && <p className="small muted">{r.data.note}</p>}
          <div className="row gap-s wrap">
            <button className="btn primary" onClick={() => { update<Recipe>(r.id, { ...r.data, cooked: [...(r.data.cooked ?? []), dayKey()] }); toast({ text: 'Anotado: la cocinamos hoy', art: { lottie: '1f36a' } }) }}>La cocinamos hoy</button>
            {r.data.url && <a className="btn ghost" href={r.data.url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Ver la receta original</a>}
            {r.author === me && <ConfirmDelete onYes={() => { remove(r.id); onClose() }} />}
          </div>
          {!!r.data.cooked?.length && <p className="small muted">Veces que la hicimos: {r.data.cooked.map((d) => fmtDay(d, { day: 'numeric', month: 'short' })).join(', ')}</p>}
        </div>
      )}
    </Modal>
  )
}

function AddRecipe({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { add } = useStore()
  const blank: Recipe = { title: '', ingredients: '' }
  const [d, setD] = useState<Recipe>(blank)
  return (
    <Modal open={open} onClose={onClose} label="Nueva receta">
      <h2 className="display">Una receta</h2>
      <div className="stack-m mt-m">
        <input className="input" placeholder="Nombre" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} autoFocus />
        <textarea className="input" rows={4} placeholder="Ingredientes (uno por línea)" value={d.ingredients} onChange={(e) => setD({ ...d, ingredients: e.target.value })} />
        <textarea className="input" rows={4} placeholder="Pasos (opcional)" value={d.steps ?? ''} onChange={(e) => setD({ ...d, steps: e.target.value || undefined })} />
        <input className="input" placeholder="Link (opcional)" value={d.url ?? ''} onChange={(e) => setD({ ...d, url: e.target.value || undefined })} />
        <button className="btn primary" disabled={!d.title.trim()} onClick={async () => { await add<Recipe>('recipe', { ...d, title: d.title.trim() }); setD(blank); onClose() }}>Guardar</button>
      </div>
    </Modal>
  )
}
