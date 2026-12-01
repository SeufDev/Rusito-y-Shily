import { PageHead } from '../components/ui'
import { AnimalToday, CalmLibrary, CornerBoard, HelpsMe, RealPlants, RemindersCard, SlowSunday } from './Hogar'
import '../styles/hogar.css'

/** Mi rincón: lo que es de ella. Su tablero, sus plantas, lo que la calma, lo que la ayuda. */
export default function Rincon() {
  return (
    <div className="stack-l hogar">
      <PageHead art={{ img: 'house_with_garden' }} title="Mi rincón" sub="Tus cosas lindas, tus plantas y lo que te hace bien. Nada exige nada." />
      <div className="hogar-grid">
        <AnimalToday />
        <SlowSunday />
        <CornerBoard />
        <RealPlants />
        <CalmLibrary />
        <HelpsMe />
        <RemindersCard />
      </div>
    </div>
  )
}
