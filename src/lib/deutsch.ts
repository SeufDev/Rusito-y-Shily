// Deutsch: aprender alemán juntos. La web organiza y acompaña; el material viene de afuera.
// Datos (tabla items, sin migración):
//   de_course {start}                     cuándo arrancó la semana 1 (uno solo, compartido)
//   de_log    {day, skill, min, what?, url?, task?, soft?}   minutos de cada uno
//   de_res    {title, url, skill, level, note?}              materiales que suman ustedes
import type { Art } from './content'
import { dayKey, hash, parseDay } from './dates'

export type Skill = 'ver' | 'escuchar' | 'leer' | 'hablar' | 'escribir' | 'palabras'
export type Level = 'A1' | 'A2' | 'B1'
export type Course = { start: string }
export type DeLog = { day: string; skill: Skill; min: number; what?: string; url?: string; task?: string; soft?: boolean }
export type DeRes = { title: string; url: string; skill: Skill; level: Level; note?: string }

export const SKILLS: { id: Skill; label: string; de: string; place: string; art: Art; hint: string }[] = [
  { id: 'ver', label: 'Ver', de: 'Sehen', place: 'Kino', art: { lottie: '1f3ac' }, hint: 'Videos, series, Nicos Weg' },
  { id: 'escuchar', label: 'Escuchar', de: 'Hören', place: 'Radio', art: { img: 'radio' }, hint: 'Podcasts, canciones, shadowing' },
  { id: 'leer', label: 'Leer', de: 'Lesen', place: 'Bibliothek', art: { lottie: '1f4da' }, hint: 'Libros fáciles, noticias simples' },
  { id: 'hablar', label: 'Hablar', de: 'Sprechen', place: 'Café', art: { img: 'hot_beverage' }, hint: 'Citas, audios, leer en voz alta' },
  { id: 'escribir', label: 'Escribir', de: 'Schreiben', place: 'Post', art: { img: 'love_letter' }, hint: 'Diario, cartas, frases' },
  { id: 'palabras', label: 'Palabras', de: 'Wörter', place: 'Garten', art: { lottie: '1f331' }, hint: 'Vocabulario y repaso' },
]
export const skill = (id: Skill) => SKILLS.find((s) => s.id === id)!

/** Minutos para cada piso del edificio. Nada baja nunca: solo deja de crecer un rato. */
export const STEPS = [0, 15, 60, 180, 420, 900, 1800, 3600]
export const levelOf = (min: number) => STEPS.filter((s) => min >= s).length - 1
export const nextStep = (min: number) => STEPS.find((s) => s > min)

export const weekOf = (start: string, today = dayKey()) => Math.max(1, Math.floor((parseDay(today).getTime() - parseDay(start).getTime()) / (7 * 86400000)) + 1)
export const mondayOf = (d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return dayKey(x) }

