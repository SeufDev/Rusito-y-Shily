import { useSyncExternalStore } from 'react'
import type { Who } from './config'
import { dayKey, hash } from './dates'
import { useItems } from './store'

/* ---------- Estaciones: en el hemisferio de ella (si no cargó ciudad, el sur) ---------- */
export type Season = 'otono' | 'invierno' | 'primavera' | 'verano'
export const SEASON_NAME: Record<Season, string> = { otono: 'otoño', invierno: 'invierno', primavera: 'primavera', verano: 'verano' }
export function season(d = new Date(), south = true): Season {
  const md = (d.getMonth() + 1) * 100 + d.getDate()
  const s: Season = md >= 321 && md < 621 ? 'otono' : md >= 621 && md < 921 ? 'invierno' : md >= 921 && md < 1221 ? 'primavera' : 'verano'
  if (south) return s
  return ({ otono: 'primavera', invierno: 'verano', primavera: 'otono', verano: 'invierno' } as const)[s]
}
type Profile = { who: Who; place?: { lat: number; name: string }; space?: string; reminders?: Reminders }
export function useSouth() {
  const profiles = useItems<Profile>('profile')
  const her = profiles.find((p) => p.data.who === 'a')?.data.place ?? profiles.find((p) => p.data.who === 'b')?.data.place
  return her ? her.lat < 0 : true
}

/* ---------- Preferencias de este dispositivo (como el modo refugio) ---------- */
const subs = new Set<() => void>()
const flag = (key: string, attr: string, def = false) => {
  const read = () => { try { const v = localStorage.getItem(key); return v === null ? def : v === '1' } catch { return def } }
  const set = (on: boolean) => {
    try { localStorage.setItem(key, on ? '1' : '0') } catch { /* */ }
    document.documentElement.dataset[attr] = on ? '1' : '0'
    subs.forEach((l) => l())
  }
  if (typeof document !== 'undefined') document.documentElement.dataset[attr] = read() ? '1' : '0'
  const use = () => useSyncExternalStore((l) => (subs.add(l), () => subs.delete(l)), read)
  return { read, set, use }
}
/** Modo minimalista: esconde todo menos lo esencial. */
export const minimal = flag('nl-minimal', 'minimal')
/** Modo noche de verdad (de 23 a 5): prendido salvo que lo apaguen. */
export const lateNight = flag('nl-late', 'lateok', true)
export const isLate = (d = new Date()) => d.getHours() >= 23 || d.getHours() < 5
/** La "noche" de las buenas noches: de madrugada sigue contando el día anterior. */
export function nightKey(d = new Date()) {
  const x = new Date(d)
  if (x.getHours() < 5) x.setDate(x.getDate() - 1)
  return dayKey(x)
}

/* ---------- Saludo según la hora, el clima y la estación ---------- */
export function cozyLine(code: number | undefined, temp: number | undefined, place: string | undefined, s: Season, h = new Date().getHours()): string {
  const where = place ? `En ${place}` : 'Afuera'
  if (h >= 23 || h < 5) return 'Ya es tarde. Que descanses lindo; acá todo queda guardado para mañana.'
  if (code === undefined) {
    return { otono: 'Es otoño: día de hojas secas y algo calentito.', invierno: 'Es invierno: mantita y algo caliente para tomar.', primavera: 'Es primavera: todo florece, vos también.', verano: 'Es verano: agua fresca y sombrita.' }[s]
  }
  if ([95, 96, 99].includes(code)) return `${where} hay tormenta. Buen momento para quedarse adentro, con una manta.`
  if (code >= 71 && code <= 86) return `${where} está nevando. Que haya algo caliente cerca.`
  if (code >= 51 && code <= 67 || code >= 80) return `${where} está lloviendo. Día de lluvia en la ventana y algo rico.`
  if (code === 45 || code === 48) return `${where} hay niebla. Todo se ve suavecito hoy.`
  if (temp !== undefined && temp >= 30) return `${where} hace ${Math.round(temp)}°. Agua fresca y sombrita, por favor.`
  if (temp !== undefined && temp <= 8) return `${where} hace ${Math.round(temp)}°. Día de medias gruesas y mate.`
  if (code === 3 || code === 2) return `${where} está nublado. Buen día para una manta y una peli.`
  if (h >= 18) return `${where} está despejado. Si podés, mirá el cielo un ratito.`
  return `${where} hay sol. Ojalá te toque un ratito de luz en la cara.`
}

