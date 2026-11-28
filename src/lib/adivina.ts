// Motor "Adiviná": un mazo es una lista de cartas. Sirve para cualquier tema.
// Las pistas van de la más difícil a la más fácil. `year` habilita "Más o menos" y "Ordenar".
// `wiki` es el título en Wikipedia en español, para el modo "Foto" (opcional).
// `song` es lo que se busca en iTunes para el modo "Canción" (un pedacito de 30 s que se escucha de a poco).

export type Card = { id: string; answer: string; alts?: string[]; clues: string[]; emoji?: string; year?: number; wiki?: string; song?: string }
export type Deck = { id: string; name: string; emoji: string; cards: Card[]; builtin?: boolean; author?: string }

const d = (id: string, name: string, emoji: string, cards: Omit<Card, 'id'>[]): Deck => ({ id, name, emoji, builtin: true, cards: cards.map((c, i) => ({ ...c, id: `${id}-${i}` })) })

export const BUILTIN_DECKS: Deck[] = [
  d('bandas', 'Bandas y artistas argentinos', '🎸', [
    { answer: 'Soda Stereo', alts: ['soda'], year: 1982, emoji: '🥤🎸📻', wiki: 'Soda Stereo', clues: ['Trío de rock que nació en Buenos Aires a principios de los 80.', 'Su último show fue "El último concierto" en River, en 1997.', 'Un disco se llama "Canción animal".', 'Cantaban "De música ligera".'] },
    { answer: 'Los Fabulosos Cadillacs', alts: ['fabulosos cadillacs', 'cadillacs'], year: 1985, emoji: '🎺🚗💀', wiki: 'Los Fabulosos Cadillacs', clues: ['Mezclan ska, rock y ritmos latinos desde los 80.', 'Ganaron un Grammy como mejor álbum de rock alternativo.', 'Vicentico es su cantante.', '"Matador".'] },
    { answer: 'Patricio Rey y sus Redonditos de Ricota', alts: ['los redondos', 'redondos', 'redonditos de ricota', 'patricio rey'], year: 1976, emoji: '🔴🧀🎤', wiki: 'Patricio Rey y sus Redonditos de Ricota', clues: ['Banda de culto nacida en La Plata.', 'Sus recitales se llamaban "misas".', 'El Indio Solari y Skay Beilinson.', '"Ji ji ji".'] },
    { answer: 'Babasónicos', alts: ['babasonicos', 'babas'], year: 1991, emoji: '👽🕺', wiki: 'Babasónicos', clues: ['Banda de Lanús que arrancó en los 90.', 'Su cantante es Adrián Dárgelos.', 'Discos como "Jessico" e "Infame".', '"Irresponsables".'] },
    { answer: 'Divididos', year: 1988, emoji: '🪨🎸🥁', wiki: 'Divididos', clues: ['Se formaron después de la muerte de Luca Prodan.', 'Los llaman "la aplanadora del rock".', 'Ricardo Mollo y Diego Arnedo.', '"El arriero".'] },
    { answer: 'Sumo', year: 1981, emoji: '🇮🇹🎤🌊', wiki: 'Sumo (banda)', clues: ['Banda de los 80 liderada por un italiano.', 'Mezclaban reggae, punk y rock.', 'Luca Prodan.', '"La rubia tarada".'] },
    { answer: 'Los Piojos', alts: ['piojos'], year: 1988, emoji: '🐜🥁', wiki: 'Los Piojos', clues: ['Banda de El Palomar.', 'Su cantante es Ciro Martínez.', 'Hicieron un recital de despedida enorme en River en 2009.', '"Tan solo".'] },
    { answer: 'Mercedes Sosa', alts: ['la negra sosa'], emoji: '🎤🌾🪘', wiki: 'Mercedes Sosa', clues: ['Una de las voces más grandes de Latinoamérica.', 'Era tucumana.', 'La llamaban "La Negra".', 'Cantó "Gracias a la vida" y "Solo le pido a Dios".'] },
    { answer: 'Fito Páez', alts: ['fito', 'fito paez'], emoji: '🎹🌹', wiki: 'Fito Páez', clues: ['Músico rosarino.', 'Toca el piano.', 'Un disco suyo es el más vendido de la historia del rock argentino.', '"El amor después del amor".'] },
    { answer: 'Charly García', alts: ['charly', 'charly garcia'], emoji: '🎹🖤🤍', wiki: 'Charly García', clues: ['Estuvo en Sui Generis y en Serú Girán.', 'Su bigote bicolor es famoso.', '"Say no more".', '"Demoliendo hoteles".'] },
    { answer: 'Andrés Calamaro', alts: ['calamaro', 'andres calamaro'], emoji: '🎙️🍷', wiki: 'Andrés Calamaro', clues: ['Pasó por Los Abuelos de la Nada y Los Rodríguez.', 'Vivió muchos años en España.', 'Un disco suyo se llama "Honestidad brutal".', '"Flaca".'] },
    { answer: 'Tini', alts: ['tini stoessel', 'martina stoessel'], emoji: '💖🎤📺', wiki: 'Tini Stoessel', clues: ['Empezó en una serie de Disney.', 'Hizo de "Violetta".', 'Se llama Martina.', '"Miénteme", con María Becerra.'] },
    { answer: 'Bizarrap', alts: ['biza'], emoji: '🧢🕶️🎛️', wiki: 'Bizarrap', clues: ['Productor que graba "sessions" con otros artistas.', 'Siempre aparece con gorra y lentes.', 'Es de Ramos Mejía.', 'La session con Shakira rompió récords.'] },
    { answer: 'Duki', emoji: '🔥🎤👟', wiki: 'Duki', clues: ['Salió de las batallas de freestyle.', 'Uno de los primeros del trap argentino.', 'Se llama Mauro Lombardo.', '"She Don\'t Give a FO".'] },
    { answer: 'Lali', alts: ['lali esposito'], emoji: '💃🎤✨', wiki: 'Lali Espósito', clues: ['Empezó de chica en series de televisión.', 'Estuvo en "Casi Ángeles".', 'Tiene un disco llamado "Disciplina".', 'Espósito.'] },
  ]),
  d('pelis', 'Pelis animadas', '🍿', [
    { answer: 'Toy Story', year: 1995, emoji: '🤠🚀🧸', wiki: 'Toy Story', clues: ['Fue la primera película hecha entera por computadora.', 'Los protagonistas cobran vida cuando nadie los ve.', 'Andy es su dueño.', 'Woody y Buzz.'] },
    { answer: 'El Rey León', alts: ['el rey leon', 'rey leon', 'the lion king'], year: 1994, emoji: '🦁👑🌅', wiki: 'El rey león', clues: ['Transcurre en la sabana africana.', 'Un tío muy malo traiciona a su hermano.', 'Timón y Pumba.', '"Hakuna matata".'] },
    { answer: 'Buscando a Nemo', alts: ['nemo'], year: 2003, emoji: '🐠🔍🌊', wiki: 'Buscando a Nemo', clues: ['Un papá cruza el océano.', 'Llegan hasta Sídney.', 'Dory tiene memoria de corto plazo.', 'Un pez payaso con una aleta chiquita.'] },
    { answer: 'Shrek', year: 2001, emoji: '🧅🟢👸', wiki: 'Shrek', clues: ['Se burla de los cuentos de hadas clásicos.', 'Hay un burro que no para de hablar.', 'La princesa se llama Fiona.', 'Un ogro que vive en un pantano.'] },
    { answer: 'Up', alts: ['up una aventura de altura'], year: 2009, emoji: '🎈🏠👴', wiki: 'Up (película)', clues: ['Empieza con uno de los comienzos más tristes del cine.', 'Hay un perro que habla con un collar.', 'Un nene explorador llamado Russell.', 'Una casa que vuela con globos.'] },
    { answer: 'Frozen', year: 2013, emoji: '❄️👭⛄', wiki: 'Frozen', clues: ['Dos hermanas en un reino del norte.', 'Un reno llamado Sven.', 'Un muñeco de nieve que ama el verano.', '"Libre soy".'] },
    { answer: 'Coco', year: 2017, emoji: '💀🎸🌼', wiki: 'Coco (película de 2017)', clues: ['Transcurre en México.', 'Un perro callejero llamado Dante.', 'Pasa en el Día de Muertos.', '"Recuérdame".'] },
    { answer: 'Ratatouille', year: 2007, emoji: '🐀👨‍🍳🇫🇷', wiki: 'Ratatouille (película)', clues: ['Transcurre en París.', 'Un crítico gastronómico muy serio.', '"Cualquiera puede cocinar".', 'Una rata cocinera llamada Remy.'] },
    { answer: 'Intensa-Mente', alts: ['intensamente', 'intensa mente', 'inside out'], year: 2015, emoji: '😊😢😡😱🤢', wiki: 'Intensa-Mente', clues: ['Pasa casi toda adentro de una cabeza.', 'Riley se muda de ciudad.', 'Hay un amigo imaginario llamado Bing Bong.', 'Alegría y Tristeza.'] },
    { answer: 'El viaje de Chihiro', alts: ['chihiro', 'el viaje de chihiro'], year: 2001, emoji: '🐉🛁👧', wiki: 'El viaje de Chihiro', clues: ['Es del Studio Ghibli.', 'Ganó el Oscar a mejor película animada.', 'Sus papás se convierten en cerdos.', 'Una casa de baños para espíritus.'] },
    { answer: 'Mi vecino Totoro', alts: ['totoro', 'mi vecino totoro'], year: 1988, emoji: '🌳🐾☂️', wiki: 'Mi vecino Totoro', clues: ['También es del Studio Ghibli.', 'Dos hermanas se mudan al campo.', 'Un colectivo con forma de gato.', 'Un espíritu del bosque gigante y peludo.'] },
    { answer: 'Monsters Inc', alts: ['monsters inc', 'monsters, inc.', 'monsters'], year: 2001, emoji: '👹🚪👧', wiki: 'Monsters, Inc.', clues: ['Una fábrica que funciona con gritos.', 'Hay puertas a los cuartos de los chicos.', 'Una nena llamada Boo.', 'Sulley y Mike Wazowski.'] },
    { answer: 'WALL-E', alts: ['walle', 'wall e', 'wall-e'], year: 2008, emoji: '🤖🌱🚀', wiki: 'WALL·E', clues: ['Casi no tiene diálogos al principio.', 'La Tierra quedó llena de basura.', 'Se enamora de EVA.', 'Un robot que junta basura.'] },
    { answer: 'Enredados', alts: ['rapunzel', 'tangled'], year: 2010, emoji: '👱‍♀️🏰🏮', wiki: 'Enredados', clues: ['Un caballo llamado Maximus.', 'Faroles que se sueltan una vez por año.', 'Un ladrón llamado Flynn Rider.', 'Una princesa con el pelo larguísimo.'] },
    { answer: 'La Sirenita', alts: ['sirenita', 'la sirenita'], year: 1989, emoji: '🧜‍♀️🦀🐚', wiki: 'La sirenita (película de 1989)', clues: ['Cambia su voz por algo que quiere mucho.', 'Una bruja del mar llamada Úrsula.', 'Un cangrejo llamado Sebastián.', 'Ariel.'] },
  ]),
  d('animales', 'Animales', '🐾', [
    { answer: 'Ajolote', alts: ['axolotl'], emoji: '🦎💗😊', wiki: 'Ambystoma mexicanum', clues: ['Anfibio que vive en lagos de México.', 'Puede regenerar partes de su cuerpo.', 'Parece que siempre sonríe.', 'Tiene como "plumitas" rosadas a los costados de la cabeza.'] },
    { answer: 'Carpincho', alts: ['capibara'], emoji: '🟫🛁🐦', wiki: 'Hydrochoerus hydrochaeris', clues: ['Es el roedor más grande del mundo.', 'Le encanta el agua.', 'Los otros animales se le suben encima.', 'Se hicieron famosos en Nordelta.'] },
    { answer: 'Pulpo', emoji: '🐙💙🧠', wiki: 'Octopoda', clues: ['Tiene tres corazones.', 'Su sangre es azul.', 'Puede cambiar de color y de textura.', 'Ocho brazos.'] },
    { answer: 'Nutria marina', alts: ['nutria'], emoji: '🦦🤝🌊', wiki: 'Enhydra lutris', clues: ['Usa piedras como herramientas.', 'Tiene el pelaje más denso del reino animal.', 'Duerme flotando panza arriba.', 'Se toma de la mano para no separarse.'] },
    { answer: 'Colibrí', alts: ['colibri', 'picaflor'], emoji: '🐦🌺💨', wiki: 'Trochilidae', clues: ['Su corazón puede latir más de mil veces por minuto.', 'Toma néctar de las flores.', 'Puede quedarse quieto en el aire.', 'El único pájaro que vuela hacia atrás.'] },
    { answer: 'Hornero', emoji: '🐦🏠🟤', wiki: 'Furnarius rufus', clues: ['Es un pájaro marrón muy común en Argentina.', 'Es el ave nacional.', 'Construye su casa con barro.', 'Su nido parece un hornito.'] },
    { answer: 'Koala', emoji: '🐨🌿😴', wiki: 'Phascolarctos cinereus', clues: ['Es un marsupial.', 'Vive en Australia.', 'Duerme casi 20 horas por día.', 'Come hojas de eucalipto.'] },
    { answer: 'Perezoso', emoji: '🦥🌳🐢', wiki: 'Folivora', clues: ['Vive en las selvas de América.', 'Le crecen algas en el pelo.', 'Baja del árbol más o menos una vez por semana.', 'Es lentísimo.'] },
    { answer: 'Panda rojo', emoji: '🐼🔴🦊', wiki: 'Ailurus fulgens', clues: ['Vive en el Himalaya.', 'Tiene una cola larga con anillos.', 'Parece un zorrito.', 'Comparte nombre con un oso blanco y negro.'] },
    { answer: 'Yaguareté', alts: ['yaguarete', 'jaguar'], emoji: '🐆🌿🇦🇷', wiki: 'Panthera onca', clues: ['Es el felino más grande de América.', 'Está en peligro en Argentina.', 'Le gusta nadar.', 'Tiene manchas con forma de rosetas.'] },
    { answer: 'Flamenco', emoji: '🦩💗🦵', wiki: 'Phoenicopteridae', clues: ['Vive en lagunas saladas.', 'Come con la cabeza dada vuelta.', 'Es rosado por lo que come.', 'Duerme parado en una pata.'] },
    { answer: 'Ballena azul', emoji: '🐋💙📏', wiki: 'Balaenoptera musculus', clues: ['Come casi solo krill.', 'Su corazón es del tamaño de un auto chico.', 'Su canto se escucha a kilómetros.', 'Es el animal más grande que existió.'] },
  ]),
  d('paises', 'Países y banderas', '🗺️', [
    { answer: 'Japón', alts: ['japon'], emoji: '🇯🇵', wiki: 'Japón', clues: ['Es un país hecho de islas.', 'Tiene trenes bala.', 'Ahí nacieron el sushi y el anime.', 'Su capital es Tokio.'] },
    { answer: 'Brasil', emoji: '🇧🇷', wiki: 'Brasil', clues: ['Es el país más grande de Sudamérica.', 'Su bandera tiene un cielo estrellado.', 'Carnaval, samba y caipirinha.', 'Su capital es Brasilia.'] },
    { answer: 'Italia', emoji: '🇮🇹', wiki: 'Italia', clues: ['Tiene adentro dos países chiquitos.', 'Muchos argentinos tienen abuelos de ahí.', 'Pizza, pasta y gelato.', 'Tiene forma de bota.'] },
    { answer: 'México', alts: ['mexico'], emoji: '🇲🇽', wiki: 'México', clues: ['Tiene pirámides antiguas.', 'Celebran el Día de Muertos.', 'Tacos, mariachis y tequila.', 'Su bandera tiene un águila comiendo una serpiente.'] },
    { answer: 'Islandia', emoji: '🇮🇸', wiki: 'Islandia', clues: ['Tiene volcanes y glaciares al mismo tiempo.', 'Casi no tiene árboles.', 'Se ven auroras boreales.', 'Su capital es Reikiavik.'] },
    { answer: 'Grecia', emoji: '🇬🇷', wiki: 'Grecia', clues: ['Ahí nacieron los Juegos Olímpicos.', 'Tiene miles de islas.', 'Casitas blancas con techos azules.', 'Su capital es Atenas.'] },
    { answer: 'Egipto', emoji: '🇪🇬', wiki: 'Egipto', clues: ['Lo cruza un río larguísimo.', 'Tenía faraones.', 'Una esfinge enorme.', 'Las pirámides de Guiza.'] },
    { answer: 'Canadá', alts: ['canada'], emoji: '🇨🇦', wiki: 'Canadá', clues: ['Es el segundo país más grande del mundo.', 'Ahí se habla inglés y francés.', 'Jarabe de arce.', 'Su bandera tiene una hoja roja.'] },
    { answer: 'Perú', alts: ['peru'], emoji: '🇵🇪', wiki: 'Perú', clues: ['Su comida es de las más premiadas del mundo.', 'Tiene llamas y alpacas.', 'Ceviche y pisco.', 'Machu Picchu.'] },
    { answer: 'Noruega', emoji: '🇳🇴', wiki: 'Noruega', clues: ['Tiene fiordos.', 'En verano el sol casi no se esconde.', 'Tierra de vikingos.', 'Su capital es Oslo.'] },
    { answer: 'India', emoji: '🇮🇳', wiki: 'India', clues: ['Es el país con más habitantes del mundo.', 'Ahí se inventó el ajedrez.', 'El Taj Mahal.', 'Su capital es Nueva Delhi.'] },
    { answer: 'Australia', emoji: '🇦🇺', wiki: 'Australia', clues: ['Es un país y un continente.', 'Ahí es verano en Navidad.', 'Canguros y koalas.', 'La Ópera de Sídney.'] },
  ]),
  d('comidas', 'Comidas', '🍽️', [
    { answer: 'Empanada', alts: ['empanadas'], emoji: '🥟🔥🫓', clues: ['Cada provincia tiene su versión.', 'Se cierra con un repulgue.', 'Puede ser de carne, pollo, jamón y queso…', 'Masa rellena, al horno o frita.'] },
    { answer: 'Alfajor', alts: ['alfajores'], emoji: '🍪🍫🟤', clues: ['Tiene origen árabe y llegó por España.', 'Mar del Plata es famosa por ellos.', 'Dos tapitas y algo en el medio.', 'Bañado en chocolate y con dulce de leche.'] },
    { answer: 'Sushi', emoji: '🍣🥢🐟', clues: ['Viene de Japón.', 'Se come con palitos.', 'Arroz con vinagre.', 'Rolls con salmón.'] },
    { answer: 'Paella', emoji: '🥘🦐🍋', clues: ['Viene de Valencia.', 'Se hace en una sartén grande y chata.', 'Lleva azafrán.', 'Arroz con mariscos.'] },
    { answer: 'Ramen', emoji: '🍜🥚🥢', clues: ['Plato japonés de origen chino.', 'Se toma haciendo ruido y está bien.', 'Lleva un huevo marinado.', 'Fideos en un caldo.'] },
    { answer: 'Medialuna', alts: ['medialunas', 'croissant'], emoji: '🥐☕🌙', clues: ['Las hay de manteca y de grasa.', 'Van con café con leche.', 'Tienen forma de luna.', 'Factura clásica del desayuno.'] },
    { answer: 'Asado', emoji: '🔥🥩🧑‍🍳', clues: ['Es un ritual de domingo.', 'Hay alguien a cargo que nadie toca.', 'Vacío, chorizo, morcilla.', 'Carne a la parrilla.'] },
    { answer: 'Tacos', alts: ['taco'], emoji: '🌮🌶️🇲🇽', clues: ['Vienen de México.', 'Se comen con la mano.', 'Al pastor es uno de los más famosos.', 'Tortilla de maíz doblada y rellena.'] },
    { answer: 'Churros', alts: ['churro'], emoji: '🥖🍫🌀', clues: ['Se comen mucho en la costa.', 'Pueden estar rellenos de dulce de leche.', 'Van con azúcar por encima.', 'Masa frita alargada.'] },
    { answer: 'Locro', emoji: '🥣🌽🇦🇷', clues: ['Es un guiso del norte.', 'Se come mucho el 25 de mayo.', 'Lleva zapallo y porotos.', 'Guiso de maíz blanco.'] },
    { answer: 'Ñoquis', alts: ['noquis', 'ñoqui', 'gnocchi'], emoji: '🥔🍝💵', clues: ['Vienen de Italia.', 'Se hacen con papa.', 'Se pone plata abajo del plato.', 'Se comen el 29.'] },
    { answer: 'Dulce de leche', emoji: '🥛🍯🥄', clues: ['Argentina y Uruguay discuten quién lo inventó.', 'Se hace con leche y azúcar a fuego lento.', 'Va en alfajores, facturas y panqueques.', 'Repostero o colonial.'] },
  ]),
]