/* ───────────── El camino A1: un tema por semana ───────────── */
export type WeekTopic = { title: string; grammar: string; examples: string[]; talk: string[]; write: string }
export const A1_WEEKS: WeekTopic[] = [
  { title: 'Hallo! Presentarse', grammar: 'El verbo sein (ser/estar): ich bin, du bist, er/sie ist, wir sind. Al tutearse se usa du; con desconocidos, Sie.', examples: ['Ich bin Rodri. Wer bist du?', 'Ich komme aus Argentinien.', 'Freut mich!'], talk: ['Wie heißt du?', 'Woher kommst du?', 'Wo wohnst du?'], write: 'Presentate en 3 frases: nombre, de dónde sos, dónde vivís.' },
  { title: 'Números, hora y preguntas', grammar: 'Las preguntas con W: wer (quién), was (qué), wo (dónde), woher (de dónde), wann (cuándo), wie (cómo). El verbo va justo después.', examples: ['Wie spät ist es?', 'Es ist halb acht.', 'Wann kommst du?'], talk: ['Wie alt bist du?', 'Wie ist deine Telefonnummer?', 'Wann stehst du auf?'], write: 'Escribí tu horario de hoy con 4 horas: um 8 Uhr…, um 13 Uhr…' },
  { title: 'Der, die, das', grammar: 'Cada sustantivo tiene género: der (masculino), die (femenino), das (neutro). Se aprende siempre la palabra con su artículo. Los sustantivos van con mayúscula.', examples: ['der Tisch, die Lampe, das Bett', 'die Katze, der Hund, das Pferd', 'Plural: die Bücher'], talk: ['Was ist das? Das ist…', 'Nombrá 5 cosas de tu cuarto con su artículo', '¿Cuál te parece la palabra más linda?'], write: 'Describí tu cuarto con 5 objetos y su artículo.' },
  { title: 'Verbos en presente', grammar: 'Raíz + terminación: ich lerne, du lernst, er lernt, wir lernen, ihr lernt, sie lernen. Haben (tener): ich habe, du hast, er hat.', examples: ['Ich lerne Deutsch.', 'Du hast einen Hund.', 'Wir spielen zusammen.'], talk: ['Was machst du gern?', 'Was lernst du gerade?', 'Hast du Geschwister?'], write: 'Contá 4 cosas que te gusta hacer: Ich … gern.' },
  { title: 'El verbo va segundo', grammar: 'En la oración afirmativa el verbo conjugado ocupa siempre el segundo lugar, aunque la oración empiece por otra cosa.', examples: ['Heute lerne ich Deutsch.', 'Am Abend trinken wir Tee.', 'Morgen ruft sie an.'], talk: ['Was machst du heute?', 'Was machst du am Wochenende?', 'Was isst du morgens?'], write: 'Escribí tu día empezando cada frase con una hora o un momento.' },
  { title: 'En el café (Akkusativ)', grammar: 'El objeto directo cambia solo en masculino: der → den, ein → einen. Ich möchte einen Kaffee. Die y das no cambian.', examples: ['Ich möchte einen Kaffee, bitte.', 'Ich nehme den Kuchen.', 'Die Rechnung, bitte!'], talk: ['Was möchtest du trinken?', 'Was isst du gern?', 'Jugá a ser mozo y cliente'], write: 'Inventá tu pedido ideal en un café alemán.' },
  { title: 'Verbos que cambian', grammar: 'Algunos verbos cambian la vocal con du y er/sie: fahren → du fährst, essen → du isst, sprechen → du sprichst, sehen → du siehst.', examples: ['Du sprichst gut Deutsch!', 'Sie isst gern Pizza.', 'Er fährt nach Berlin.'], talk: ['Welche Sprachen sprichst du?', 'Was siehst du gern?', 'Wohin fährst du gern?'], write: 'Contá qué hace el otro: Er/Sie isst gern…, spricht…' },
  { title: 'Mi familia (posesivos)', grammar: 'mein/meine (mi), dein/deine (tu), sein (su de él), ihr (su de ella). Con femenino y plural llevan -e.', examples: ['Das ist meine Mutter.', 'Wie heißt dein Bruder?', 'Ihre Pflanzen sind schön.'], talk: ['Erzähl von deiner Familie', 'Wer ist dein Lieblingsmensch?', 'Wie heißt deine beste Freundin?'], write: 'Presentá a tu familia en 5 frases.' },
  { title: 'Poder, querer, deber', grammar: 'Verbos modales: können, wollen, müssen, möchten. El modal va segundo y el otro verbo, en infinitivo, al final.', examples: ['Ich kann gut kochen.', 'Wir wollen nach Wien fahren.', 'Ich muss heute arbeiten.'], talk: ['Was kannst du gut?', 'Was willst du zusammen machen?', 'Was musst du diese Woche machen?'], write: 'Tres cosas que querés hacer juntos: Wir wollen…' },
  { title: 'La rutina (verbos separables)', grammar: 'Algunos verbos se parten: aufstehen → Ich stehe um 7 Uhr auf. El prefijo se va al final.', examples: ['Ich stehe früh auf.', 'Rufst du mich heute an?', 'Wir sehen zusammen fern.'], talk: ['Wann stehst du auf?', 'Wann rufst du mich an?', 'Wie ist dein Morgen?'], write: 'Tu mañana desde que te despertás, con 4 verbos separables.' },
  { title: 'Nicht y kein', grammar: 'kein niega sustantivos con ein o sin artículo (Ich habe kein Auto). nicht niega lo demás (Ich komme nicht).', examples: ['Ich habe keine Zeit.', 'Das ist nicht schlimm.', 'Kein Problem!'], talk: ['Was magst du nicht?', 'Was hast du nicht?', 'Juego: decir lo contrario'], write: 'Escribí 3 cosas que no te gustan y 3 que no tenés.' },
  { title: 'En la ciudad (imperativo)', grammar: 'Imperativo con du: komm!, geh!, nimm! Con Sie: Kommen Sie! Para direcciones: links, rechts, geradeaus.', examples: ['Geh geradeaus und dann links.', 'Komm her!', 'Nimm die U-Bahn.'], talk: ['Wo ist der Bahnhof?', 'Guiá al otro por tu barrio', '¿Qué hay cerca de tu casa?'], write: 'Explicá cómo llegar de tu casa a tu lugar favorito.' },
  { title: 'La casa (Dativ de lugar)', grammar: 'Wo? + in, an, auf con Dativ: der → dem, die → der, das → dem. Das Buch liegt auf dem Tisch.', examples: ['Die Lampe steht auf dem Tisch.', 'Ich bin in der Küche.', 'Das Bild hängt an der Wand.'], talk: ['Wo ist dein Handy?', 'Beschreib unser Traumhaus', 'Was ist in deinem Zimmer?'], write: 'Describí la casa que sueñan juntos.' },
  { title: 'El fin de semana (Perfekt con haben)', grammar: 'Pasado hablado: haben + participio al final. Ich habe gekocht. Wir haben einen Film gesehen.', examples: ['Ich habe viel gelernt.', 'Hast du gut geschlafen?', 'Wir haben telefoniert.'], talk: ['Was hast du am Wochenende gemacht?', 'Was hast du heute gegessen?', 'Welchen Film hast du gesehen?'], write: 'Contá tu fin de semana en 5 frases.' },
  { title: 'Viajes (Perfekt con sein)', grammar: 'Los verbos de movimiento o cambio van con sein: Ich bin gefahren, sie ist gekommen, wir sind geflogen.', examples: ['Ich bin nach Hause gegangen.', 'Bist du schon in Deutschland gewesen?', 'Wir sind spät aufgestanden.'], talk: ['Wohin bist du gereist?', 'Wann bist du aufgestanden?', 'Erzähl von einer Reise'], write: 'Contá un viaje que hiciste, o el primero que van a hacer juntos.' },
  { title: 'Repaso y mini prueba A1', grammar: 'Semana de repaso. Busquen un modelo de examen Start Deutsch 1 del Goethe y háganlo sin nota, solo para ver todo lo que ya entienden.', examples: ['Ich verstehe schon viel!', 'Wir lernen zusammen.', 'Nächste Station: A2'], talk: ['Was war am schwersten?', 'Was hat dir am meisten gefallen?', 'Was wollen wir als Nächstes?'], write: 'Una carta al otro contando qué aprendiste en estos 4 meses.' },
]
export const topicFor = (week: number): WeekTopic =>
  A1_WEEKS[week - 1] ?? {
    title: 'Camino A2',
    grammar: 'Terminaron el recorrido A1. Sigan con Nicos Weg A2 en orden: un episodio por semana, y elijan juntos el tema de gramática que trae.',
    examples: ['Weiter geht’s!', 'Wir schaffen das.'],
    talk: ['Was hast du diese Woche Neues gelernt?', 'Erzähl mir von deinem Tag', 'Was planen wir als Nächstes?'],
    write: 'Un párrafo sobre la semana, sin miedo a equivocarte.',
  }