/* ---------- Un animal por día ---------- */
export type Animal = { name: string; art: { lottie?: string; img?: string }; fact: string }
export const ANIMALS: Animal[] = [
  { name: 'Nutria', art: { lottie: '1f9a6' }, fact: 'Las nutrias marinas se toman de las manos al dormir para que la corriente no las separe.' },
  { name: 'Perezoso', art: { lottie: '1f9a5' }, fact: 'Los perezosos bajan del árbol más o menos una vez por semana. Se toman todo con calma, y aun así llegan.' },
  { name: 'Zorro', art: { lottie: '1f98a' }, fact: 'Los zorros se enroscan y usan la cola como bufanda y manta cuando hace frío.' },
  { name: 'Panda', art: { lottie: '1f43c' }, fact: 'Los pandas pasan casi medio día comiendo bambú, sin ningún apuro.' },
  { name: 'Delfín', art: { lottie: '1f42c' }, fact: 'Cada delfín tiene un silbido propio, y los otros lo usan para llamarlo, como un nombre.' },
  { name: 'Pingüino', art: { lottie: '1f427' }, fact: 'Algunos pingüinos buscan la piedrita más linda de la playa para regalársela a su pareja.' },
  { name: 'Búho', art: { lottie: '1f989' }, fact: 'Los búhos no pueden mover los ojos, así que giran la cabeza para mirar todo con atención.' },
  { name: 'Erizo', art: { lottie: '1f994' }, fact: 'Cuando un erizo se siente seguro, se desenrolla despacito y asoma la naricita.' },
  { name: 'Rana', art: { lottie: '1f438' }, fact: 'Las ranas cantan a coro de noche para encontrarse entre tanta oscuridad.' },
  { name: 'Mariposa', art: { lottie: '1f98b' }, fact: 'Las mariposas sienten los sabores con las patitas: pisan una flor y ya saben si es rica.' },
  { name: 'Abeja', art: { lottie: '1f41d' }, fact: 'Las abejas bailan para contarles a las demás dónde encontraron flores.' },
  { name: 'Vaquita de San Antonio', art: { lottie: '1f41e' }, fact: 'Dicen que si se te posa una, es buena suerte. Y además cuidan las plantas de los bichos.' },
  { name: 'Tortuga', art: { lottie: '1f422' }, fact: 'Las tortugas marinas vuelven a la misma playa donde nacieron, aunque pasen muchos años.' },
  { name: 'Vaca', art: { lottie: '1f42e' }, fact: 'Las vacas tienen mejores amigas, y están más tranquilas cuando están juntas.' },
  { name: 'Lobo', art: { lottie: '1f43a' }, fact: 'Los lobos aúllan para encontrarse con los suyos cuando están lejos. La distancia no les gana.' },
  { name: 'Oso', art: { lottie: '1f43b' }, fact: 'Antes del invierno, los osos se arman una cueva bien acolchada para dormir tranquilos.' },
  { name: 'León', art: { lottie: '1f981' }, fact: 'Los leones se saludan frotándose la cabeza, como diciendo "vos sos de los míos".' },
  { name: 'Conejo', art: { lottie: '1f407' }, fact: 'Cuando un conejo está muy feliz, salta y gira en el aire. Tiene nombre: "binky".' },
  { name: 'Gato', art: { lottie: '1f431' }, fact: 'Los gatos ronronean cuando están a gusto, y también para calmarse solitos.' },
  { name: 'Pollito', art: { lottie: '1f424' }, fact: 'Los pollitos ya pían desde adentro del huevo, para charlar con su mamá antes de salir.' },
  { name: 'Pajarito', art: { lottie: '1f426' }, fact: 'Muchos pajaritos aprenden de chiquitos la canción de su familia y la cantan toda la vida.' },
  { name: 'Pececito', art: { lottie: '1f41f' }, fact: 'Hay un pez globo que dibuja mandalas en la arena del fondo del mar para enamorar.' },
  { name: 'Grillo', art: { lottie: '1f997' }, fact: 'Los grillos cantan frotando las alas, y cuanto más calor hace, más rápido cantan.' },
  { name: 'Llamita', art: { img: 'llama' }, fact: 'Las llamas tararean bajito cuando están tranquilas o curiosas.' },
  { name: 'Ovejita', art: { img: 'ewe' }, fact: 'Las ovejas reconocen decenas de caras y se acuerdan de ellas durante años.' },
  { name: 'Chanchito', art: { img: 'pig' }, fact: 'Los chanchos son muy inteligentes y les encanta que les rasquen la panza.' },
  { name: 'Patito', art: { img: 'duck' }, fact: 'Los patitos siguen en fila a quien eligen como familia, a todas partes.' },
  { name: 'Ratoncito', art: { img: 'mouse' }, fact: 'Los ratones cantan canciones de amor en un tono tan agudo que nosotros no las escuchamos.' },
  { name: 'Ardillita', art: { img: 'chipmunk' }, fact: 'Las ardillitas esconden comida en un montón de lugares, y de las que se olvidan nacen árboles.' },
  { name: 'Perrito', art: { img: 'dog' }, fact: 'Los perros levantan las cejas cuando los mirás, y es para parecer más tiernos. Funciona.' },
  { name: 'Caracolito', art: { img: 'snail' }, fact: 'Si el clima no les gusta, los caracoles se guardan en su casita y esperan días mejores.' },
  { name: 'Tortuguita', art: { img: 'turtle' }, fact: 'Las tortugas de tierra reconocen a quien las cuida y van a su encuentro, despacito.' },
]
export const animalOfDay = (k = dayKey()) => ANIMALS[Math.floor(hash('animal' + k) * ANIMALS.length)]