/** Para comparar respuestas: sin tildes, sin mayúsculas, sin artículos al principio. */
export function normAnswer(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9ñ ]/g, ' ').replace(/^(el|la|los|las|the) /, '').replace(/\s+/g, ' ').trim()
}
function lev(a: string, b: string) {
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) m[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return m[a.length][b.length]
}
/** Acepta errores de tipeo chiquitos (una letra cada 6). */
export function isRight(guess: string, c: Card) {
  const g = normAnswer(guess)
  if (!g) return false
  return [c.answer, ...(c.alts ?? [])].some((x) => { const n = normAnswer(x); return n === g || lev(n, g) <= Math.floor(n.length / 6) })
}
export const initials = (s: string) => s.split(/\s+/).map((w) => w[0].toUpperCase() + '·'.repeat(Math.max(0, w.length - 1))).join('  ')

/** Canciones para el modo "Canción" del mazo de bandas (se busca el fragmento en iTunes). */
const SONGS: Record<string, string> = {
  'Soda Stereo': 'Soda Stereo De música ligera', 'Los Fabulosos Cadillacs': 'Fabulosos Cadillacs Matador', 'Patricio Rey y sus Redonditos de Ricota': 'Redonditos de Ricota Ji ji ji',
  Babasónicos: 'Babasónicos Irresponsables', Divididos: 'Divididos El arriero', Sumo: 'Sumo La rubia tarada', 'Los Piojos': 'Los Piojos Tan solo',
  'Mercedes Sosa': 'Mercedes Sosa Gracias a la vida', 'Fito Páez': 'Fito Páez Mariposa tecknicolor', 'Charly García': 'Charly García Demoliendo hoteles',
  'Andrés Calamaro': 'Andrés Calamaro Flaca', Tini: 'Tini Miénteme', Bizarrap: 'Bizarrap Quevedo Session 52', Duki: 'Duki She Don\'t Give a FO', Lali: 'Lali Disciplina',
}
for (const c of BUILTIN_DECKS[0].cards) if (SONGS[c.answer]) c.song = SONGS[c.answer]