/* ───────────── La semana ───────────── */
export type Routine = { focus: string; skill: Skill; min: number; todo: string; date?: boolean }
/** índice = getDay() (0 domingo) */
export const ROUTINE: Routine[] = [
  { focus: 'Libre o repaso suave', skill: 'escuchar', min: 10, todo: 'Escuchá la canción del día y miren juntos cómo les fue en la semana.' },
  { focus: 'Gramática de la semana', skill: 'ver', min: 25, todo: 'Leé la tarjeta de gramática y mirá el episodio que sigue de Nicos Weg.' },
  { focus: 'Escuchar', skill: 'escuchar', min: 20, todo: 'Un podcast fácil. Elegí 5 frases y repetilas en voz alta (shadowing).' },
  { focus: 'Cita en alemán', skill: 'hablar', min: 30, todo: 'Llamada de 30 minutos con las preguntas de la semana.', date: true },
  { focus: 'Leer', skill: 'leer', min: 20, todo: 'Un capítulo del libro que leen los dos, o una noticia en lectura fácil.' },
  { focus: 'Escribir', skill: 'escribir', min: 15, todo: 'Una carta corta al otro en alemán, con el tema de la semana.' },
  { focus: 'Filmabend', skill: 'ver', min: 40, todo: 'Ven juntos un video o episodio con subtítulos en alemán y anotan palabras.', date: true },
]
export const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
export const DAY_DE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag']

