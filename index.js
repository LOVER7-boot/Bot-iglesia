const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion, Browsers, downloadContentFromMessage } = require('@whiskeysockets/baileys');
const pino = require('pino');
const express = require('express');
const fs = require('fs');
const app = express();
app.use(express.json());
const PRECIO_POR_PERSONA = 10;
const NOMBRE_EVENTO = 'Navidad en Modo ON';
const FECHA_EVENTO = new Date(2026, 11, 19);
const FOTO_EVENTO = 'https://i.postimg.cc/jd2YZdVp/IMG-20261213-WA0108.jpg';
const QR_COBRO_FIJO = 'https://i.postimg.cc/nLbv3zWQ/IMG-20261210-WA0142.jpg';
const NOMBRE_CUENTA = 'Luis Oliver Torrico Saabedra';
const CUENTA_DESTINO = '63604338';
const ADMINES = ['59163604338','59175050604','59170487516','59171676911','59175144764'];
const ADMINES_LID = [];
const NUMERO_TESORERO = '59163604338@s.whatsapp.net';
function fechaBoliviaHoy() {
  const ahora = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/La_Paz' }));
  return ahora.getFullYear() + '-' + (ahora.getMonth()+1) + '-' + ahora.getDate();
}
function yaMandoHoy() {
  try {
    if(!fs.existsSync('ultimo-versiculo.txt')) return false;
    return fs.readFileSync('ultimo-versiculo.txt', 'utf8').trim() === fechaBoliviaHoy();
  } catch(e) { return false; }
}
function marcarVersiculoHoy() {
  try { fs.writeFileSync('ultimo-versiculo.txt', fechaBoliviaHoy()); } catch(e) {}
}
function esAdminSimple(jid) {
  if(!jid) return false;
  const numero = jid.split('@')[0].split(':')[0];
  if(ADMINES.includes(numero)) return true;
  if(ADMINES_LID.includes(jid)) return true;
  if(ADMINES_LID.includes(numero + '@lid')) return true;
  if(/^\d{8}$/.test(numero) && ADMINES.some(a => a === '591' + numero)) return true;
  return false;
}
function normalizarJid(jid) { if(!jid) return ''; return jid.split('@')[0].split(':')[0]; }
function normalizarNombre(n) { return (n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').trim().replace(/\s+/g, ' '); }
const GENERO_INICIAL = {
  'ruth': 'F', 'oliver': 'M', 'cesia': 'F', 'juanjooo': 'M', 'jhon david': 'M', 'aaron': 'M',
  'madelen': 'F', 'jhon jesus': 'M', 'franco': 'M', 'danna lucia': 'F', 'sarita': 'F', 'naho': 'F',
  'gabo': 'M', 'bebi': 'F', 'juan matias': 'M', 'elda': 'F', 'josue': 'M', 'jhon jairo': 'M',
  'yuren matinez': 'M', 'genesis': 'F', 'mathias': 'M', 'yoseph': 'M', 'antony': 'M',
  'matias ara.': 'M', 'leonel': 'M', 'valera': 'F', 'danna nicol': 'F', 'yuliana torre': 'F',
  'gabriela tapia': 'F', 'fernanda': 'F', 'mayte arcani': 'F', 'evelin': 'F', 'yanet': 'F', 'nicol': 'F'
};
function generoDe(nombre) { const n = normalizarNombre(nombre); return GENERO_INICIAL[n] || ''; }
// ===== BOT PARA JOVENES CRISTIANOS - BIBLIA REINA VALERA 1960 - 66 LIBROS - EVANGELICA =====
const LIBROS_EVANGELICOS = {
  'genesis': 1, 'exodo': 2, 'levitico': 3, 'numeros': 4, 'deuteronomio': 5,
  'josue': 6, 'jueces': 7, 'rut': 8, '1 samuel': 9, '2 samuel': 10,
  '1 reyes': 11, '2 reyes': 12, '1 cronicas': 13, '2 cronicas': 14, 'esdras': 15,
  'nehemias': 16, 'ester': 17, 'job': 18, 'salmos': 19, 'proverbios': 20,
  'eclesiastes': 21, 'cantares': 22, 'isaias': 23, 'jeremias': 24, 'lamentaciones': 25,
  'ezequiel': 26, 'daniel': 27, 'oseas': 28, 'joel': 29, 'amos': 30,
  'abdias': 31, 'jonas': 32, 'miqueas': 33, 'nahum': 34, 'habacuc': 35,
  'sofonias': 36, 'hageo': 37, 'zacarias': 38, 'malaquias': 39,
  'mateo': 40, 'marcos': 41, 'lucas': 42, 'juan': 43, 'hechos': 44,
  'romanos': 45, '1 corintios': 46, '2 corintios': 47, 'galatas': 48, 'efesios': 49,
  'filipenses': 50, 'colosenses': 51, '1 tesalonicenses': 52, '2 tesalonicenses': 53, '1 timoteo': 54,
  '2 timoteo': 55, 'tito': 56, 'filemon': 57, 'hebreos': 58, 'santiago': 59,
  '1 pedro': 60, '2 pedro': 61, '1 juan': 62, '2 juan': 63, '3 juan': 64,
  'judas': 65, 'apocalipsis': 66,
  'salmo': 19, 'gen': 1, 'ex': 2, 'lev': 3, 'num': 4, 'deut': 5,
  '1 sam': 9, '2 sam': 10, '1 rey': 11, '2 rey': 12, '1 cro': 13, '2 cro': 14,
  'neh': 16, 'est': 17, 'prov': 20, 'ecl': 21, 'cant': 22, 'isa': 23,
  'jer': 24, 'lam': 25, 'ezeq': 26, 'dan': 27, 'os': 28, 'abd': 31,
  'jon': 32, 'miq': 33, 'nah': 34, 'hab': 35, 'sof': 36, 'hag': 37,
  'zac': 38, 'mal': 39, 'mat': 40, 'mar': 41, 'luc': 42, 'jn': 43,
  'hech': 44, 'rom': 45, '1 cor': 46, '2 cor': 47, 'gal': 48, 'efe': 49,
  'fil': 50, 'col': 51, '1 tes': 52, '2 tes': 53, '1 tim': 54, '2 tim': 55,
  'tit': 56, 'flm': 57, 'heb': 58, 'sant': 59, '1 pe': 60, '2 pe': 61,
  '1 jn': 62, '2 jn': 63, '3 jn': 64, 'jud': 65, 'apoc': 66,
};
const LIBROS_CATOLICOS_NO_INCLUIDOS = ['tobias','tobit','judit','judith','sabiduria','sabiduría','eclesiastico','eclesiástico','baruc','1 macabeos','2 macabeos','macabeos','susana','bel','adiciones'];
const BIBLIA = {
  'juan 3:16': { texto: 'Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.', msg: 'Bro, Dios te ama tanto que dio lo más valioso por ti. No estás solo, eres amado.' },
  'salmos 23:1': { texto: 'Jehová es mi pastor; nada me faltará.', msg: 'Si Dios es tu pastor, no te falta nada. Él te cuida, te guía y te provee.' },
  'salmos 23:4': { texto: 'Aunque ande en valle de sombra de muerte, no temeré mal alguno, porque tú estarás conmigo; tu vara y tu cayado me infundirán aliento.', msg: 'Aun en tu momento más oscuro, Dios camina contigo. No temas.' },
  'jeremias 29:11': { texto: 'Porque yo sé los pensamientos que tengo acerca de vosotros, dice Jehová, pensamientos de paz, y no de mal, para daros el fin que esperáis.', msg: 'Dios ya tiene un plan bueno para ti, aunque hoy no lo veas. Confía.' },
  'filipenses 4:13': { texto: 'Todo lo puedo en Cristo que me fortalece.', msg: 'No es por tu fuerza, es por la de Él. Tú puedes, con Cristo.' },
  'romanos 8:28': { texto: 'Y sabemos que a los que aman a Dios, todas las cosas les ayudan a bien, esto es, a los que conforme a su propósito son llamados.', msg: 'Aun lo que hoy duele, Dios lo puede usar para tu bien.' },
  'isaias 41:10': { texto: 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia.', msg: 'Cuando sientas miedo, recuerda: Dios está contigo y te sostiene.' },
  'mateo 11:28': { texto: 'Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.', msg: 'Si estás cansado, ven a Jesús. En Él hay descanso de verdad.' },
  'proverbios 3:5': { texto: 'Fíate de Jehová de todo tu corazón, y no te apoyes en tu propia prudencia.', msg: 'No tienes que entenderlo todo, solo confía en Dios.' },
  'salmos 46:1': { texto: 'Dios es nuestro amparo y fortaleza, nuestro pronto auxilio en las tribulaciones.', msg: 'En medio de la tormenta, Dios es tu refugio seguro.' },
  'juan 14:6': { texto: 'Jesús le dijo: Yo soy el camino, y la verdad, y la vida; nadie viene al Padre, sino por mí.', msg: 'Jesús es el camino. Si estás perdido, Él te guía a casa.' },
  'romanos 10:9': { texto: 'Que si confesares con tu boca que Jesús es el Señor, y creyeres en tu corazón que Dios le levantó de los muertos, serás salvo.', msg: 'La salvación es por creer y confesar a Jesús. Así de cerca está.' },
  'salmos 121:1': { texto: 'Alzaré mis ojos a los montes; ¿de dónde vendrá mi socorro?', msg: 'Tu ayuda no viene de la gente, viene de Dios.' },
  'salmos 121:2': { texto: 'Mi socorro viene de Jehová, que hizo el cielo y la tierra.', msg: 'El que hizo el cielo y la tierra, te ayuda a ti.' },
  'filipenses 4:6': { texto: 'Por nada estéis afanosos, sino sean conocidas vuestras peticiones delante de Dios en toda oración y ruego, con acción de gracias.', msg: 'En vez de ansiedad, oración. Cuéntale a Dios lo que te preocupa.' },
  'filipenses 4:7': { texto: 'Y la paz de Dios, que sobrepasa todo entendimiento, guardará vuestros corazones y vuestros pensamientos en Cristo Jesús.', msg: 'Dios te puede dar una paz que no se explica, pero se siente.' },
  '1 juan 4:19': { texto: 'Nosotros le amamos a él, porque él nos amó primero.', msg: 'Tú no tienes que ganarte su amor, Él ya te amó primero.' },
  '1 corintios 13:4': { texto: 'El amor es sufrido, es benigno; el amor no tiene envidia, el amor no es jactancioso, no se envanece.', msg: 'El amor de verdad es paciente y bueno. Así te ama Dios.' },
  'josue 1:9': { texto: 'Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas.', msg: 'Sé valiente, Dios va contigo a donde vayas.' },
  'mateo 6:33': { texto: 'Mas buscad primeramente el reino de Dios y su justicia, y todas estas cosas os serán añadidas.', msg: 'Pon a Dios primero, y lo demás Él lo añade.' },
  'salmos 37:4': { texto: 'Deléitate asimismo en Jehová, y él te concederá las peticiones de tu corazón.', msg: 'Cuando tu deleite es Dios, tus deseos se alinean con los de Él.' },
  'romanos 12:2': { texto: 'No os conforméis a este siglo, sino transformaos por medio de la renovación de vuestro entendimiento, para que comprobéis cuál sea la buena voluntad de Dios, agradable y perfecta.', msg: 'Dios quiere renovar tu mente, no que copies al mundo.' },
  '2 corintios 5:17': { texto: 'De modo que si alguno está en Cristo, nueva criatura es; las cosas viejas pasaron; he aquí todas son hechas nuevas.', msg: 'En Cristo tienes un nuevo comienzo. Tu pasado no te define.' },
  'salmos 139:14': { texto: 'Te alabaré; porque formidables, maravillosas son tus obras; estoy maravillado, y mi alma lo sabe muy bien.', msg: 'Eres una obra maravillosa de Dios. No eres un error.' },
  'efesios 2:8': { texto: 'Porque por gracia sois salvos por medio de la fe; y esto no de vosotros, pues es don de Dios.', msg: 'No tienes que ganarte el cielo, es un regalo por gracia.' },
  'hebreos 11:1': { texto: 'Es, pues, la fe la certeza de lo que se espera, la convicción de lo que no se ve.', msg: 'Fe es creer aunque todavía no veas. Dios ya está obrando.' },
  'marcos 11:24': { texto: 'Por tanto, os digo que todo lo que pidiereis orando, creed que lo recibiréis, y os vendrá.', msg: 'Ora creyendo. Dios escucha.' },
  'salmos 34:18': { texto: 'Cercano está Jehová a los quebrantados de corazón; y salva a los contritos de espíritu.', msg: 'Si tu corazón está roto, Dios está más cerca de lo que crees.' },
  'isaias 40:31': { texto: 'Pero los que esperan a Jehová tendrán nuevas fuerzas; levantarán alas como las águilas; correrán, y no se cansarán; caminarán, y no se fatigarán.', msg: 'Espera en Dios y Él te renueva las fuerzas.' },
  '1 pedro 5:7': { texto: 'Echando toda vuestra ansiedad sobre él, porque él tiene cuidado de vosotros.', msg: 'No cargues solo tu ansiedad, échala sobre Dios. Él cuida de ti.' },
  'juan 10:10': { texto: 'El ladrón no viene sino para hurtar y matar y destruir; yo he venido para que tengan vida, y para que la tengan en abundancia.', msg: 'Jesús vino para darte vida abundante, no una vida a medias.' },
  'galatas 5:22': { texto: 'Mas el fruto del Espíritu es amor, gozo, paz, paciencia, benignidad, bondad, fe.', msg: 'Cuando el Espíritu vive en ti, tu vida empieza a dar fruto bueno.' },
  'mateo 5:16': { texto: 'Así alumbre vuestra luz delante de los hombres, para que vean vuestras buenas obras, y glorifiquen a vuestro Padre que está en los cielos.', msg: 'Tu luz puede hacer que otros vean a Dios. Brilla, joven.' },
  'salmos 19:14': { texto: 'Sean gratos los dichos de mi boca y la meditación de mi corazón delante de ti, oh Jehová, roca mía, y redentor mío.', msg: 'Que lo que hables y pienses le agrade a Dios.' },
  'proverbios 16:3': { texto: 'Encomienda a Jehová tus obras, y tus pensamientos serán afirmados.', msg: 'Pon tus planes en manos de Dios y Él te dará dirección.' },
  'lamentaciones 3:22': { texto: 'Por la misericordia de Jehová no hemos sido consumidos, porque nunca decayeron sus misericordias.', msg: 'Cada mañana, la misericordia de Dios es nueva para ti.' },
  'lamentaciones 3:23': { texto: 'Nuevas son cada mañana; grande es tu fidelidad.', msg: 'Hoy es un nuevo día, y Dios es fiel otra vez.' },
  'salmos 27:1': { texto: 'Jehová es mi luz y mi salvación; ¿de quién temeré? Jehová es la fortaleza de mi vida; ¿de quién he de atemorizarme?', msg: 'Si Dios es tu luz y tu fortaleza, ¿de quién vas a temer?' },
  'romanos 15:13': { texto: 'Y el Dios de esperanza os llene de todo gozo y paz en el creer, para que abundéis en esperanza por el poder del Espíritu Santo.', msg: 'Dios quiere llenarte de gozo, paz y esperanza.' },
  'colosenses 3:23': { texto: 'Y todo lo que hagáis, hacedlo de corazón, como para el Señor y no para los hombres.', msg: 'Haz todo como para Dios, no para impresionar a la gente.' },
  'santiago 1:5': { texto: 'Y si alguno de vosotros tiene falta de sabiduría, pídala a Dios, el cual da a todos abundantemente y sin reproche, y le será dada.', msg: 'Si no sabes qué hacer, pídele sabiduría a Dios. Él da sin reproche.' },
  '1 tesalonicenses 5:16': { texto: 'Estad siempre gozosos.', msg: 'El gozo no depende de lo que pasa, depende de quién está contigo.' },
  'salmos 100:4': { texto: 'Entrad por sus puertas con acción de gracias, por sus atrios con alabanza; alabadle, bendecid su nombre.', msg: 'Empieza tu día con gratitud, eso cambia todo.' },
  'miqueas 6:8': { texto: 'Oh hombre, él te ha declarado lo que es bueno, y qué pide Jehová de ti: solamente hacer justicia, y amar misericordia, y humillarte ante tu Dios.', msg: 'Dios pide algo simple: justicia, misericordia y humildad.' },
  'mateo 28:20': { texto: 'He aquí yo estoy con vosotros todos los días, hasta el fin del mundo. Amén.', msg: 'Jesús prometió estar contigo todos los días. Todos.' },
  'apocalipsis 21:4': { texto: 'Enjugará Dios toda lágrima de los ojos de ellos; y ya no habrá muerte, ni habrá más llanto, ni clamor, ni dolor; porque las primeras cosas pasaron.', msg: 'Un día Dios secará toda lágrima. El dolor no es para siempre.' },
  'juan 1:1': { texto: 'En el principio era el Verbo, y el Verbo era con Dios, y el Verbo era Dios.', msg: 'Jesús existe desde el principio. Él es Dios.' },
  'genesis 1:1': { texto: 'En el principio creó Dios los cielos y la tierra.', msg: 'Todo empezó con Dios. Y tu historia también está en sus manos.' },
  'exodo 20:12': { texto: 'Honra a tu padre y a tu madre, para que tus días se alarguen en la tierra que Jehová tu Dios te da.', msg: 'Honrar a tus padres trae bendición a tu vida.' },
  '2 corintios 9:7': { texto: 'Cada uno dé como propuso en su corazón: no con tristeza, ni por necesidad, porque Dios ama al dador alegre.', msg: 'Dios ama al que da con alegría, no por obligación. Gracias por tu corazón generoso.' },
  'lucas 6:38': { texto: 'Dad, y se os dará; medida buena, apretada, remecida y rebosando darán en vuestro regazo; porque con la misma medida con que medís, os volverán a medir.', msg: 'Cuando das con amor, Dios te devuelve mucho más.' },
};
const VERSICULOS_POR_TEMA = {
  ansiedad: ['filipenses 4:6','1 pedro 5:7','mateo 11:28','salmos 46:1'],
  miedo: ['isaias 41:10','josue 1:9','salmos 27:1','salmos 23:4'],
  amor: ['juan 3:16','1 corintios 13:4','1 juan 4:19','romanos 8:28'],
  fe: ['hebreos 11:1','marcos 11:24','proverbios 3:5','mateo 6:33'],
  esperanza: ['jeremias 29:11','romanos 15:13','lamentaciones 3:23','isaias 40:31'],
  perdon: ['2 corintios 5:17','1 juan 4:19','lamentaciones 3:22','salmos 34:18'],
  fuerza: ['filipenses 4:13','isaias 40:31','salmos 46:1','josue 1:9'],
  tristeza: ['salmos 34:18','apocalipsis 21:4','mateo 11:28','salmos 23:4'],
  gratitud: ['salmos 100:4','1 tesalonicenses 5:16','salmos 139:14','lamentaciones 3:23'],
  paz: ['filipenses 4:7','juan 14:6','salmos 23:1','romanos 15:13'],
  proposito: ['jeremias 29:11','proverbios 16:3','colosenses 3:23','romanos 12:2'],
};
function formatearVersiculo(ref, data) {
  return `📖 ${ref} - Reina Valera 1960\nJóvenes Cristianos ✝️\n\n"${data.texto}"\n\n🤍 ${data.msg}`;
}
let versiculosUsadosDiario = new Set();
function elegirVersiculoDiario() {
  const keys = Object.keys(BIBLIA);
  let disponibles = keys.filter(k => !versiculosUsadosDiario.has(k));
  if(disponibles.length === 0) { versiculosUsadosDiario.clear(); disponibles = keys; }
  const key = disponibles[Math.floor(Math.random() * disponibles.length)];
  versiculosUsadosDiario.add(key);
  const ref = key.charAt(0).toUpperCase() + key.slice(1);
  return { ref, data: BIBLIA[key] };
}
function esLibroCatolico(libroNorm) { return LIBROS_CATOLICOS_NO_INCLUIDOS.some(c => libroNorm.includes(c)); }
async function buscarVersiculoOnline(libroNorm, cap, vers) {
  try {
    const libroNum = LIBROS_EVANGELICOS[libroNorm];
    if(!libroNum) return null;
    const res = await fetch(`https://bolls.life/get-text/RVR60/${libroNum}/${cap}/${vers}/`);
    const data = await res.json();
    if(data && data[0] && data[0].text) {
      const textoLimpio = data[0].text.replace(/<[^>]*>/g, '').trim();
      return { texto: textoLimpio, msg: 'Dios te habla hoy a través de su Palabra. Guárdala en tu corazón.' };
    }
  } catch(e) {}
  try {
    const res2 = await fetch('https://bible-api.com/' + encodeURIComponent(`${libroNorm} ${cap}:${vers}`) + '?translation=rvr');
    const d2 = await res2.json();
    if(d2 && d2.text) return { texto: d2.text.replace(/\n/g, ' ').trim(), msg: 'Dios te habla hoy a través de su Palabra. Guárdala en tu corazón.' };
  } catch(e) {}
  return null;
}
function detectarVersiculo(t) {
  const m = t.match(/([1-3]?\s?[a-záéíóúñ]+)\s+(\d+)\s*:\s*(\d+)/i);
  if(!m) return null;
  let libro = m[1].trim().toLowerCase();
  const libroNorm = libro.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  if(esLibroCatolico(libroNorm)) return { esCatolico: true, libro: libro, ref: libro + ' ' + m[2] + ':' + m[3] };
  const mapa = { 'salmo': 'salmos', 'cantares': 'cantares' };
  let libroBuscar = mapa[libroNorm] || libroNorm;
  for(const k of Object.keys(BIBLIA)) {
    const kNorm = k.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if(kNorm === `${libroBuscar} ${m[2]}:${m[3]}`) return { key: k, ref: k.charAt(0).toUpperCase() + k.slice(1), libroNorm: libroBuscar, cap: m[2], vers: m[3] };
  }
  const refBonito = libro.charAt(0).toUpperCase() + libro.slice(1) + ' ' + m[2] + ':' + m[3];
  return { key: null, ref: refBonito, libroNorm: libroBuscar, cap: m[2], vers: m[3] };
}
function buscarItem(busqueda) {
  busqueda = busqueda.toLowerCase().trim();
  if(!busqueda) return null;
  if(!isNaN(busqueda)) return lista.find(x => String(x.codigo) === busqueda);
  return lista.find(x => x.nombres.some(n => n.toLowerCase().includes(busqueda)));
}
function buscarDuplicados(nombresNuevos) {
  const duplicados = [];
  const todosEnLista = [];
  lista.forEach(item => { item.nombres.forEach(n => todosEnLista.push({ nombre: n, codigo: item.codigo })); });
  nombresNuevos.forEach(nn => {
    const nnNorm = normalizarNombre(nn);
    const exacto = todosEnLista.find(x => normalizarNombre(x.nombre) === nnNorm);
    if(exacto) { duplicados.push({ nuevo: nn, existente: exacto.nombre, codigo: exacto.codigo }); return; }
    const palabras = nnNorm.split(' ');
    if(palabras.length === 1) {
      const parecido = todosEnLista.find(x => { const en = normalizarNombre(x.nombre).split(' '); return en[0] === nnNorm && en.length > 1; });
      if(parecido) { duplicados.push({ nuevo: nn, existente: parecido.nombre, codigo: parecido.codigo }); return; }
    }
    const repetidoEnLote = nombresNuevos.filter(x => normalizarNombre(x) === nnNorm).length > 1;
    if(repetidoEnLote && !duplicados.find(d => d.nuevo === nn)) duplicados.push({ nuevo: nn, existente: nn, codigo: 'en tu mensaje' });
  });
  return duplicados;
}
function esIntencionDonar(t) {
  return t.includes('quiero donar') || t.includes('quero donar') || t.includes('quiero hacer una donacion') || t.includes('quiero hacer una donación') || t.includes('quiero donación') || t.includes('quiero donacion') || t === 'donar' || t === 'donacion' || t === 'donación' || t.includes('hacer una donacion') || t.includes('hacer una donación') || t.includes('como donar') || t.includes('cómo donar');
}
const CODIGO_GRUPO = 'HPGP7cVFbgfLEmBV2LnBLC';
let ID_GRUPO_IGLESIA = '';
let cacheGrupoMetadata = null;
let sockGlobal = null;
let mensajesPagando = {};
let lista = [];
function crearItem(nombres, generos, estado, codigo, metodo) {
  return { nombres: nombres, generos: generos, pagadorJid: '', pagadorNombre: nombres[0], cantidad: nombres.length, total: nombres.length * PRECIO_POR_PERSONA, metodo: metodo || 'YAPE', estado: estado, codigo: codigo };
}
(function initLista() {
  const datos = [
    ['Ruth','F','PAGADO',1],['Oliver','M','PAGADO',2],['Cesia','F','PAGADO',3],['Juanjooo','M','PAGADO',4],['Jhon David','M','PAGADO',5],['Aarón','M','PAGADO',6],['Madelen','F','PAGADO',7],['Jhon Jesus','M','PAGADO',8],['Franco','M','PAGADO',9],['Danna Lucia','F','PAGADO',10],['Sarita','F','PAGADO',11],['Naho','F','PAGADO',12],['Gabo','M','PAGADO',13],['Bebi','F','PAGADO',14],['Juan Matias','M','PAGADO',15],['Elda','F','PAGADO',16],['Josue','M','PAGADO',17],['Jhon Jairo','M','PAGADO',18],['Yuren Matinez','M','PAGADO',19],['Genesis','F','PAGADO',20],['Mathias','M','PAGADO',21],['Yoseph','M','PAGADO',22],['Antony','M','PAGADO',23],['Matías Ara.','M','PAGADO',24],['Leonel','M','PAGADO',25],['Valera','F','PAGADO',26],['Danna Nicol','F','PAGADO',27],['Yuliana Torre','F','PAGADO',28],['Gabriela Tapia','F','EFECTIVO_PENDIENTE',29],['Fernanda','F','PAGADO',30],['Mayte Arcani','F','PAGADO',31]
  ];
  datos.forEach(d => lista.push(crearItem([d[0]], [d[1]], d[2], d[3], d[2] === 'EFECTIVO_PENDIENTE' ? 'EFECTIVO' : 'YAPE')));
  lista.push(crearItem(['Evelin','Yanet','Nicol'], ['F','F','F'], 'PAGADO', 1028, 'YAPE'));
})();
let listaDonaciones = [
  { nombre: 'Donante anónimo', genero: '', monto: 10, metodo: 'YAPE', estado: 'PAGADO', codigo: 2001 }
];
let codigoDonacionCounter = 2002;
let estados = {};
let codigoCounter = 1029;
let intentosCodigo = 0;
let yaPidolCodigo = false;
let transaccionesUsadas = new Set();
let mapaLidAdmin = {};
let ultimoIndiceBienvenida = -1;
async function revisarVersiculoDiario() {
  try {
    if(!sockGlobal || !ID_GRUPO_IGLESIA) return;
    const ahora = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/La_Paz' }));
    const hora = ahora.getHours();
    if(hora >= 6 && hora < 12 && !yaMandoHoy()) {
      marcarVersiculoHoy();
      const v = elegirVersiculoDiario();
      await sockGlobal.sendMessage(ID_GRUPO_IGLESIA, { text: `☀️ Buenos días familia, jóvenes en Cristo 🤍✝️\n\n📖 Versículo del día - Reina Valera 1960\n\n` + formatearVersiculo(v.ref, v.data) + `\n\nQue Dios les bendiga hoy, ¡a brillar por Jesús! 🔥🙏` });
    }
  } catch(e) { console.log('Error versiculo diario:', e.message); }
}
setInterval(revisarVersiculoDiario, 30000);
function esDespuesDelEvento() {
  const ahora = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/La_Paz' }));
  ahora.setHours(0, 0, 0, 0);
  const evento = new Date(FECHA_EVENTO);
  evento.setHours(0, 0, 0, 0);
  return ahora > evento;
}
function elegirBienvenida(listaMensajes) {
  let idx;
  do { idx = Math.floor(Math.random() * listaMensajes.length); } while(listaMensajes.length > 1 && idx === ultimoIndiceBienvenida);
  ultimoIndiceBienvenida = idx;
  return listaMensajes[idx];
}
function bienvenidaNuevoMiembro(mencion) {
  if(esDespuesDelEvento()) {
    return elegirBienvenida([
      `¡Bienvenido/a ${mencion}! 🤍✨\n\nDios te bendiga por llegar, esta familia de jóvenes te recibe con los brazos abiertos.\n\nAquí crecemos juntos en fe, amistad y propósito. ¡Qué bueno tenerte! 🙏🔥`,
      `¡Bienvenido/a ${mencion}! 🤍\n\n¡Qué bendición tenerte aquí! Eres parte de algo hermoso que Dios está haciendo con esta generación.\n\nSiéntete en casa, esta es tu familia ✝️✨`,
      `¡Bienvenido/a ${mencion}! ✨🤍\n\nDios te trajo hasta aquí por algo especial. Nos alegra muchísimo que seas parte.\n\nQue este grupo sea un lugar donde te sientas amado y acompañado 🙏🔥`,
      `¡Bienvenido/a ${mencion}! 🙏🤍\n\nBienvenido a esta familia, aquí no eres un invitado, eres parte.\n\nQue Dios te bendiga y te acompañe en todo ✨`,
      `¡Bienvenido/a ${mencion}! 🤍🔥\n\n¡Qué alegría verte por aquí! Dios tiene planes grandes para ti, joven.\n\nAquí estamos para crecer, reír y caminar juntos en fe ✨`
    ]);
  }
  return elegirBienvenida([
    `¡Bienvenido/a ${mencion}! 🤍🎄\n\n¡Qué alegría que estés aquí! Dios te trajo a esta familia de jóvenes para compartir una noche especial.\n\nNavidad en Modo ON te espera ✨ Escribe *quiero pagar* y te anoto 🙏🔥`,
    `¡Bienvenido/a ${mencion}! 🤍✨\n\nDios te bendiga por llegar, esta familia te recibe con los brazos abiertos.\n\nVen a vivir Navidad en Modo ON con nosotros 🎄 Escribe *quiero pagar* 🙏`,
    `¡Bienvenido/a ${mencion}! 🎄🤍\n\n¡Qué bendición tenerte aquí! Eres parte de algo hermoso que Dios está preparando para esta generación.\n\nNo te quedes fuera, escribe *quiero pagar* y únete a Navidad en Modo ON ✨🔥`,
    `¡Bienvenido/a ${mencion}! ✨🎄\n\n¡Dios te trajo en el momento perfecto! Te esperamos con mucha alegría.\n\nNavidad en Modo ON es para ti también 🤍 Escribe *quiero pagar* 🙏`,
    `¡Bienvenido/a ${mencion}! 🤍🔥\n\n¡Qué bueno que llegaste! Esta familia de jóvenes ya te estaba esperando.\n\nPrepárate para Navidad en Modo ON 🎄 Escribe *quiero pagar* y te anoto ✨`
  ]);
}
function mensajeCuentaRegresiva() {
  const ahoraBolivia = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/La_Paz' }));
  ahoraBolivia.setHours(0, 0, 0, 0);
  const evento = new Date(FECHA_EVENTO);
  evento.setHours(0, 0, 0, 0);
  const diff = Math.ceil((evento - ahoraBolivia) / 86400000);
  if (diff > 1) return `🎄🤍 ¡FALTAN SOLO ${diff} DÍAS! 🤍🎁`;
  if (diff === 1) return `🎄🤍 ¡FALTA SOLO 1 DÍA! 🤍🎁`;
  if (diff === 0) return `🎄🤍 ¡HOY ES EL DÍA! 🤍🎁 ¡Nos vemos esta noche!`;
  return `🎄 Gracias por venir a Navidad en Modo ON 🤍`;
}
function textoBienvenida(nombre) {
  if(esDespuesDelEvento()) {
    return `Hola ${nombre} 👋🤍\n\n¡Bienvenido/a a esta familia de jóvenes cristianos! Nos alegra muchísimo tenerte aquí.\n\nDios te bendiga, aquí crecemos juntos en fe y amistad ✨🔥\n\nSi necesitas oración o hablar, escríbenos, estamos para ti 🙏`;
  }
  return `${mensajeCuentaRegresiva()}\n\n¡La cuenta regresiva comenzó! ⏳ Prepárate para una noche llena de risas, juegos, sorpresas y mucha diversión.\n\n🔥 NAVIDAD EN MODO ON ¡Pijamas puestas, diversión activada!\n\n📌 ¡IMPORTANTE! No olvides:\n* Inscribirte para confirmar tu participación.\n* Realizar tu aporte de Bs 10 para nuestra cena navideña.\n\n¡Queremos contar contigo! No te quedes fuera de esta noche especial.\n\n🤍 ¡Nos vemos este sábado 19!\n\nHola ${nombre} 👋 ¡Vamos a anotarte!\n\nPrecio: ${PRECIO_POR_PERSONA} Bs por persona.\n\n¿Para cuántas personas vas a pagar?\nEscribe un número del 1 al 10 👇\n\nSi te equivocas, escribe *cancelar* en cualquier momento.`;
}
function textoAQuienPago() {
  return `Le pagas a:\n\n👤 ${NOMBRE_CUENTA}\n📱 Yape: ${CUENTA_DESTINO}\n💰 10 Bs por persona\n\nTe mando el QR aquí abajo 👇\nDespués de pagar, manda aquí la foto de tu comprobante y yo lo verifico ✅`;
}
async function mandarBienvenida(sock, jid, nombre) {
  try { await sock.sendMessage(jid, { image: { url: FOTO_EVENTO }, caption: textoBienvenida(nombre) }); }
  catch(e) { await sock.sendMessage(jid, { text: textoBienvenida(nombre) }); }
}
async function mandarQRaQuienPago(sock, jid) {
  try { await sock.sendMessage(jid, { image: { url: QR_COBRO_FIJO }, caption: textoAQuienPago() }); }
  catch(e) { await sock.sendMessage(jid, { text: textoAQuienPago() }); }
}
function esIntencionPago(t) {
  return t.includes('quiero pagar') || t.includes('quiero inscribir') || t === 'inscribir' || t === 'inscribirme' || t.includes('a quien pago') || t.includes('a quién pago') || t.includes('a quien le pago') || t.includes('a quién le pago') || t.includes('como pago') || t.includes('cómo pago') || t.includes('donde pago') || t.includes('dónde pago') || t.includes('donde se paga') || t.includes('quien cobra') || t.includes('quién cobra') || t.includes('a quien se paga') || t === 'pagar' || t === 'pago';
}
function esPreguntaAQuienPago(t) {
  return t.includes('a quien pago') || t.includes('a quién pago') || t.includes('a quien le pago') || t.includes('a quién le pago') || t.includes('quien cobra') || t.includes('quién cobra') || t.includes('a quien se paga');
}
function esCancelar(t) {
  return t === 'cancelar' || t === 'cancelar pago' || t.startsWith('cancelar ') || t === 'quiero cancelar' || t === 'cancela' || t === 'ya no quiero' || t === 'me arrepenti' || t === 'me arrepentí';
}
function esCambiar(t) {
  return t === 'cambiar' || t === 'cambiar cantidad' || t.includes('cambiar cantidad') || t.includes('modificar') || t === 'cambiar numero' || t === 'cambiar número' || t.includes('me equivoque') || t.includes('me equivoqué');
}
function esComandoAdmin(t) {
  return t.startsWith('!agregar') || t.startsWith('!eliminar') || t.startsWith('!borrar') || t.startsWith('!cancelar') || t.startsWith('!pendiente') || t.startsWith('!pagado') || t.startsWith('!buscar') || t.startsWith('!confirmar') || t.startsWith('!genero') || t.startsWith('!lista') || t === '!ayuda' || t === '!comandos' || t === '!miid' || t === '!versiculodiario' || t === '!versiculo hoy';
}
function textoLista(filtroGenero) {
  let titulo = `📋 LISTA ${NOMBRE_EVENTO.toUpperCase()} - ACTUALIZADA`;
  if(filtroGenero === 'M') titulo = `👦 LISTA HOMBRES - ${NOMBRE_EVENTO.toUpperCase()}`;
  if(filtroGenero === 'F') titulo = `👧 LISTA MUJERES - ${NOMBRE_EVENTO.toUpperCase()}`;
  if(filtroGenero === 'DONACIONES') titulo = `💝 LISTA DONACIONES - ${NOMBRE_EVENTO.toUpperCase()}`;
  if(filtroGenero === 'DONACIONES') {
    let txtD = `${mensajeCuentaRegresiva()}\n\n${titulo}\n\n`;
    let totalD = 0;
    listaDonaciones.forEach((d, i) => {
      const emojiD = d.estado === 'PAGADO' ? '✅' : '⏳';
      txtD += `${emojiD} ${i + 1}. ${d.nombre} - ${d.monto} Bs - ${d.estado === 'PAGADO' ? 'Donado' : 'Esperando'} [${d.codigo}]\n`;
      if(d.estado === 'PAGADO') totalD += d.monto;
    });
    txtD += `\nTotal donaciones: ${totalD} Bs`;
    return txtD;
  }
  if(lista.length === 0) return `${mensajeCuentaRegresiva()}\n\n${titulo}\n\nTodavía nadie se anotó. Escribe *quiero pagar* para anotarte.`;
  let txt = `${mensajeCuentaRegresiva()}\n\n${titulo}\n\n`;
  let totalRecaudado = 0;
  let totalPendiente = 0;
  let contador = 0;
  lista.forEach((item) => {
    let emoji = '⏳';
    if(item.estado === 'PAGADO') emoji = '✅';
    if(item.estado === 'EFECTIVO_PENDIENTE') emoji = '💵';
    if(item.estado === 'PAGANDO') emoji = '⏳';
    let estadoTxt = item.estado === 'PAGADO' ? 'Pagado' : item.estado === 'PAGANDO' ? 'Pagando...' : 'En efectivo, esperando';
    if(item.estado === 'PAGADO') estadoTxt = item.metodo === 'EFECTIVO' ? 'Pagado en efectivo' : item.metodo === 'QR' ? 'Pagado por QR' : 'Pagado';
    item.nombres.forEach((n, idx) => {
      const g = (item.generos && item.generos[idx]) || generoDe(n) || '';
      if(filtroGenero && g !== filtroGenero) return;
      contador++;
      const iconoG = g === 'M' ? '👦' : g === 'F' ? '👧' : '';
      txt += `${emoji} ${contador}. ${n} ${iconoG} - ${estadoTxt} [${item.codigo}]\n`;
    });
    if(!filtroGenero) {
      if(item.estado === 'PAGADO') totalRecaudado += item.total;
      else totalPendiente += item.total;
    } else {
      const cantFiltrada = item.nombres.filter((n, idx) => ((item.generos && item.generos[idx]) || generoDe(n)) === filtroGenero).length;
      if(cantFiltrada > 0) {
        if(item.estado === 'PAGADO') totalRecaudado += cantFiltrada * PRECIO_POR_PERSONA;
        else totalPendiente += cantFiltrada * PRECIO_POR_PERSONA;
      }
    }
  });
  if(contador === 0) txt += `No hay nadie en esta lista todavía.\n`;
  txt += `\nTotal recaudado: ${totalRecaudado} Bs\nTotal pendiente: ${totalPendiente} Bs\nTotal personas: ${contador}`;
  if(!filtroGenero) {
    let totalH = 0; let totalF = 0;
    lista.forEach(item => { item.nombres.forEach((n, idx) => { const g = (item.generos && item.generos[idx]) || generoDe(n); if(g === 'M') totalH++; if(g === 'F') totalF++; }); });
    txt += `\n👦 Hombres: ${totalH} | 👧 Mujeres: ${totalF}`;
    let totalDon = listaDonaciones.filter(d => d.estado === 'PAGADO').reduce((a, b) => a + b.monto, 0);
    txt += `\n\n💝 DONACIONES: ${totalDon} Bs`;
    listaDonaciones.forEach(d => {
      txt += `\n${d.estado === 'PAGADO' ? '✅' : '⏳'} ${d.nombre} - ${d.monto} Bs [${d.codigo}]`;
    });
    txt += `\nTotal donaciones: ${totalDon} Bs`;
  }
  return txt;
}
async function mandarListaAlGrupo(sock) {
  try { if(!ID_GRUPO_IGLESIA) return; await sock.sendMessage(ID_GRUPO_IGLESIA, { text: textoLista() }); }
  catch(e) { console.log('Error lista grupo:', e.message); }
}
async function mandarAvisoPagando(sock, nombres, total, metodoTxt, codigo) {
  try {
    if(!ID_GRUPO_IGLESIA) return;
    const textoCorto = `⏳ ${nombres.join(', ')} se está uniendo... 💭\nEstá por confirmar su pago, oremos por él/ella 🙏✝️`;
    const enviado = await sock.sendMessage(ID_GRUPO_IGLESIA, { text: textoCorto });
    if(codigo) mensajesPagando[codigo] = { key: enviado.key, nombres: nombres };
  } catch(e) {}
}
async function editarAvisoPagado(sock, codigo, nombres) {
  try {
    if(!ID_GRUPO_IGLESIA) return;
    const guardado = mensajesPagando[codigo];
    const textoFinal = `✅ ${nombres.join(', ')} ya se unió 🎉\nPago realizado, bienvenido/a a la familia 🤍🔥 ¡Nos vemos en Navidad en Modo ON!`;
    if(guardado && guardado.key) {
      try {
        await sock.sendMessage(ID_GRUPO_IGLESIA, { text: textoFinal, edit: guardado.key });
        delete mensajesPagando[codigo];
        return;
      } catch(e) {}
    }
    await sock.sendMessage(ID_GRUPO_IGLESIA, { text: textoFinal });
    if(codigo) delete mensajesPagando[codigo];
  } catch(e) {}
}
async function editarAvisoCancelado(sock, codigo, nombres) {
  try {
    if(!ID_GRUPO_IGLESIA) return;
    const guardado = mensajesPagando[codigo];
    const textoFinal = `❌ ${nombres.join(', ')} canceló su pago, no hay problema 🤍\nSi cambia de idea, aquí estamos 🙏`;
    if(guardado && guardado.key) {
      try { await sock.sendMessage(ID_GRUPO_IGLESIA, { text: textoFinal, edit: guardado.key }); delete mensajesPagando[codigo]; return; } catch(e) {}
    }
    await sock.sendMessage(ID_GRUPO_IGLESIA, { text: textoFinal });
  } catch(e) {}
}
// ===== AGREGAR MANUAL CON METODO DE PAGO =====
function interpretarMetodoPago(txt) {
  const t = (txt || '').toLowerCase().trim();
  if(['1','qr','yape','yap','qr personal','personal','qr personal','por qr'].includes(t) || t.includes('qr') || t.includes('yape')) return 'QR';
  if(['2','efectivo','efect','cash','efe','en efectivo'].includes(t) || t.includes('efect') || t.includes('cash')) return 'EFECTIVO';
  if(['3','pendiente','pend','esperando','por pagar','debe','fiado'].includes(t) || t.includes('pend') || t.includes('debe')) return 'PENDIENTE';
  return null;
}
async function procesarAgregarConMetodo(sock, jidRespuesta, nombres, generos, metodoPago, quienEs) {
  let estado = 'PAGADO';
  let metodo = 'YAPE';
  let estadoTxt = 'Pagado por QR 📱';
  if(metodoPago === 'EFECTIVO') { metodo = 'EFECTIVO'; estadoTxt = 'Pagado en efectivo 💵'; }
  if(metodoPago === 'QR') { metodo = 'QR'; estadoTxt = 'Pagado por QR 📱'; }
  if(metodoPago === 'PENDIENTE') { metodo = 'EFECTIVO'; estado = 'EFECTIVO_PENDIENTE'; estadoTxt = 'Pendiente, en efectivo esperando ⏳'; }
  const codigo = codigoCounter++;
  const item = { nombres: nombres, generos: generos, pagadorJid: quienEs || '', pagadorNombre: 'Admin', cantidad: nombres.length, total: nombres.length * PRECIO_POR_PERSONA, metodo: metodo, estado: estado, codigo: codigo };
  lista.push(item);
  await sock.sendMessage(jidRespuesta, { text: `✅ Agregado ${estadoTxt}\n\n${nombres.join(', ')}\nTotal: ${item.total} Bs\nCódigo: ${codigo}\nMétodo: ${metodoPago}\n\nNo avisé al grupo, solo tú lo sabes.` });
  if(estado === 'PAGADO') {
    // Para que se vea bonito en grupo sin spamear lista, manda el mensaje corto de ya se unió
    try { if(ID_GRUPO_IGLESIA) await sock.sendMessage(ID_GRUPO_IGLESIA, { text: `✅ ${nombres.join(', ')} ya se unió 🎉\nPago realizado, bienvenido/a a la familia 🤍🔥` }); } catch(e) {}
  }
  return true;
}
async function resolverTelefonoDesdeLid(sock, lidJid, groupId) {
  try {
    if(!lidJid || !lidJid.includes('@lid')) return null;
    if(!cacheGrupoMetadata) {
      cacheGrupoMetadata = await sock.groupMetadata(groupId);
      setTimeout(() => { cacheGrupoMetadata = null; }, 60000);
    }
    for(const p of cacheGrupoMetadata.participants) {
      const pid = p.id || '';
      const pPhone = p.phoneNumber || p.jid || '';
      if(pid === lidJid) {
        if(pPhone && pPhone.includes('@s.whatsapp.net')) return pPhone;
        if(pPhone) return pPhone + '@s.whatsapp.net';
      }
    }
    if(sock.getJidFromLid) {
      try { const tel = await sock.getJidFromLid(lidJid); if(tel) return tel; } catch(e) {}
    }
  } catch(e) {}
  return null;
}
async function esAdminReal(sock, quienEs, quienEsAlt, groupId) {
  if(esAdminSimple(quienEs) || esAdminSimple(quienEsAlt)) return true;
  if(mapaLidAdmin[quienEs] && esAdminSimple(mapaLidAdmin[quienEs])) return true;
  if(groupId && quienEs && quienEs.includes('@lid')) {
    const tel = await resolverTelefonoDesdeLid(sock, quienEs, groupId);
    if(tel) { mapaLidAdmin[quienEs] = tel; if(esAdminSimple(tel)) return true; }
  }
  if(quienEsAlt && quienEsAlt.includes('@lid') && groupId) {
    const tel2 = await resolverTelefonoDesdeLid(sock, quienEsAlt, groupId);
    if(tel2 && esAdminSimple(tel2)) return true;
  }
  return false;
}
function buscarEstado(jid) {
  if(estados[jid]) return estados[jid];
  const norm = normalizarJid(jid);
  for(const k of Object.keys(estados)) { if(normalizarJid(k) === norm) return estados[k]; }
  return null;
}
function guardarEstado(jid, estado) {
  estados[jid] = estado;
  const norm = normalizarJid(jid);
  estados[norm + '@s.whatsapp.net'] = estado;
  estados[norm + '@lid'] = estado;
}
function textoMenuPendiente(estado) {
  const nombres = estado.item ? estado.item.nombres.join(', ') : (estado.nombres || []).join(', ');
  const total = estado.total || (estado.cantidad * PRECIO_POR_PERSONA);
  return `⏳ Tienes un pago pendiente:\n\nNombres: ${nombres}\nTotal: ${total} Bs\nCódigo: ${estado.codigo}\n\n¿Qué quieres hacer?\n\nEscribe:\n*1* - Cambiar cuántas personas inscribir\n*2* - Cancelar solo 1 persona (quitar 10 Bs)\n*3* - Cancelar TODO y empezar de cero\n*4* - Seguir con este pago, mándame el QR de nuevo\n\nO escribe *cancelar todo* o *cancelar 1* directo.`;
}
async function leerComprobante(buffer, totalEsperado) {
  try {
    const base64 = buffer.toString('base64');
    const form = new URLSearchParams();
    form.append('apikey', 'helloworld');
    form.append('base64Image', 'data:image/jpeg;base64,' + base64);
    form.append('language', 'spa');
    form.append('OCREngine', '2');
    const res = await fetch('https://api.ocr.space/parse/image', { method: 'POST', body: form });
    const data = await res.json();
    const texto = (data?.ParsedResults?.[0]?.ParsedText || '').toLowerCase();
    const tieneMonto = texto.includes(String(totalEsperado)) || texto.includes(totalEsperado + '.00') || texto.includes(totalEsperado + ',00');
    const tieneCuenta = texto.includes('63604338');
    const tieneNombre = texto.includes('luis oliver') || texto.includes('torrico') || texto.includes('saabedra');
    const matchTrans = texto.match(/(?:transacci[oó]n|nro\.?|orden|documento)[^\d]*(\d{6,})/i);
    const nroTrans = matchTrans ? matchTrans[1] : '';
    const yaUsado = nroTrans && transaccionesUsadas.has(nroTrans);
    return { texto, tieneMonto, tieneCuenta, tieneNombre, nroTrans, yaUsado, ok: tieneMonto && tieneCuenta && tieneNombre && !yaUsado };
  } catch(e) { return { texto: '', tieneMonto: false, tieneCuenta: false, tieneNombre: false, nroTrans: '', yaUsado: false, ok: false }; }
}
async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth-iglesia-626');
  const eraRegistradoAlInicio = !!state.creds.registered;
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ logger: pino({level:'silent'}), auth: state, printQRInTerminal: false, syncFullHistory: false, version, browser: Browsers.macOS('Chrome') });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', async (u) => {
    if(u.connection === 'open') {
      sockGlobal = sock;
      console.log('BOT IGLESIA CONECTADO!'); intentosCodigo = 0; yaPidolCodigo = false;
      try {
        const infoGrupo = await sock.groupGetInviteInfo(CODIGO_GRUPO);
        ID_GRUPO_IGLESIA = infoGrupo.id;
        console.log('GRUPO ENCONTRADO:', ID_GRUPO_IGLESIA);
        setTimeout(revisarVersiculoDiario, 5000);
      } catch(e) { console.log('No pude sacar ID del grupo, usa !id:', e.message); }
    }
    if(u.connection === 'close') {
      if(!eraRegistradoAlInicio) { if(intentosCodigo < 2) { setTimeout(start, 30000); } }
      else { setTimeout(start, 8000); }
    }
  });
  sock.ev.on('group-participants.update', async (update) => {
    try {
      if(update.action !== 'add') return;
      if(update.id !== ID_GRUPO_IGLESIA) return;
      for(const nuevo of update.participants) {
        if(nuevo === sock.user.id) continue;
        const mensaje = bienvenidaNuevoMiembro(`@${nuevo.split('@')[0]}`);
        await sock.sendMessage(update.id, { text: mensaje, mentions: [nuevo] });
      }
    } catch(e) { console.log('Error bienvenida grupo:', e.message); }
  });
  if(!eraRegistradoAlInicio && !yaPidolCodigo && intentosCodigo < 2) {
    yaPidolCodigo = true;
    const numeroBot = process.env.BOT_NUMBER;
    setTimeout(async () => {
      try { intentosCodigo++; const code = await sock.requestPairingCode(numeroBot); console.log('TU CODIGO ES: ' + code); } catch(e) { console.log('ERROR PIDIENDO CODIGO: ' + e.message); }
    }, 5000);
  }
  async function procesarPago(sock, jid, estado, metodo) {
    const total = estado.cantidad * PRECIO_POR_PERSONA;
    const codigo = codigoCounter++;
    const item = { nombres: estado.nombres, generos: estado.generos || estado.nombres.map(n => generoDe(n)), pagadorJid: jid, pagadorNombre: estado.nombrePagador, cantidad: estado.cantidad, total: total, metodo: metodo, estado: metodo === 'QR' ? 'PAGANDO' : 'EFECTIVO_PENDIENTE', codigo: codigo };
    lista.push(item);
    if(metodo === 'QR') {
      try { await sock.sendMessage(jid, { image: { url: QR_COBRO_FIJO }, caption: `Aquí está el QR de Yape para pagar ${total} Bs (${estado.cantidad} personas x ${PRECIO_POR_PERSONA} Bs)\n\nA nombre de: ${NOMBRE_CUENTA}\nCuenta: ${CUENTA_DESTINO}\nNombres: ${estado.nombres.join(', ')}\nCódigo: ${codigo}\n\n1. Escanea este QR y paga ${total} Bs\n2. Saca captura de tu comprobante\n3. Manda aquí la foto del comprobante 📸\n\nYo lo leo y te confirmo solo ✅\n\nSi te equivocaste, escribe *cancelar* y te doy opciones.` }); }
      catch(e) { await sock.sendMessage(jid, { text: `Paga ${total} Bs al Yape de ${NOMBRE_CUENTA} ${CUENTA_DESTINO}. Código: ${codigo}. Manda aquí la foto de tu comprobante 📸` }); }
      const nuevoEstado = { paso: 'ESPERANDO_COMPROBANTE', codigo: codigo, total: total, item: item, nombrePagador: estado.nombrePagador };
      guardarEstado(jid, nuevoEstado);
      await sock.sendMessage(NUMERO_TESORERO, { text: `🔔 ${estado.nombrePagador} va a pagar ${total} Bs por Yape a ${NOMBRE_CUENTA}, código ${codigo}. Esperando su comprobante.` });
      await mandarAvisoPagando(sock, estado.nombres, total, 'por Yape', codigo);
    } else {
      delete estados[jid];
      await sock.sendMessage(jid, { text: `Listo, quedaste anotado como pago en efectivo 💵\nTotal: ${total} Bs\n\nCuando le des el efectivo a ${NOMBRE_CUENTA}, él lo confirma y te pongo como Pagado ✅\n\nSi te equivocaste, escribe *cancelar*.` });
      await sock.sendMessage(NUMERO_TESORERO, { text: `💵 ${estado.nombrePagador} dice que pagó ${total} Bs en efectivo.\nNombres: ${estado.nombres.join(', ')}\nCódigo: ${codigo}\n\n¿Lo confirmas?\nResponde *!confirmar ${codigo}* para confirmar.` });
      await mandarAvisoPagando(sock, estado.nombres, total, 'en efectivo', codigo);
    }
  }
  async function procesarDonacion(sock, jid, estado, metodo) {
    const codigo = codigoDonacionCounter++;
    const don = { nombre: estado.nombreDonador, genero: estado.generoDonador || '', monto: estado.montoDonacion, metodo: metodo, estado: metodo === 'QR' ? 'PAGANDO' : 'EFECTIVO_PENDIENTE', codigo: codigo, pagadorJid: jid };
    listaDonaciones.push(don);
    if(metodo === 'QR') {
      try { await sock.sendMessage(jid, { image: { url: QR_COBRO_FIJO }, caption: `💝 Gracias por tu donación de ${estado.montoDonacion} Bs, joven de fe 🙏\n\nA nombre de: ${NOMBRE_CUENTA}\nCuenta: ${CUENTA_DESTINO}\nDonador: ${estado.nombreDonador}\nCódigo donación: ${codigo}\n\n1. Escanea este QR y dona ${estado.montoDonacion} Bs\n2. Manda aquí la foto de tu comprobante 📸\n\nSi te equivocaste, escribe *cancelar*.` }); }
      catch(e) { await sock.sendMessage(jid, { text: `Dona ${estado.montoDonacion} Bs al Yape de ${NOMBRE_CUENTA} ${CUENTA_DESTINO}. Código: ${codigo}. Manda foto.` }); }
      guardarEstado(jid, { paso: 'DONAR_ESPERANDO_COMPROBANTE', codigo: codigo, total: estado.montoDonacion, donacion: don, nombrePagador: estado.nombreDonador });
      await sock.sendMessage(NUMERO_TESORERO, { text: `💝 ${estado.nombreDonador} va a donar ${estado.montoDonacion} Bs, código donación ${codigo}. Esperando comprobante.` });
    } else {
      delete estados[jid];
      await sock.sendMessage(jid, { text: `💝 Gracias ${estado.nombreDonador} por tu donación de ${estado.montoDonacion} Bs en efectivo.\n\nCuando le des el efectivo a ${NOMBRE_CUENTA}, él lo confirma ✅\n\nDios te bendiga por tu generosidad 🙏🔥` });
      await sock.sendMessage(NUMERO_TESORERO, { text: `💝 ${estado.nombreDonador} dice que donó ${estado.montoDonacion} Bs en efectivo, código ${codigo}. Confirma con *!confirmar ${codigo}*` });
    }
  }
  async function manejarCancelarOCambiar(sock, jid, estado, t, texto, nombre) {
    if(!estado) {
      await sock.sendMessage(jid, { text: `No tienes ningún pago pendiente por cancelar.\n\nEscribe *quiero pagar* para empezar uno nuevo.` });
      return true;
    }
    if(estado.paso === 'MENU_CANCELAR') {
      if(t === '1' || t.includes('cambiar')) {
        if(estado.item) lista = lista.filter(x => x !== estado.item);
        guardarEstado(jid, { paso: 'CANTIDAD', nombrePagador: nombre });
        await sock.sendMessage(jid, { text: `Listo, vamos a cambiarlo 👍\n\n¿Para cuántas personas vas a pagar ahora?\nEscribe un número del 1 al 10 👇` });
        return true;
      }
      if(t === '2' || t === 'cancelar 1' || t.includes('solo 1') || t.includes('solo uno') || t.includes('solo mi') || t.includes('solo yo')) {
        if(!estado.item || estado.item.nombres.length <= 1) {
          await sock.sendMessage(jid, { text: `Solo tienes 1 persona, no puedo quitar 1 y dejar 0.\n\n¿Quieres cancelar TODO?\nEscribe *cancelar todo*` });
          return true;
        }
        const quitado = estado.item.nombres.pop();
        if(estado.item.generos) estado.item.generos.pop();
        estado.item.cantidad = estado.item.nombres.length;
        estado.item.total = estado.item.cantidad * PRECIO_POR_PERSONA;
        estado.total = estado.item.total;
        estado.paso = 'ESPERANDO_COMPROBANTE';
        guardarEstado(jid, estado);
        try { await sock.sendMessage(jid, { image: { url: QR_COBRO_FIJO }, caption: `Listo, quité a ${quitado} ❌\n\nAhora te quedan: ${estado.item.nombres.join(', ')}\nNuevo total: ${estado.total} Bs (${estado.item.cantidad} personas)\nCódigo: ${estado.codigo}\n\nPaga ${estado.total} Bs con este QR y mándame la foto 📸\n\nSi te equivocaste otra vez, escribe *cancelar*.` }); }
        catch(e) { await sock.sendMessage(jid, { text: `Listo, quité a ${quitado}. Nuevo total: ${estado.total} Bs. Paga y manda foto.` }); }
        return true;
      }
      if(t === '3' || t === 'cancelar todo' || t === 'cancelar toda' || t === 'todo') {
        if(estado.item) { await editarAvisoCancelado(sock, estado.codigo, estado.item.nombres); lista = lista.filter(x => x !== estado.item); }
        if(estado.donacion) listaDonaciones = listaDonaciones.filter(x => x !== estado.donacion);
        delete estados[jid];
        await sock.sendMessage(jid, { text: `✅ Listo, cancelé TODO.\n\nNo quedaste anotado, no debes nada.\n\nSi quieres empezar de nuevo, escribe *quiero pagar* o *quiero donar* 🙏` });
        return true;
      }
      if(t === '4' || t === 'seguir' || t === 'continuar') {
        estado.paso = 'ESPERANDO_COMPROBANTE';
        guardarEstado(jid, estado);
        try { await sock.sendMessage(jid, { image: { url: QR_COBRO_FIJO }, caption: `Aquí va de nuevo el QR 👇\n\nPaga ${estado.total} Bs (${estado.item.nombres.join(', ')})\nCódigo: ${estado.codigo}\n\nManda la foto del comprobante 📸` }); }
        catch(e) { await sock.sendMessage(jid, { text: `Seguimos con tu pago de ${estado.total} Bs. Manda la foto.` }); }
        return true;
      }
      await sock.sendMessage(jid, { text: textoMenuPendiente(estado) });
      return true;
    }
    if(estado.paso === 'CANTIDAD' || estado.paso === 'NOMBRES' || estado.paso === 'METODO' || estado.paso === 'GENERO' || estado.paso.startsWith('DONAR_')) {
      if(esCancelar(t) || t === 'cancelar todo') {
        if(estado.donacion) listaDonaciones = listaDonaciones.filter(x => x !== estado.donacion);
        delete estados[jid];
        await sock.sendMessage(jid, { text: `✅ Cancelado. No quedaste anotado.\n\nSi quieres empezar de nuevo, escribe *quiero pagar* o *quiero donar* 🙏` });
        return true;
      }
      return false;
    }
    if(estado.paso === 'ESPERANDO_COMPROBANTE' || estado.paso === 'DONAR_ESPERANDO_COMPROBANTE') {
      if(t === 'cancelar todo' || t === 'cancelar toda' || t === '3') {
        if(estado.item) { await editarAvisoCancelado(sock, estado.codigo, estado.item.nombres); lista = lista.filter(x => x !== estado.item); }
        if(estado.donacion) listaDonaciones = listaDonaciones.filter(x => x !== estado.donacion);
        delete estados[jid];
        await sock.sendMessage(jid, { text: `✅ Listo, cancelé TODO.\n\nNo quedaste anotado, no debes nada.\n\nSi quieres empezar de nuevo, escribe *quiero pagar* o *quiero donar* 🙏` });
        return true;
      }
      if(t === 'cancelar 1' || t.includes('solo 1') || t.includes('solo mi') || t.includes('solo yo')) {
        estado.paso = 'MENU_CANCELAR';
        guardarEstado(jid, estado);
        return await manejarCancelarOCambiar(sock, jid, estado, '2', '2', nombre);
      }
      if(esCambiar(t) || t === '1') {
        if(estado.item) lista = lista.filter(x => x !== estado.item);
        guardarEstado(jid, { paso: 'CANTIDAD', nombrePagador: nombre });
        await sock.sendMessage(jid, { text: `Listo, vamos a cambiarlo 👍\n\n¿Para cuántas personas vas a pagar ahora?\nEscribe un número del 1 al 10 👇` });
        return true;
      }
      if(esCancelar(t) || t === 'cancelar') {
        estado.paso = 'MENU_CANCELAR';
        guardarEstado(jid, estado);
        await sock.sendMessage(jid, { text: textoMenuPendiente(estado) });
        return true;
      }
      if(esIntencionPago(t)) {
        estado.paso = 'MENU_CANCELAR';
        guardarEstado(jid, estado);
        await sock.sendMessage(jid, { text: `Ya tienes un pago pendiente, no te hago otro para no duplicar.\n\n` + textoMenuPendiente(estado) });
        return true;
      }
    }
    return false;
  }
  async function manejarComandoAdmin(sock, jidRespuesta, quienEs, quienEsAlt, texto, esGrupo, groupId) {
    const t = texto.toLowerCase().trim();
    if(t === '!miid') {
      await sock.sendMessage(jidRespuesta, { text: `Tu ID es:\n${quienEs}\nAlt:\n${quienEsAlt || 'sin alt'}\n\nPásale este ID a Luis para que lo agregue como admin.` });
      return true;
    }
    if(t === '!versiculodiario' || t === '!versiculo hoy') {
      marcarVersiculoHoy();
      const v = elegirVersiculoDiario();
      await sock.sendMessage(jidRespuesta, { text: `☀️ Buenos días familia, jóvenes en Cristo 🤍✝️\n\n📖 Versículo del día - Reina Valera 1960\n\n` + formatearVersiculo(v.ref, v.data) + `\n\nQue Dios les bendiga hoy, ¡a brillar por Jesús! 🔥🙏` });
      return true;
    }
    const soyAdmin = await esAdminReal(sock, quienEs, quienEsAlt, groupId);
    if(!soyAdmin) {
      await sock.sendMessage(jidRespuesta, { text: `⛔ Solo los administradores pueden usar este comando.\nEscribe !miid y pásale tu ID a Luis.` });
      return true;
    }
    if(t === '!lista') { await sock.sendMessage(jidRespuesta, { text: textoLista() }); return true; }
    if(t === '!lista hombres' || t === '!lista hombre' || t === '!lista chicos') { await sock.sendMessage(jidRespuesta, { text: textoLista('M') }); return true; }
    if(t === '!lista mujeres' || t === '!lista mujer' || t === '!lista chicas') { await sock.sendMessage(jidRespuesta, { text: textoLista('F') }); return true; }
    if(t === '!lista donaciones' || t === '!lista donacion' || t === '!donaciones') { await sock.sendMessage(jidRespuesta, { text: textoLista('DONACIONES') }); return true; }
    if(t === '!ayuda' || t === '!comandos') {
      await sock.sendMessage(jidRespuesta, { text: `🛠️ COMANDOS ADMIN - Jóvenes Cristianos ✝️:\n\n!lista - ver todos (solo tú)\n!lista hombres / !lista mujeres\n!lista donaciones\n!versiculodiario - mandar versículo de hoy\n!genero Ruth F - corregir género\n!agregar Estefany - QR - agregar directo por QR\n!agregar Estefany, Oliver - QR\n!agregar Estefany - EFECTIVO\n!agregar Estefany - PENDIENTE\n!agregar Estefany - te pregunta cómo pagó si no le pones\n!agregar donador Maria 50 - agregar donación\n!eliminar Ruth - borrar (sin avisar)\n!pendiente Ruth - a pendiente (sin avisar al grupo)\n!pagado Ruth - a pagado (sin avisar al grupo)\n!buscar Juan - buscar\n!confirmar 1025 - confirmar\n!miid - ver tu ID` });
      return true;
    }
    if(t.startsWith('!genero')) {
      const resto = texto.replace(/!genero/i, '').trim();
      const partes = resto.split(' ');
      const gen = partes[partes.length - 1].toUpperCase();
      const nombreBusqueda = partes.slice(0, -1).join(' ').trim();
      if(!nombreBusqueda || (gen !== 'M' && gen !== 'F' && gen !== 'H')) {
        await sock.sendMessage(jidRespuesta, { text: `Escribe así:\n!genero Ruth F\n!genero Oliver M` });
        return true;
      }
      const genFinal = gen === 'H' ? 'M' : gen;
      const item = buscarItem(nombreBusqueda);
      if(!item) { await sock.sendMessage(jidRespuesta, { text: `No encontré a "${nombreBusqueda}".` }); return true; }
      const idx = item.nombres.findIndex(n => n.toLowerCase().includes(nombreBusqueda.toLowerCase()));
      if(idx >= 0) {
        if(!item.generos) item.generos = item.nombres.map(n => generoDe(n));
        item.generos[idx] = genFinal;
        GENERO_INICIAL[normalizarNombre(item.nombres[idx])] = genFinal;
        await sock.sendMessage(jidRespuesta, { text: `✅ ${item.nombres[idx]} ahora es ${genFinal === 'M' ? 'Hombre 👦' : 'Mujer 👧'}` });
        return true;
      }
      await sock.sendMessage(jidRespuesta, { text: `No encontré a "${nombreBusqueda}".` });
      return true;
    }
    if(t.startsWith('!agregar donador') || t.startsWith('!agregar donacion') || t.startsWith('!agregar donación')) {
      const resto = texto.replace(/!agregar donador|!agregar donacion|!agregar donación/i, '').trim();
      const partes = resto.split(' ');
      const monto = parseInt(partes[partes.length - 1]);
      const nombreD = partes.slice(0, -1).join(' ').trim();
      if(!nombreD || isNaN(monto)) {
        await sock.sendMessage(jidRespuesta, { text: `Escribe así:\n!agregar donador Maria 50\n!agregar donacion Juan 20` });
        return true;
      }
      const codigo = codigoDonacionCounter++;
      listaDonaciones.push({ nombre: nombreD, genero: generoDe(nombreD) || '', monto: monto, metodo: 'EFECTIVO', estado: 'PAGADO', codigo: codigo });
      await sock.sendMessage(jidRespuesta, { text: `💝 Donación agregada ✅\n\n${nombreD} - ${monto} Bs\nCódigo donación: ${codigo}\n\nNo avisé al grupo, solo tú lo sabes.` });
      return true;
    }
    if(t.startsWith('!agregar')) {
      // ===== NUEVO: !agregar Estefany - QR / !agregar Estefany, Oliver - QR =====
      let restoCompleto = texto.replace(/!agregar/i, '').trim().replace(/ forzar$/i, '');
      let metodoDirecto = null;
      let nombresTexto = restoCompleto;
      // Si viene con " - QR" / " - EFECTIVO" / " - PENDIENTE" al final, lo separa
      const matchMetodo = restoCompleto.match(/(.+)\s+-\s*(QR|YAPE|YAP|EFECTIVO|EFECT|CASH|PENDIENTE|PEND)\s*$/i);
      if(matchMetodo) {
        nombresTexto = matchMetodo[1].trim();
        metodoDirecto = interpretarMetodoPago(matchMetodo[2]);
      }
      const partes = nombresTexto.split(',').map(s => s.trim()).filter(Boolean);
      const nombres = [];
      const generos = [];
      partes.forEach(p => {
        const m = p.match(/^(.+?)\s+([MFH])$/i);
        if(m) { nombres.push(m[1].trim()); generos.push(m[2].toUpperCase() === 'H' ? 'M' : m[2].toUpperCase()); }
        else { nombres.push(p); generos.push(generoDe(p) || ''); }
      });
      if(nombres.length === 0) { await sock.sendMessage(jidRespuesta, { text: `Escribe así:\n!agregar Estefany - QR\n!agregar Estefany, Oliver - QR\n!agregar Maria - EFECTIVO\n!agregar Juan - PENDIENTE\nO solo: !agregar Maria y yo te pregunto cómo pagó` }); return true; }
      const dups = buscarDuplicados(nombres);
      if(dups.length > 0 && !t.includes('forzar')) {
        let msg = `⚠️ Ojo, estos nombres ya están en la lista:\n\n`;
        dups.forEach(d => { msg += `- ${d.nuevo} ya existe como "${d.existente}" [${d.codigo}]\n`; });
        msg += `\nModifícalo o agrégale el apellido.\nEj: ${dups[0].nuevo} Perez\n\nSi de verdad es otra persona, escribe:\n!agregar ${nombres.join(', ')} forzar`;
        await sock.sendMessage(jidRespuesta, { text: msg });
        return true;
      }
      // Si ya dijo el método directo, lo agrega de una
      if(metodoDirecto) {
        await procesarAgregarConMetodo(sock, jidRespuesta, nombres, generos, metodoDirecto, quienEs);
        return true;
      }
      // Si NO dijo método, le pregunta a ti (admin) cómo pagó
      guardarEstado(jidRespuesta, { paso: 'ADMIN_AGREGAR_METODO', nombres: nombres, generos: generos, quienEs: quienEs });
      // También guarda por admin para que responda en privado o grupo
      if(quienEs) guardarEstado(quienEs, { paso: 'ADMIN_AGREGAR_METODO', nombres: nombres, generos: generos, quienEs: quienEs, jidRespuesta: jidRespuesta });
      await sock.sendMessage(jidRespuesta, { text: `¿Cómo pagó ${nombres.join(', ')}? 🤔\n\nEscribe:\n*1* - QR / Yape 📱 (te pagó a tu QR personal)\n*2* - Efectivo 💵\n*3* - Pendiente ⏳ (todavía no pagó)\n\nO escribe *cancelar* para cancelar.` });
      return true;
    }
    if(t.startsWith('!eliminar') || t.startsWith('!borrar') || t.startsWith('!cancelar')) {
      const busquedaFull = texto.replace(/!eliminar|!borrar|!cancelar/i, '').trim();
      const partes = busquedaFull.split(',').map(s => s.trim()).filter(Boolean);
      let eliminados = [];
      for(const parte of partes) {
        const item = buscarItem(parte);
        if(!item) continue;
        if(item.nombres.length > 1 && isNaN(parte)) {
          const idx = item.nombres.findIndex(n => n.toLowerCase().includes(parte.toLowerCase()));
          if(idx >= 0) {
            const nombreABorrar = item.nombres[idx];
            item.nombres.splice(idx, 1);
            if(item.generos) item.generos.splice(idx, 1);
            item.cantidad = item.nombres.length;
            item.total = item.cantidad * PRECIO_POR_PERSONA;
            eliminados.push(nombreABorrar);
            if(item.nombres.length === 0) lista = lista.filter(x => x !== item);
            continue;
          }
        }
        lista = lista.filter(x => x !== item);
        delete estados[item.pagadorJid];
        eliminados.push(item.nombres.join(', '));
      }
      if(eliminados.length === 0) { await sock.sendMessage(jidRespuesta, { text: `No encontré a "${busquedaFull}". Escribe !lista para ver nombres y códigos.` }); return true; }
      await sock.sendMessage(jidRespuesta, { text: `🗑️ Eliminado: ${eliminados.join(', ')}\nNo avisé al grupo.` });
      return true;
    }
    if(t.startsWith('!pendiente')) {
      const busqueda = texto.replace(/!pendiente/i, '').trim();
      const item = buscarItem(busqueda);
      if(!item) { await sock.sendMessage(jidRespuesta, { text: `No encontré a "${busqueda}". Escribe !lista para ver códigos.` }); return true; }
      const estadoAntes = item.estado;
      item.estado = 'EFECTIVO_PENDIENTE';
      await sock.sendMessage(jidRespuesta, { text: `⏳ ${item.nombres.join(', ')} [${item.codigo}] cambió de ${estadoAntes} a Pendiente 💵\nAhora aparece como En efectivo, esperando.\n\nNo avisé al grupo, solo tú lo sabes.` });
      return true;
    }
    if(t.startsWith('!pagado')) {
      const busqueda = texto.replace(/!pagado/i, '').trim();
      const item = buscarItem(busqueda);
      if(!item) { await sock.sendMessage(jidRespuesta, { text: `No encontré a "${busqueda}".` }); return true; }
      const estadoAntes = item.estado;
      item.estado = 'PAGADO';
      await sock.sendMessage(jidRespuesta, { text: `✅ ${item.nombres.join(', ')} [${item.codigo}] cambió de ${estadoAntes} a Pagado\n\nNo avisé al grupo, solo tú lo sabes.` });
      await editarAvisoPagado(sock, item.codigo, item.nombres);
      return true;
    }
    if(t.startsWith('!buscar')) {
      const busqueda = texto.replace(/!buscar/i, '').trim();
      const item = buscarItem(busqueda);
      if(!item) { await sock.sendMessage(jidRespuesta, { text: `No encontré a "${busqueda}".` }); return true; }
      await sock.sendMessage(jidRespuesta, { text: `Encontrado:\n${item.nombres.join(', ')}\nGénero: ${(item.generos || []).join(', ')}\nCódigo: ${item.codigo}\nEstado: ${item.estado}\nTotal: ${item.total} Bs\nMétodo: ${item.metodo}` });
      return true;
    }
    if(t.startsWith('!confirmar')) {
      const codigo = texto.split(' ')[1];
      let item = lista.find(x => x.codigo == codigo);
      if(item) {
        item.estado = 'PAGADO';
        delete estados[item.pagadorJid];
        if(item.pagadorJid) await sock.sendMessage(item.pagadorJid, { text: `✅ Pago confirmado por ${NOMBRE_CUENTA}! ${item.nombres.join(', ')} ya están inscritos en ${NOMBRE_EVENTO}. ¡Bienvenido/a a la familia! 🤍🔥` });
        await sock.sendMessage(jidRespuesta, { text: `✅ Confirmado ${codigo}. Lista actualizada.\nNo avisé al grupo con la lista, solo edité el mensaje de "se está uniendo" a "ya se unió".` });
        await editarAvisoPagado(sock, item.codigo, item.nombres);
        return true;
      }
      let don = listaDonaciones.find(x => x.codigo == codigo);
      if(don) {
        don.estado = 'PAGADO';
        delete estados[don.pagadorJid];
        if(don.pagadorJid) await sock.sendMessage(don.pagadorJid, { text: `💝 Donación confirmada por ${NOMBRE_CUENTA}! Gracias ${don.nombre} por donar ${don.monto} Bs. Dios te bendiga 🙏🔥` });
        await sock.sendMessage(jidRespuesta, { text: `✅ Donación ${codigo} confirmada. No avisé al grupo.` });
        return true;
      }
      await sock.sendMessage(jidRespuesta, { text: `No encontré código ${codigo}` });
      return true;
    }
    return false;
  }
  async function manejarBiblia(sock, jidRespuesta, t, texto) {
    const detectado = detectarVersiculo(t);
    if(detectado) {
      if(detectado.esCatolico) {
        await sock.sendMessage(jidRespuesta, { text: `⛔ El libro "${detectado.libro}" no está en nuestra Biblia.\n\nNosotros usamos *Reina Valera 1960*, Iglesia Cristiana Evangélica, Jóvenes Cristianos, 66 libros.\nEse libro es de la Biblia católica, no lo usamos.\n\nPrueba con: *Juan 3:16*, *Salmos 23:1*, *Romanos 8:28*` });
        return true;
      }
      if(detectado.key && BIBLIA[detectado.key]) {
        await sock.sendMessage(jidRespuesta, { text: formatearVersiculo(detectado.ref, BIBLIA[detectado.key]) });
        return true;
      }
      const online = await buscarVersiculoOnline(detectado.libroNorm, detectado.cap, detectado.vers);
      if(online) {
        await sock.sendMessage(jidRespuesta, { text: formatearVersiculo(detectado.ref, online) });
        return true;
      }
      await sock.sendMessage(jidRespuesta, { text: `No encontré ${detectado.ref} en Reina Valera 1960.\nIntenta con otro, ej: *Juan 3:16* o *Salmos 23:1*` });
      return true;
    }
    const temas = Object.keys(VERSICULOS_POR_TEMA);
    for(const tema of temas) {
      if(t.includes(tema)) {
        const opciones = VERSICULOS_POR_TEMA[tema];
        const key = opciones[Math.floor(Math.random() * opciones.length)];
        const ref = key.charAt(0).toUpperCase() + key.slice(1);
        await sock.sendMessage(jidRespuesta, { text: `📖 Para ${tema} - Reina Valera 1960 - Jóvenes Cristianos ✝️:\n\n` + formatearVersiculo(ref, BIBLIA[key]) });
        return true;
      }
    }
    if(t === 'versiculo' || t === 'versículo' || t.includes('dame un versiculo') || t.includes('dame un versículo') || t.includes('versiculo del dia') || t.includes('versículo del día') || t === 'un versiculo' || t === 'quiero un versiculo') {
      const keys = Object.keys(BIBLIA);
      const key = keys[Math.floor(Math.random() * keys.length)];
      const ref = key.charAt(0).toUpperCase() + key.slice(1);
      await sock.sendMessage(jidRespuesta, { text: `📖 Versículo para ti hoy - Reina Valera 1960 - Jóvenes Cristianos ✝️:\n\n` + formatearVersiculo(ref, BIBLIA[key]) });
      return true;
    }
    if(t.startsWith('!versiculo') || t.startsWith('!versículo') || t.startsWith('!biblia')) {
      const refTexto = texto.replace(/!versiculo|!versículo|!biblia/i, '').trim();
      if(!refTexto) {
        await sock.sendMessage(jidRespuesta, { text: `Escribe así (Reina Valera 1960):\n!versiculo Juan 3:16\n!versiculo Salmos 23:1\nO solo escribe: *versiculo* para uno al azar` });
        return true;
      }
      const d2 = detectarVersiculo(refTexto.toLowerCase());
      if(d2 && d2.esCatolico) {
        await sock.sendMessage(jidRespuesta, { text: `⛔ Ese libro no está en nuestra Biblia Reina Valera 1960 evangélica (66 libros).` });
        return true;
      }
      if(d2 && d2.key && BIBLIA[d2.key]) {
        await sock.sendMessage(jidRespuesta, { text: formatearVersiculo(d2.ref, BIBLIA[d2.key]) });
        return true;
      }
      if(d2) {
        const on2 = await buscarVersiculoOnline(d2.libroNorm, d2.cap, d2.vers);
        if(on2) { await sock.sendMessage(jidRespuesta, { text: formatearVersiculo(d2.ref, on2) }); return true; }
      }
      await sock.sendMessage(jidRespuesta, { text: `No encontré ${refTexto} en Reina Valera 1960. Prueba: Juan 3:16` });
      return true;
    }
    return false;
  }
  sock.ev.on('messages.upsert', async ({messages}) => {
    try {
      const m = messages[0];
      if(!m.message || m.key.fromMe) return;
      const jid = m.key.remoteJid;
      const esGrupo = jid.endsWith('@g.us');
      const nombre = m.pushName || 'Usuario';
      const quienEs = esGrupo ? (m.key.participant || m.key.participantAlt) : jid;
      const quienEsAlt = esGrupo ? (m.key.participantAlt || m.key.participant) : (m.key.remoteJidAlt || jid);
      if(m.message.imageMessage && !esGrupo) {
        const estado = buscarEstado(jid);
        if(estado && (estado.paso === 'ESPERANDO_COMPROBANTE' || estado.paso === 'DONAR_ESPERANDO_COMPROBANTE')) {
          const esDon = estado.paso === 'DONAR_ESPERANDO_COMPROBANTE';
          await sock.sendMessage(jid, { text: `Ya recibí tu comprobante 📸, lo estoy leyendo... dame un segundo.` });
          try {
            const stream = await downloadContentFromMessage(m.message.imageMessage, 'image');
            let buffer = Buffer.from([]);
            for await (const chunk of stream) { buffer = Buffer.concat([buffer, chunk]); }
            const resultado = await leerComprobante(buffer, estado.total);
            if(resultado.yaUsado) { await sock.sendMessage(jid, { text: `⚠️ Este comprobante ya fue usado antes, con transacción ${resultado.nroTrans}. Manda un comprobante nuevo porfa.` }); return; }
            if(resultado.ok) {
              if(resultado.nroTrans) transaccionesUsadas.add(resultado.nroTrans);
              if(esDon) {
                estado.donacion.estado = 'PAGADO';
                delete estados[jid];
                await sock.sendMessage(jid, { text: `💝 ¡Gracias! Tu donación de ${estado.total} Bs fue verificada ✅\n\nDonador: ${estado.donacion.nombre}\nCódigo donación: ${estado.codigo}\nTransacción: ${resultado.nroTrans || 'sin número'}\n\nDios te bendiga por tu generosidad 🙏🔥\n"Cada uno dé como propuso en su corazón... porque Dios ama al dador alegre" - 2 Corintios 9:7` });
                await sock.sendMessage(NUMERO_TESORERO, { text: `💝 Donación verificada de ${estado.donacion.nombre} - ${estado.total} Bs, código ${estado.codigo}, trans ${resultado.nroTrans}.` });
              } else {
                estado.item.estado = 'PAGADO';
                delete estados[jid];
                await sock.sendMessage(jid, { text: `✅ ¡Listo! Leí tu comprobante de ${estado.total} Bs para ${NOMBRE_CUENTA} ${CUENTA_DESTINO} y ya estás inscrito en ${NOMBRE_EVENTO}.\n\nNombres: ${estado.item.nombres.join(', ')}\nCódigo: ${estado.codigo}\nTransacción: ${resultado.nroTrans || 'sin número'}\n\n¡Nos vemos el sábado 19! 🎄🔥` });
                await sock.sendMessage(NUMERO_TESORERO, { text: `✅ Comprobante verificado de ${estado.nombrePagador} - ${estado.total} Bs, código ${estado.codigo}, trans ${resultado.nroTrans}. Lo marcó como Pagado solo.` });
                await editarAvisoPagado(sock, estado.codigo, estado.item.nombres);
              }
            } else {
              await sock.sendMessage(jid, { text: `⚠️ Leí tu comprobante pero no pude verificarlo bien.\n\nYa le pedí a Luis Oliver que lo revise personalmente, no te preocupes. Te aviso cuando lo confirme ✅\n\nCódigo: ${estado.codigo}` });
              await sock.sendMessage(NUMERO_TESORERO, { text: `⚠️ REVISAR PERSONALMENTE\n\n${estado.nombrePagador || estado.donacion?.nombre} dice que pagó/donó ${estado.total} Bs, código ${estado.codigo}\nPero no pude leer bien su comprobante.\n\nRevisalo en tu Yape ${CUENTA_DESTINO} y si sí te llegó escribe:\n*!confirmar ${estado.codigo}*` });
              try {
                const stream2 = await downloadContentFromMessage(m.message.imageMessage, 'image');
                let buf2 = Buffer.from([]);
                for await (const ch of stream2) { buf2 = Buffer.concat([buf2, ch]); }
                await sock.sendMessage(NUMERO_TESORERO, { image: buf2, caption: `Comprobante de ${estado.nombrePagador || estado.donacion?.nombre} - ${estado.total} Bs - código ${estado.codigo}` });
              } catch(e) {}
            }
          } catch(e) { await sock.sendMessage(jid, { text: `No pude leer la foto, mandala otra vez más clara porfa.` }); }
          return;
        }
      }
      let texto = (m.message.conversation || m.message.extendedTextMessage?.text || '').trim();
      if(m.message.extendedTextMessage?.text) texto = m.message.extendedTextMessage.text.trim();
      let t = texto.toLowerCase().trim();
      if(esGrupo && t === '!id') { await sock.sendMessage(jid, { text: `ID de este grupo:\n${jid}` }); return; }
      // ===== RESPUESTA ADMIN A "¿CÓMO PAGÓ?" =====
      {
        const estadoAdmin = buscarEstado(esGrupo ? jid : jid) || buscarEstado(quienEs);
        if(estadoAdmin && estadoAdmin.paso === 'ADMIN_AGREGAR_METODO') {
          if(t === 'cancelar') { delete estados[jid]; if(quienEs) delete estados[quienEs]; await sock.sendMessage(jid, { text: `✅ Cancelado, no agregué a nadie.` }); return; }
          const metodoElegido = interpretarMetodoPago(t);
          if(metodoElegido) {
            delete estados[jid]; if(quienEs) delete estados[quienEs];
            const jidResp = estadoAdmin.jidRespuesta || jid;
            await procesarAgregarConMetodo(sock, jidResp, estadoAdmin.nombres, estadoAdmin.generos, metodoElegido, estadoAdmin.quienEs || quienEs);
            return;
          }
          // Si no es 1/2/3 ni método, no lo tomes como respuesta, deja que siga el flujo normal solo si es comando
          if(!t.startsWith('!')) {
            await sock.sendMessage(jid, { text: `Escribe *1* QR 📱, *2* Efectivo 💵 o *3* Pendiente ⏳ para ${estadoAdmin.nombres.join(', ')}\nO *cancelar*` });
            return;
          }
        }
      }
      if(esComandoAdmin(t)) {
        if(esGrupo) { await manejarComandoAdmin(sock, jid, quienEs, quienEsAlt, texto, true, jid); return; }
        else {
          if(t.startsWith('!lista')) {
            if(t === '!lista hombres' || t === '!lista hombre') { await sock.sendMessage(jid, { text: textoLista('M') }); return; }
            if(t === '!lista mujeres' || t === '!lista mujer') { await sock.sendMessage(jid, { text: textoLista('F') }); return; }
            if(t === '!lista donaciones') { await sock.sendMessage(jid, { text: textoLista('DONACIONES') }); return; }
            if(t === '!lista') { await sock.sendMessage(jid, { text: textoLista() }); return; }
          }
          const fueAdmin = await manejarComandoAdmin(sock, jid, jid, quienEsAlt, texto, false, null);
          if(fueAdmin) return;
        }
      }
      if(esIntencionDonar(t)) {
        if(esGrupo) {
          const jidPrivado = m.key.participant || m.key.participantAlt;
          if(jidPrivado) {
            await sock.sendMessage(jid, { text: `💝 ¿Quieres hacer una donación para ${NOMBRE_EVENTO}?\n\nEscribe en el grupo:\n*1* - Sí, quiero donar\n*2* - No, gracias` });
            guardarEstado(jidPrivado, { paso: 'DONAR_PREGUNTA', nombrePagador: nombre });
            guardarEstado(jid, { paso: 'DONAR_PREGUNTA_GRUPO', nombrePagador: nombre, jidPrivado: jidPrivado });
          }
          return;
        } else {
          guardarEstado(jid, { paso: 'DONAR_PREGUNTA', nombrePagador: nombre });
          await sock.sendMessage(jid, { text: `💝 ¡Qué bendición que quieras donar, joven de fe!\n\n¿Confirmas que quieres hacer una donación para ${NOMBRE_EVENTO}?\n\nEscribe:\n*1* - Sí, quiero donar\n*2* - No, gracias` });
          return;
        }
      }
      if(esGrupo) {
        const estadoGrupo = buscarEstado(jid);
        if(estadoGrupo && estadoGrupo.paso === 'DONAR_PREGUNTA_GRUPO') {
          if(t === '1' || t === 'si' || t === 'sí' || t.includes('si quiero')) {
            const jidPriv = estadoGrupo.jidPrivado;
            delete estados[jid];
            await sock.sendMessage(jid, { text: `@${nombre} ¡Gracias! Te hablé en privado para tu donación 💝`, mentions: [jidPriv] });
            guardarEstado(jidPriv, { paso: 'DONAR_MONTO', nombrePagador: nombre });
            await sock.sendMessage(jidPriv, { text: `💝 ¡Gracias por tu corazón generoso!\n\n¿Cuánto quieres donar?\nEscribe solo el monto, ej: *20* o *50*\n\nPuedes donar lo que propongas en tu corazón, no hay monto mínimo 🙏\n\nSi te arrepentiste, escribe *cancelar*` });
            return;
          }
          if(t === '2' || t === 'no' || t.includes('no quiero') || t.includes('no gracias')) {
            delete estados[jid];
            await sock.sendMessage(jid, { text: `Perdón por la confusión 🙏 No hay problema, gracias por estar aquí 🤍\nSi cambias de idea, escribe *quiero donar* cuando quieras.` });
            return;
          }
        }
      }
      if(!esGrupo) {
        let estadoPre = buscarEstado(jid);
        if(estadoPre && estadoPre.paso === 'DONAR_PREGUNTA') {
          if(t === '1' || t === 'si' || t === 'sí' || t.includes('si quiero')) {
            guardarEstado(jid, { paso: 'DONAR_MONTO', nombrePagador: nombre });
            await sock.sendMessage(jid, { text: `💝 ¡Gracias por tu corazón generoso!\n\n¿Cuánto quieres donar?\nEscribe solo el monto, ej: *20* o *50*\n\nSi te arrepentiste, escribe *cancelar*` });
            return;
          }
          if(t === '2' || t === 'no' || t.includes('no quiero') || t.includes('no gracias')) {
            delete estados[jid];
            await sock.sendMessage(jid, { text: `Perdón por la confusión 🙏 No hay problema, gracias por estar aquí 🤍\nSi cambias de idea, escribe *quiero donar* cuando quieras.` });
            return;
          }
        }
      }
      if(!esGrupo || t.includes('versiculo') || t.includes('versículo') || t.includes('biblia') || detectarVersiculo(t)) {
        const estadoBiblia = !esGrupo ? buscarEstado(jid) : null;
        if(esGrupo || !estadoBiblia || estadoBiblia.paso === 'MENU_CANCELAR') {
          const fueBiblia = await manejarBiblia(sock, jid, t, texto);
          if(fueBiblia) return;
        }
      }
      if(esGrupo && esIntencionPago(t)) {
        const jidPrivado = m.key.participant || m.key.participantAlt;
        if(jidPrivado) {
          await sock.sendMessage(jid, { text: `@${nombre} te hablé en privado para tu pago 🙏`, mentions: [jidPrivado] });
          if(esPreguntaAQuienPago(t)) {
            await mandarQRaQuienPago(sock, jidPrivado);
            await sock.sendMessage(jidPrivado, { text: `Hola ${nombre} 👋\n\nSi ya sabes cuántas personas son, dime *quiero pagar* y te anoto.` });
          } else { await mandarBienvenida(sock, jidPrivado, nombre); }
          guardarEstado(jidPrivado, { paso: 'CANTIDAD', nombrePagador: nombre });
        }
        return;
      }
      if(esGrupo) return;
      const soloNumero = t.match(/^\d+$/);
      let estado = buscarEstado(jid);
      if(estado && (esCancelar(t) || esCambiar(t) || esIntencionPago(t) || estado.paso === 'MENU_CANCELAR')) {
        if(!(estado.paso === 'CANTIDAD' && esIntencionPago(t) && !esCancelar(t) && !esCambiar(t))) {
          const manejado = await manejarCancelarOCambiar(sock, jid, estado, t, texto, nombre);
          if(manejado) return;
        }
      }
      if(!estado) {
        if(esCancelar(t)) {
          await sock.sendMessage(jid, { text: `No tienes ningún pago pendiente por cancelar.\n\nEscribe *quiero pagar* para empezar uno nuevo.` });
          return;
        }
        if(esPreguntaAQuienPago(t)) {
          await mandarQRaQuienPago(sock, jid);
          guardarEstado(jid, { paso: 'CANTIDAD', nombrePagador: nombre });
          await sock.sendMessage(jid, { text: `Si quieres anotarte, escribe *quiero pagar* y te ayudo 👇` });
          return;
        }
        if(soloNumero && ['1','2','3','4','5','6','7','8','9','10'].includes(t)) {
          guardarEstado(jid, { paso: 'NOMBRES', nombrePagador: nombre, cantidad: parseInt(t) });
          await sock.sendMessage(jid, { text: `Perfecto, son ${t} persona(s) = ${parseInt(t) * PRECIO_POR_PERSONA} Bs.\n\nAhora pásame los nombres, separados por coma.\nEj: Juan, Maria, Pedro` });
          return;
        }
        if(esIntencionPago(t) || t === 'hola') {
          guardarEstado(jid, { paso: 'CANTIDAD', nombrePagador: nombre });
          await mandarBienvenida(sock, jid, nombre);
        }
        return;
      }
      if(estado.paso === 'DONAR_MONTO') {
        const monto = parseInt(texto.match(/\d+/)?.[0] || '');
        if(!monto || monto <= 0) { await sock.sendMessage(jid, { text: `Escribe solo el monto que quieres donar, ej: *20*\n\nSi te arrepentiste, escribe *cancelar*` }); return; }
        estado.montoDonacion = monto;
        estado.paso = 'DONAR_NOMBRE';
        await sock.sendMessage(jid, { text: `Perfecto, vas a donar ${monto} Bs 💝\n\n¿Con qué nombre te anoto la donación?\nEscribe tu nombre completo, ej: *Maria Perez*` });
        return;
      }
      if(estado.paso === 'DONAR_NOMBRE') {
        estado.nombreDonador = texto;
        estado.paso = 'DONAR_GENERO';
        await sock.sendMessage(jid, { text: `Gracias ${texto} 🤍\n\n¿Eres Hombre o Mujer?\nEscribe:\n*1* para Hombre 👦\n*2* para Mujer 👧` });
        return;
      }
      if(estado.paso === 'DONAR_GENERO') {
        if(t === '1' || t === 'hombre' || t === 'm') estado.generoDonador = 'M';
        else if(t === '2' || t === 'mujer' || t === 'f') estado.generoDonador = 'F';
        else { await sock.sendMessage(jid, { text: `Escribe *1* para Hombre 👦 o *2* para Mujer 👧` }); return; }
        estado.paso = 'DONAR_METODO';
        await sock.sendMessage(jid, { text: `Listo ${estado.nombreDonador} 💝 Donación: ${estado.montoDonacion} Bs\n\n¿Como vas a donar?\nEscribe:\n*1* para Yape 📱 a ${NOMBRE_CUENTA}\n*2* para En efectivo 💵\n\nSi te equivocaste, escribe *cancelar*` });
        return;
      }
      if(estado.paso === 'DONAR_METODO') {
        if(t === '1' || t === 'qr' || t === 'yape') { await procesarDonacion(sock, jid, estado, 'QR'); return; }
        if(t === '2' || t === 'efectivo') { await procesarDonacion(sock, jid, estado, 'EFECTIVO'); return; }
        await sock.sendMessage(jid, { text: `Escribe *1* para Yape o *2* para efectivo 👇\nO *cancelar* para cancelar` });
        return;
      }
      if(estado.paso === 'DONAR_ESPERANDO_COMPROBANTE') {
        if(esPreguntaAQuienPago(t)) { await mandarQRaQuienPago(sock, jid); return; }
        await sock.sendMessage(jid, { text: `Ya te mandé el QR para tu donación 💝\n\nDona ${estado.total} Bs y mándame aquí la FOTO de tu comprobante 📸\n\nSi te equivocaste, escribe *cancelar*` });
        return;
      }
      if(estado.paso === 'ESPERANDO_COMPROBANTE') {
        if(esPreguntaAQuienPago(t)) { await mandarQRaQuienPago(sock, jid); return; }
        await sock.sendMessage(jid, { text: `Ya te mandé el QR ✅\n\nAhora solo falta que pagues ${estado.total} Bs y me mandes aquí la FOTO de tu comprobante 📸\n\nNo escribas texto, manda la captura del Yape.\n\nSi te equivocaste, escribe *cancelar* y te doy opciones.` });
        return;
      }
      if(estado.paso === 'CANTIDAD') {
        if(esPreguntaAQuienPago(t)) { await mandarQRaQuienPago(sock, jid); return; }
        const numMatch = texto.match(/\d+/);
        if(numMatch && ['1','2','3','4','5','6','7','8','9','10'].includes(numMatch[0])) {
          estado.cantidad = parseInt(numMatch[0]);
          estado.paso = 'NOMBRES';
          await sock.sendMessage(jid, { text: `Perfecto, son ${estado.cantidad} personas = ${estado.cantidad * PRECIO_POR_PERSONA} Bs.\n\nAhora pásame los nombres, separados por coma.\nEj: Juan, Maria, Pedro` });
          return;
        } else { await sock.sendMessage(jid, { text: `Escribe un número del 1 al 10 porfa 👇\nEj: 2` }); return; }
      }
      if(estado.paso === 'NOMBRES') {
        const nombres = texto.split(',').map(s => s.trim()).filter(Boolean);
        if(nombres.length === 0) return;
        const dups = buscarDuplicados(nombres);
        if(dups.length > 0) {
          let msg = `⚠️ Ojo, este nombre ya está en la lista:\n\n`;
          dups.forEach(d => { msg += `- "${d.nuevo}" ya existe como "${d.existente}" [${d.codigo}]\n`; });
          msg += `\nPara no confundirnos, modifícalo o agrégale tu apellido.\nEj: ${dups[0].nuevo} Perez, ${dups[0].nuevo} Ara.\n\nVuelve a mandarme los nombres corregidos 👇\n\nSi te equivocaste de cantidad, escribe *cancelar*`;
          await sock.sendMessage(jid, { text: msg });
          return;
        }
        estado.nombres = nombres;
        estado.paso = 'GENERO';
        estado.generoIndex = 0;
        estado.generos = [];
        await sock.sendMessage(jid, { text: `Listo, anoté: ${nombres.join(', ')}\n\nAhora dime el género de *${nombres[0]}*\nEscribe:\n*1* para Hombre 👦\n*2* para Mujer 👧` });
        return;
      }
      if(estado.paso === 'GENERO') {
        const idx = estado.generoIndex || 0;
        if(t === '1' || t === 'hombre' || t === 'm' || t === 'masculino') estado.generos[idx] = 'M';
        else if(t === '2' || t === 'mujer' || t === 'f' || t === 'femenino') estado.generos[idx] = 'F';
        else { await sock.sendMessage(jid, { text: `Escribe *1* para Hombre 👦 o *2* para Mujer 👧 de ${estado.nombres[idx]}` }); return; }
        estado.generoIndex = idx + 1;
        if(estado.generoIndex < estado.nombres.length) {
          await sock.sendMessage(jid, { text: `Listo, ${estado.nombres[idx]} es ${estado.generos[idx] === 'M' ? 'Hombre 👦' : 'Mujer 👧'}\n\nAhora dime el género de *${estado.nombres[estado.generoIndex]}*\nEscribe *1* para Hombre 👦 o *2* para Mujer 👧` });
          return;
        }
        estado.paso = 'METODO';
        await sock.sendMessage(jid, { text: `Listo, anoté: ${estado.nombres.join(', ')}\n\n¿Como vas a pagar?\nEscribe:\n*1* para Yape 📱 a ${NOMBRE_CUENTA}\n*2* para En efectivo 💵\n\nSi te equivocaste, escribe *cancelar*` });
        return;
      }
      if(estado.paso === 'METODO') {
        if(t === '1' || t === 'qr' || t === 'yape') { await procesarPago(sock, jid, estado, 'QR'); return; }
        if(t === '2' || t === 'efectivo') { await procesarPago(sock, jid, estado, 'EFECTIVO'); return; }
        await sock.sendMessage(jid, { text: `Escribe *1* para Yape o *2* para efectivo 👇\nO *cancelar* para cancelar` });
        return;
      }
    } catch(e) { console.log('Error:', e.message); }
  });
}
start();
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Servidor webhook en', PORT));
setInterval(()=>{}, 10000);