/* ---------- Domingo lento ---------- */
export const SUNDAYS = [
  'Cocinar lo mismo a la misma hora y comer juntos por videollamada.',
  'Mirar el atardecer cada uno desde su ventana y mandarse una foto.',
  'Leer el mismo capítulo de un libro y contárselo después.',
  'Armar entre los dos una playlist de diez canciones.',
  'Una videollamada sin tema: cada uno con lo suyo, solo para acompañarse.',
  'Salir a caminar y mandarse una foto de algo lindo que encuentren.',
  'Ver la misma peli dándole play a la vez.',
  'Dibujar al otro de memoria y mostrarse los dibujos.',
  'Escribirse una carta a mano y leerla en voz alta.',
  'Tomar un mate o un té juntos por videollamada.',
  'Contarse un recuerdo de cuando eran chicos.',
  'Hacer la misma receta dulce y comparar cómo salió.',
  'Elegir juntos el próximo lugar que quieren conocer.',
  'Mirar fotos viejas de cada uno y contarse la historia de alguna.',
  'Escuchar un disco entero a la vez, sin hablar.',
  'Hacer una lista de cinco cosas que quieren hacer juntos este año.',
  'Regar las plantas y mostrarse cómo están.',
  'Buscar un poema cada uno y mandárselo.',
  'Dormir una siesta "juntos" en videollamada.',
  'Contarse el mejor momento de la semana.',
  'Planear un picnic para la próxima vez que se vean.',
  'Pedir el mismo delivery y cenar juntos a la distancia.',
  'Ordenar un cajón cada uno con música de fondo y mostrarse el antes y el después.',
  'Jugar algo de la sección Juegos, sin apuro y sin mirar el ranking.',
]
export const sundayOf = (k: string) => SUNDAYS[Math.floor(hash('domingo' + k) * SUNDAYS.length)]

/* ---------- Recordatorios amables ---------- */
export type Reminders = { ids: string[]; every: number }
export const NUDGES = [
  { id: 'agua', label: 'Tomar agua', line: '¿Un vasito de agua?', art: { lottie: '1f4a7' } },
  { id: 'comer', label: 'Comer algo', line: '¿Comiste algo rico hace poco?', art: { lottie: '1f36a' } },
  { id: 'sol', label: 'Un rato al sol', line: 'Si se puede, un ratito al sol o a la ventana.', art: { lottie: '1f31e' } },
  { id: 'estirar', label: 'Estirarse', line: '¿Estiramos un poquito la espalda?', art: { lottie: '1f9a5' } },
  { id: 'pantalla', label: 'Descansar los ojos', line: 'Mirá algo lejos unos segundos. Los ojos lo agradecen.', art: { lottie: '1f440' } },
  { id: 'respirar', label: 'Respirar', line: 'Tres respiraciones lentas, nada más.', art: { lottie: '1f62e_200d_1f4a8' } },
]

/* ---------- Tipos de lo nuevo ---------- */
export type Morning = { to: Who; day: string; text: string; readAt?: string }
export type Goodnight = { day: string }
export type Window = { day: string; word?: string; song?: string; photo?: string }
export type JarSlip = { week: string; text: string }
export type First = { title: string; date: string }
export type Helps = { comer?: string; escuchar?: string; hablar?: string; hacer?: string; evitar?: string }
export type Corner = { type: 'foto' | 'nota' | 'cosa'; photo?: string; text?: string; art?: string; tone?: string }
export type RealPlant = { name: string; where?: string; photos: { ref: string; day: string; note?: string }[] }
export type CalmLib = { type: 'frase' | 'cancion' | 'video' | 'cosa'; text: string; url?: string }