/** Las tres cosas chiquitas de hoy. */
export type Task = { id: string; skill: Skill; min: number; title: string; sub: string }
export function tasksFor(d = new Date()): Task[] {
  const r = ROUTINE[d.getDay()]
  return [
    { id: 'foco', skill: r.skill, min: r.min, title: r.focus, sub: r.todo },
    { id: 'palabras', skill: 'palabras', min: 10, title: '5 palabras nuevas', sub: 'De lo que viste o escuchaste, con su artículo y una frase. Por ahora en un cuaderno: las tarjetas llegan pronto.' },
    { id: 'salida', skill: d.getDay() === 5 ? 'hablar' : 'escribir', min: 5, title: d.getDay() === 5 ? 'Un audio de 30 segundos' : '3 frases en alemán', sub: d.getDay() === 5 ? 'Contale al otro algo de tu día, como te salga.' : 'Sobre tu día, aunque sean simples. Equivocarse es parte.' },
  ]
}

/* ───────────── Mediathek: lo esencial, por nivel ───────────── */
const yt = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
export type Res = DeRes & { by: string; free?: boolean }
export const LIBRARY: Res[] = [
  { title: 'Nicos Weg A1', by: 'Deutsche Welle', url: 'https://learngerman.dw.com', skill: 'ver', level: 'A1', free: true, note: 'El eje del curso: serie con historia, ejercicios y gramática. Un episodio por semana.' },
  { title: 'Nicos Weg A2 y B1', by: 'Deutsche Welle', url: 'https://learngerman.dw.com', skill: 'ver', level: 'A2', free: true, note: 'Cuando terminen el A1, sigue la misma historia.' },
  { title: 'Super Easy German', by: 'Easy German', url: yt('Super Easy German'), skill: 'ver', level: 'A1', free: true, note: 'Videos cortos y lentos con subtítulos en alemán e inglés.' },
  { title: 'Peppa Wutz', by: 'Peppa Pig en alemán', url: yt('Peppa Wutz deutsch ganze Folgen'), skill: 'ver', level: 'A1', free: true, note: 'Frases cortas, voces claras, 5 minutos. Ideal para la primera semana.' },
  { title: 'Learn German with Jenny', by: 'YouTube', url: yt('Learn German with Jenny A1'), skill: 'ver', level: 'A1', free: true, note: 'Gramática explicada simple, en inglés y alemán.' },
  { title: 'Extr@ auf Deutsch', by: 'Serie para estudiantes', url: yt('Extra auf Deutsch Folge 1'), skill: 'ver', level: 'A2', free: true, note: 'Una sitcom hecha para aprender. Graciosa y fácil.' },
  { title: 'Easy German, entrevistas en la calle', by: 'Easy German', url: 'https://www.youtube.com/@EasyGerman', skill: 'ver', level: 'A2', free: true, note: 'Gente real hablando, con subtítulos dobles.' },
  { title: 'Die Sendung mit der Maus', by: 'WDR', url: 'https://www.wdrmaus.de', skill: 'ver', level: 'A2', free: true, note: 'El programa infantil clásico: explica cómo funcionan las cosas.' },
  { title: 'Series con Language Reactor', by: 'Extensión de Chrome', url: 'https://www.languagereactor.com', skill: 'ver', level: 'B1', free: true, note: 'Subtítulos dobles en Netflix y YouTube. Desde A2 cambia todo.' },
  { title: 'Coffee Break German', by: 'Coffee Break Languages', url: 'https://coffeebreaklanguages.com', skill: 'escuchar', level: 'A1', free: true, note: 'Una clase como charla, paso a paso, explicada en inglés.' },
  { title: 'Easy German Podcast', by: 'Easy German', url: 'https://www.easygerman.fm', skill: 'escuchar', level: 'A2', free: true, note: 'Dos personas charlando de la vida en Alemania.' },
  { title: 'Slow German', by: 'Annik Rubens', url: 'https://slowgerman.com', skill: 'escuchar', level: 'A2', free: true, note: 'Temas de cultura alemana, leídos despacio.' },
  { title: 'Langsam gesprochene Nachrichten', by: 'Deutsche Welle', url: 'https://learngerman.dw.com', skill: 'escuchar', level: 'B1', free: true, note: 'Noticias del día leídas lento, con el texto.' },
  { title: 'nachrichtenleicht', by: 'Deutschlandfunk', url: 'https://www.nachrichtenleicht.de', skill: 'leer', level: 'A2', free: true, note: 'Noticias en lectura fácil, con audio.' },
  { title: 'Klexikon', by: 'Enciclopedia para chicos', url: 'https://klexikon.zum.de', skill: 'leer', level: 'A2', free: true, note: 'Artículos simples sobre animales, plantas, países.' },
  { title: 'logo! Kindernachrichten', by: 'ZDF', url: 'https://www.zdf.de/kinder/logo', skill: 'leer', level: 'A2', free: true, note: 'Noticias para chicos, en video y texto.' },
  { title: 'Leer en voz alta juntos', by: 'Por llamada', url: yt('Deutsch lernen laut lesen A1'), skill: 'hablar', level: 'A1', free: true, note: 'Uno lee una frase, el otro la repite. Después cambian.' },
  { title: 'Tandem', by: 'App de intercambio', url: 'https://www.tandem.net', skill: 'hablar', level: 'A2', free: true, note: 'Practicar con nativos que aprenden español.' },
  { title: 'HelloTalk', by: 'App de intercambio', url: 'https://www.hellotalk.com', skill: 'escribir', level: 'A2', free: true, note: 'Escribís y nativos te corrigen.' },
  { title: 'italki', by: 'Clases con profes', url: 'https://www.italki.com', skill: 'hablar', level: 'B1', note: 'Una clase suelta de vez en cuando. Se paga por hora.' },
  { title: 'LEO Spanisch–Deutsch', by: 'Diccionario', url: 'https://dict.leo.org/spanisch-deutsch/', skill: 'palabras', level: 'A1', free: true, note: 'Diccionario con artículo, plural y audio.' },
  { title: 'DWDS', by: 'Diccionario en alemán', url: 'https://www.dwds.de', skill: 'palabras', level: 'B1', free: true, note: 'Definiciones y ejemplos reales, todo en alemán.' },
  { title: 'Goethe-Institut, Start Deutsch 1', by: 'Goethe-Institut', url: 'https://www.goethe.de', skill: 'leer', level: 'A1', free: true, note: 'Modelos de examen A1 para la mini prueba de la semana 16.' },
]

/* ───────────── Los extras del día ───────────── */
export type Song = { artist: string; title: string; level: Level; why: string }
export const SONGS: Song[] = [
  { artist: 'Max Raabe', title: 'Küssen kann man nicht alleine', level: 'A1', why: 'Lenta y clarísima. Y tiene razón: besar no se puede solo.' },
  { artist: 'Namika', title: 'Lieblingsmensch', level: 'A2', why: 'Lieblingsmensch es “mi persona favorita”. Para dedicársela.' },
  { artist: 'Silbermond', title: 'Das Beste', level: 'A2', why: '“Du bist das Beste, was mir je passiert ist.” Ya saben para quién.' },
  { artist: 'Sportfreunde Stiller', title: 'Ein Kompliment', level: 'A2', why: 'Una canción entera que es un piropo.' },
  { artist: 'Tim Bendzko', title: 'Nur noch kurz die Welt retten', level: 'A2', why: 'Muy pegadiza, frases cortas y repetidas.' },
  { artist: 'Nena', title: '99 Luftballons', level: 'A2', why: 'Un clásico de los 80; los números ya los saben.' },
  { artist: 'Andreas Bourani', title: 'Auf uns', level: 'A2', why: 'Un brindis por ustedes dos.' },
  { artist: 'Mark Forster', title: 'Chöre', level: 'A2', why: 'Alegre, para un día gris.' },
  { artist: 'Juli', title: 'Perfekte Welle', level: 'A2', why: 'La ola perfecta. Pronunciación muy clara.' },
  { artist: 'Revolverheld', title: 'Halt dich an mir fest', level: 'A2', why: '“Agarrate de mí.” Suave y cariñosa.' },
  { artist: 'Joris', title: 'Herz über Kopf', level: 'A2', why: 'Corazón antes que cabeza.' },
  { artist: 'Wincent Weiss', title: 'Feuerwerk', level: 'A2', why: 'Para cantar fuerte en la cocina.' },
  { artist: 'Max Giesinger', title: '80 Millionen', level: 'A2', why: 'De 80 millones de personas, encontrarte a vos.' },
  { artist: 'Philipp Poisel', title: 'Ich will nur', level: 'A2', why: 'Lenta y tierna; se entiende casi todo.' },
  { artist: 'LEA', title: 'Leiser', level: 'A2', why: 'Una voz muy clara, ideal para shadowing.' },
  { artist: 'Glasperlenspiel', title: 'Geiles Leben', level: 'A2', why: 'Puro buen humor.' },
  { artist: 'Adel Tawil', title: 'Lieder', level: 'A2', why: 'Repasa canciones que lo marcaron: una lista de títulos para buscar.' },
  { artist: 'Tokio Hotel', title: 'Durch den Monsun', level: 'A2', why: 'Nostalgia de los 2000, y la versión alemana es la original.' },
  { artist: 'Die Toten Hosen', title: 'Tage wie diese', level: 'A2', why: 'El himno de los días lindos.' },
  { artist: 'Rio Reiser', title: 'Junimond', level: 'A2', why: 'Un clásico suave para la noche.' },
  { artist: 'Marlene Dietrich', title: 'Sag mir, wo die Blumen sind', level: 'A2', why: 'Antigua y lentísima. Para escuchar con un té.' },
  { artist: 'Peter Fox', title: 'Haus am See', level: 'B1', why: 'Soñar con una casa junto al lago. Muy de ustedes.' },
  { artist: 'Cro', title: 'Einmal um die Welt', level: 'B1', why: 'Dar la vuelta al mundo por alguien.' },
  { artist: 'Clueso', title: 'Gewinner', level: 'B1', why: 'Pop tranquilo, bueno para practicar el oído.' },
  { artist: 'Herbert Grönemeyer', title: 'Mensch', level: 'B1', why: 'Una de las canciones más queridas de Alemania.' },
  { artist: 'AnnenMayKantereit', title: 'Oft gefragt', level: 'B1', why: 'Una voz grave inolvidable. Dejala para cuando estén más cancheros.' },
  { artist: 'Wir sind Helden', title: 'Nur ein Wort', level: 'B1', why: 'Juega con palabras sueltas; ideal para cazar vocabulario.' },
  { artist: 'Nina Chuba', title: 'Wildberry Lillet', level: 'B1', why: 'Muy actual, la escuchan los alemanes de su edad.' },
]
export const songLinks = (s: Song) => ({
  yt: yt(`${s.artist} ${s.title} lyrics`),
  spotify: `https://open.spotify.com/search/${encodeURIComponent(`${s.artist} ${s.title}`)}`,
})

export type Read = { source: string; url: string; level: Level; idea: string }
export const READS: Read[] = [
  { source: 'nachrichtenleicht', url: 'https://www.nachrichtenleicht.de', level: 'A2', idea: 'Leé la primera noticia y contale al otro de qué trata en 2 frases.' },
  { source: 'Klexikon', url: 'https://klexikon.zum.de', level: 'A2', idea: 'Buscá una planta o una flor que les guste y anotá 3 datos.' },
  { source: 'logo! Kindernachrichten', url: 'https://www.zdf.de/kinder/logo', level: 'A2', idea: 'Una noticia para chicos: mirá el video y después leé el texto.' },
  { source: 'Klexikon', url: 'https://klexikon.zum.de', level: 'A2', idea: 'Elegí una ciudad alemana a la que les gustaría ir y anotá por qué.' },
  { source: 'nachrichtenleicht', url: 'https://www.nachrichtenleicht.de', level: 'A2', idea: 'Escuchá el audio de una noticia antes de leerla. ¿Cuánto entendiste?' },
  { source: 'DW Top-Thema', url: 'https://learngerman.dw.com', level: 'B1', idea: 'Un artículo con glosario. Guardá 5 palabras con su artículo.' },
  { source: 'Klexikon', url: 'https://klexikon.zum.de', level: 'A2', idea: 'Buscá un animal que te guste mucho y leé el primer párrafo en voz alta.' },
  { source: 'Die Sendung mit der Maus', url: 'https://www.wdrmaus.de', level: 'A2', idea: 'Una Sachgeschichte: cómo se hace algo de todos los días.' },
]

export type Book = { title: string; author: string; level: Level; why: string }
export const BOOKS: Book[] = [
  { title: 'Die kleine Raupe Nimmersatt', author: 'Eric Carle', level: 'A1', why: 'La oruguita glotona. Días de la semana, números y comida: todo A1.' },
  { title: 'Der Grüffelo', author: 'Julia Donaldson', level: 'A1', why: 'En rima, para leer en voz alta por llamada.' },
  { title: 'Oh, wie schön ist Panama', author: 'Janosch', level: 'A1', why: 'Un osito y un tigre amigos que buscan su lugar soñado.' },
  { title: 'Café in Berlin (Dino lernt Deutsch 1)', author: 'André Klein', level: 'A1', why: 'Novela corta hecha para aprender, con glosario al pie.' },
  { title: 'German Short Stories for Beginners', author: 'Olly Richards', level: 'A1', why: 'Cuentos cortos con resumen y vocabulario por capítulo.' },
  { title: 'Der kleine Prinz', author: 'Antoine de Saint-Exupéry', level: 'A2', why: 'Ya lo conocen en español: eso ayuda muchísimo.' },
  { title: 'Das doppelte Lottchen', author: 'Erich Kästner', level: 'B1', why: 'Dos gemelas que se encuentran. Dulce y fácil de seguir.' },
  { title: 'Emil und die Detektive', author: 'Erich Kästner', level: 'B1', why: 'Un clásico de aventuras en Berlín.' },
  { title: 'Momo', author: 'Michael Ende', level: 'B1', why: 'Sobre el tiempo y quién nos lo roba. Una meta linda para leer juntos.' },
  { title: 'Die Känguru-Chroniken', author: 'Marc-Uwe Kling', level: 'B1', why: 'Un canguro comunista vive con el autor. Para reírse cuando ya estén en B1.' },
]

/** Lo mismo para los dos: depende solo del día (canción y lectura) o de la semana (libro). */
export function extrasFor(d = new Date()) {
  const k = dayKey(d)
  const pick = <T,>(list: T[], seed: string) => list[Math.min(list.length - 1, Math.floor(hash(seed) * list.length))]
  return { song: pick(SONGS, 'song' + k), read: pick(READS, 'read' + k), book: pick(BOOKS, 'book' + mondayOf(d)) }
}
/** Para el modo suave: canciones lentas. */
export const SOFT_SONGS = SONGS.filter((s) => ['Küssen kann man nicht alleine', 'Junimond', 'Sag mir, wo die Blumen sind', 'Ich will nur', 'Leiser', 'Halt dich an mir fest'].includes(s.title))
