const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion, Browsers, downloadContentFromMessage } = require('@whiskeysockets/baileys');
const pino = require('pino');
const express = require('express');
const app = express();
app.use(express.json());
const PRECIO_POR_PERSONA = 10;
const NOMBRE_EVENTO = 'Navidad en Modo ON';
const FECHA_EVENTO = new Date(2026, 11, 19);
const FOTO_EVENTO = 'https://i.postimg.cc/jd2YZdVp/IMG-20261213-WA0108.jpg';
const QR_COBRO_FIJO = 'https://i.postimg.cc/nLbv3zWQ/IMG-20261210-WA0142.jpg';
const NOMBRE_CUENTA = 'Luis Oliver Torrico Saabedra';
const CUENTA_DESTINO = '63604338';
const ADMINES = [
  '59163604338',
  '59175050604',
  '59170487516',
  '59171676911',
  '59175144764',
];
const NUMERO_TESORERO = '59163604338@s.whatsapp.net';
// FIX ADMIN LID: revisa jid y jidAlt (telefono y lid)
function esAdmin(jid, jidAlt) {
  const revisar = [jid, jidAlt].filter(Boolean);
  for(const j of revisar) {
    const numero = j.split('@')[0].split(':')[0];
    if(ADMINES.includes(numero)) return true;
    // Si el jid es un numero de telefono con 591, tambien sin 591
    if(numero.startsWith('591') && ADMINES.includes(numero)) return true;
    if(ADMINES.some(a => a.endsWith(numero) || numero.endsWith(a.replace('591','')))) {
      // Solo si es numero de telefono, no LID largo
      if(/^\d{8,}$/.test(numero) && numero.length <= 12) return true;
    }
  }
  return false;
}
function normalizarJid(jid) {
  if(!jid) return '';
  return jid.split('@')[0].split(':')[0];
}
const CODIGO_GRUPO = 'HPGP7cVFbgfLEmBV2LnBLC';
let ID_GRUPO_IGLESIA = '';
const NOMBRES_YA_PAGARON = ['Ruth','Oliver','Cesia','Juanjooo','Jhon David','Aarón','Madelen','Jhon Jesus','Franco','Danna Lucia','Sarita','Naho','Gabo','Matias','Bebi','Juan Matias','Elda','Josue','Jhon Jairo','Yuren Matinez','Genesis','Mathias','Yoseph','Antony'];
let lista = NOMBRES_YA_PAGARON.map((n, i) => ({ nombres: [n], pagadorJid: '', pagadorNombre: n, cantidad: 1, total: 10, metodo: 'YAPE', estado: 'PAGADO', codigo: i + 1 }));
let estados = {};
let codigoCounter = 1001 + 24;
let intentosCodigo = 0;
let yaPidolCodigo = false;
let transaccionesUsadas = new Set();
// Mapa LID -> telefono para admins, se aprende cuando hablan
let mapaLidAdmin = {};
let ultimoIndiceBienvenida = -1;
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
      `¡Bienvenido/a ${mencion}! 🤍✨\n\nDios te bendiga por llegar, esta familia te recibe con los brazos abiertos.\n\nAquí crecemos juntos en fe, amistad y propósito. ¡Qué bueno tenerte! 🙏`,
      `¡Bienvenido/a ${mencion}! 🤍\n\n¡Qué bendición tenerte aquí! Eres parte de algo hermoso que Dios está haciendo.\n\nSiéntete en casa, esta es tu familia ✨🙏`,
      `¡Bienvenido/a ${mencion}! ✨🤍\n\nDios te trajo hasta aquí por algo especial. Nos alegra muchísimo que seas parte.\n\nQue este grupo sea un lugar donde te sientas amado y acompañado 🙏`,
      `¡Bienvenido/a ${mencion}! 🙏🤍\n\nBienvenido a esta familia, aquí no eres un invitado, eres parte.\n\nQue Dios te bendiga y te acompañe en todo ✨`,
      `¡Bienvenido/a ${mencion}! 🤍🔥\n\n¡Qué alegría verte por aquí! Dios tiene planes grandes para ti.\n\nAquí estamos para crecer, reír y caminar juntos en fe ✨`
    ]);
  }
  return elegirBienvenida([
    `¡Bienvenido/a ${mencion}! 🤍🎄\n\n¡Qué alegría que estés aquí! Dios te trajo a esta familia para compartir una noche especial.\n\nNavidad en Modo ON te espera ✨ Escribe *quiero pagar* y te anoto 🙏`,
    `¡Bienvenido/a ${mencion}! 🤍✨\n\nDios te bendiga por llegar, esta familia te recibe con los brazos abiertos.\n\nVen a vivir Navidad en Modo ON con nosotros 🎄 Escribe *quiero pagar* 🙏`,
    `¡Bienvenido/a ${mencion}! 🎄🤍\n\n¡Qué bendición tenerte aquí! Eres parte de algo hermoso que Dios está preparando.\n\nNo te quedes fuera, escribe *quiero pagar* y únete a Navidad en Modo ON ✨`,
    `¡Bienvenido/a ${mencion}! ✨🎄\n\n¡Dios te trajo en el momento perfecto! Te esperamos con mucha alegría.\n\nNavidad en Modo ON es para ti también 🤍 Escribe *quiero pagar* 🙏`,
    `¡Bienvenido/a ${mencion}! 🤍🔥\n\n¡Qué bueno que llegaste! Esta familia ya te estaba esperando.\n\nPrepárate para Navidad en Modo ON 🎄 Escribe *quiero pagar* y te anoto ✨`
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
    return `Hola ${nombre} 👋🤍\n\n¡Bienvenido/a a esta familia! Nos alegra muchísimo tenerte aquí.\n\nDios te bendiga, aquí crecemos juntos en fe y amistad ✨\n\nSi necesitas algo, escríbenos, estamos para ti 🙏`;
  }
  return `${mensajeCuentaRegresiva()}\n\n¡La cuenta regresiva comenzó! ⏳ Prepárate para una noche llena de risas, juegos, sorpresas y mucha diversión.\n\n🔥 NAVIDAD EN MODO ON ¡Pijamas puestas, diversión activada!\n\n📌 ¡IMPORTANTE! No olvides:\n* Inscribirte para confirmar tu participación.\n* Realizar tu aporte de Bs 10 para nuestra cena navideña.\n\n¡Queremos contar contigo! No te quedes fuera de esta noche especial.\n\n🤍 ¡Nos vemos este sábado 19!\n\nHola ${nombre} 👋 ¡Vamos a anotarte!\n\nPrecio: ${PRECIO_POR_PERSONA} Bs por persona.\n\n¿Para cuántas personas vas a pagar?\nEscribe un número del 1 al 10 👇`;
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
  return t.includes('quiero pagar') || t.includes('a quien pago') || t.includes('a quién pago') || t.includes('a quien le pago') || t.includes('a quién le pago') || t.includes('como pago') || t.includes('cómo pago') || t.includes('donde pago') || t.includes('dónde pago') || t.includes('donde se paga') || t.includes('quien cobra') || t.includes('quién cobra') || t.includes('a quien se paga') || t === 'pagar' || t === 'pago';
}
function esPreguntaAQuienPago(t) {
  return t.includes('a quien pago') || t.includes('a quién pago') || t.includes('a quien le pago') || t.includes('a quién le pago') || t.includes('quien cobra') || t.includes('quién cobra') || t.includes('a quien se paga');
}
function esComandoAdmin(t) {
  return t.startsWith('!agregar') || t.startsWith('!eliminar') || t.startsWith('!borrar') || t.startsWith('!cancelar') || t.startsWith('!pendiente') || t.startsWith('!pagado') || t.startsWith('!buscar') || t.startsWith('!confirmar') || t === '!ayuda' || t === '!comandos' || t === '!lista';
}
function textoLista() {
  if(lista.length === 0) return `${mensajeCuentaRegresiva()}\n\n📋 LISTA ${NOMBRE_EVENTO.toUpperCase()} - ACTUALIZADA\n\nTodavía nadie se anotó. Escribe *quiero pagar* para anotarte.`;
  let txt = `${mensajeCuentaRegresiva()}\n\n📋 LISTA ${NOMBRE_EVENTO.toUpperCase()} - ACTUALIZADA\n\n`;
  let totalRecaudado = 0;
  let totalPendiente = 0;
  let contador = 0;
  lista.forEach((item) => {
    let emoji = '⏳';
    if(item.estado === 'PAGADO') emoji = '✅';
    if(item.estado === 'EFECTIVO_PENDIENTE') emoji = '💵';
    if(item.estado === 'PAGANDO') emoji = '⏳';
    let estadoTxt = item.estado === 'PAGADO' ? 'Pagado' : item.estado === 'PAGANDO' ? 'Pagando...' : 'En efectivo, esperando';
    if(item.estado === 'PAGADO') estadoTxt = item.metodo === 'EFECTIVO' ? 'Pagado en efectivo' : 'Pagado';
    item.nombres.forEach(n => { contador++; txt += `${emoji} ${contador}. ${n} - ${estadoTxt} [${item.codigo}]\n`; });
    if(item.estado === 'PAGADO') totalRecaudado += item.total;
    else totalPendiente += item.total;
  });
  txt += `\nTotal recaudado: ${totalRecaudado} Bs\nTotal pendiente: ${totalPendiente} Bs\nTotal personas: ${contador}`;
  return txt;
}
async function mandarListaAlGrupo(sock) {
  try { if(!ID_GRUPO_IGLESIA) return; await sock.sendMessage(ID_GRUPO_IGLESIA, { text: textoLista() }); }
  catch(e) { console.log('Error lista grupo:', e.message); }
}
async function mandarAvisoPagando(sock, nombres, total, metodoTxt) {
  try { if(!ID_GRUPO_IGLESIA) return; await sock.sendMessage(ID_GRUPO_IGLESIA, { text: `⏳ ${nombres.join(', ')} está por pagar ${total} Bs ${metodoTxt}, esperando confirmación...` }); }
  catch(e) {}
}
function buscarItem(busqueda) {
  busqueda = busqueda.toLowerCase().trim();
  if(!busqueda) return null;
  if(!isNaN(busqueda)) return lista.find(x => String(x.codigo) === busqueda);
  return lista.find(x => x.nombres.some(n => n.toLowerCase().includes(busqueda)));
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
      console.log('BOT IGLESIA CONECTADO!'); intentosCodigo = 0; yaPidolCodigo = false;
      try {
        const infoGrupo = await sock.groupGetInviteInfo(CODIGO_GRUPO);
        ID_GRUPO_IGLESIA = infoGrupo.id;
        console.log('GRUPO ENCONTRADO:', ID_GRUPO_IGLESIA);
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
    const item = { nombres: estado.nombres, pagadorJid: jid, pagadorNombre: estado.nombrePagador, cantidad: estado.cantidad, total: total, metodo: metodo, estado: metodo === 'QR' ? 'PAGANDO' : 'EFECTIVO_PENDIENTE', codigo: codigo };
    lista.push(item);
    if(metodo === 'QR') {
      try { await sock.sendMessage(jid, { image: { url: QR_COBRO_FIJO }, caption: `Aquí está el QR de Yape para pagar ${total} Bs (${estado.cantidad} personas x ${PRECIO_POR_PERSONA} Bs)\n\nA nombre de: ${NOMBRE_CUENTA}\nCuenta: ${CUENTA_DESTINO}\nNombres: ${estado.nombres.join(', ')}\nCódigo: ${codigo}\n\n1. Escanea este QR y paga ${total} Bs\n2. Saca captura de tu comprobante\n3. Manda aquí la foto del comprobante 📸\n\nYo lo leo y te confirmo solo ✅` }); }
      catch(e) { await sock.sendMessage(jid, { text: `Paga ${total} Bs al Yape de ${NOMBRE_CUENTA} ${CUENTA_DESTINO}. Código: ${codigo}. Manda aquí la foto de tu comprobante 📸` }); }
      const nuevoEstado = { paso: 'ESPERANDO_COMPROBANTE', codigo: codigo, total: total, item: item, nombrePagador: estado.nombrePagador };
      guardarEstado(jid, nuevoEstado);
      await sock.sendMessage(NUMERO_TESORERO, { text: `🔔 ${estado.nombrePagador} va a pagar ${total} Bs por Yape a ${NOMBRE_CUENTA}, código ${codigo}. Esperando su comprobante.` });
      await mandarAvisoPagando(sock, estado.nombres, total, 'por Yape');
    } else {
      delete estados[jid];
      await sock.sendMessage(jid, { text: `Listo, quedaste anotado como pago en efectivo 💵\nTotal: ${total} Bs\n\nCuando le des el efectivo a ${NOMBRE_CUENTA}, él lo confirma y te pongo como Pagado ✅` });
      await sock.sendMessage(NUMERO_TESORERO, { text: `💵 ${estado.nombrePagador} dice que pagó ${total} Bs en efectivo.\nNombres: ${estado.nombres.join(', ')}\nCódigo: ${codigo}\n\n¿Lo confirmas?\nResponde *!confirmar ${codigo}* para confirmar.` });
      await mandarAvisoPagando(sock, estado.nombres, total, 'en efectivo');
    }
  }
  async function manejarComandoAdmin(sock, jidRespuesta, quienEs, quienEsAlt, texto, esGrupo) {
    const t = texto.toLowerCase().trim();
    // Aprender LID: si viene Alt con telefono, guardar mapa
    if(quienEsAlt && quienEs && quienEs.includes('@lid') && quienEsAlt.includes('@s.whatsapp.net')) {
      mapaLidAdmin[quienEs] = quienEsAlt;
    }
    if(quienEs && mapaLidAdmin[quienEs]) quienEsAlt = mapaLidAdmin[quienEs];
    const soyAdmin = esAdmin(quienEs, quienEsAlt) || (quienEsAlt && esAdmin(quienEsAlt, quienEs));
    if(!soyAdmin) {
      await sock.sendMessage(jidRespuesta, { text: `⛔ Solo los administradores pueden usar este comando.` });
      return true;
    }
    if(t === '!lista') { await sock.sendMessage(jidRespuesta, { text: textoLista() }); return true; }
    if(t === '!ayuda' || t === '!comandos') {
      await sock.sendMessage(jidRespuesta, { text: `🛠️ COMANDOS ADMIN (solo admins):\n\n!lista - ver lista\n!agregar Maria, Juan - agregar en efectivo pagado\n!eliminar Ruth - borrar a alguien\n!eliminar Matias, Maria - borrar varios\n!cancelar 1025 - cancelar por código\n!pendiente Ruth - pasar a pendiente\n!pagado Ruth - pasar a pagado\n!buscar Juan - buscar a alguien\n!confirmar 1025 - confirmar pago en revisión\n!ayuda - ver esto` });
      return true;
    }
    if(t.startsWith('!agregar')) {
      const nombresTexto = texto.replace(/!agregar/i, '').trim();
      const nombres = nombresTexto.split(',').map(s => s.trim()).filter(Boolean);
      if(nombres.length === 0) { await sock.sendMessage(jidRespuesta, { text: `Escribe así:\n!agregar Maria Perez\nO así:\n!agregar Juan, Pedro, Ana` }); return true; }
      const codigo = codigoCounter++;
      const item = { nombres: nombres, pagadorJid: quienEs, pagadorNombre: 'Admin', cantidad: nombres.length, total: nombres.length * PRECIO_POR_PERSONA, metodo: 'EFECTIVO', estado: 'PAGADO', codigo: codigo };
      lista.push(item);
      await sock.sendMessage(jidRespuesta, { text: `✅ Agregado como Pagado en efectivo 💵\n\n${nombres.join(', ')}\nTotal: ${item.total} Bs\nCódigo: ${codigo}` });
      await mandarListaAlGrupo(sock);
      return true;
    }
    if(t.startsWith('!eliminar') || t.startsWith('!borrar') || t.startsWith('!cancelar')) {
      const busquedaFull = texto.replace(/!eliminar|!borrar|!cancelar/i, '').trim();
      // Soporta varios: !eliminar Matias, Maria  o  !eliminar 1025
      const partes = busquedaFull.split(',').map(s => s.trim()).filter(Boolean);
      let eliminados = [];
      let noEncontrados = [];
      for(const parte of partes) {
        const item = buscarItem(parte);
        if(!item) { noEncontrados.push(parte); continue; }
        // Si el item tiene varios nombres y solo pides uno, quitar solo ese nombre
        if(item.nombres.length > 1 && isNaN(parte)) {
          const nombreABorrar = item.nombres.find(n => n.toLowerCase().includes(parte.toLowerCase()));
          if(nombreABorrar) {
            item.nombres = item.nombres.filter(n => n !== nombreABorrar);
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
      await sock.sendMessage(jidRespuesta, { text: `🗑️ Eliminado: ${eliminados.join(', ')}` });
      try { if(ID_GRUPO_IGLESIA) await sock.sendMessage(ID_GRUPO_IGLESIA, { text: `🗑️ ${eliminados.join(', ')} fue eliminado/a de la lista.` }); } catch(e) {}
      return true;
    }
    if(t.startsWith('!pendiente')) {
      const busqueda = texto.replace(/!pendiente/i, '').trim();
      const item = buscarItem(busqueda);
      if(!item) { await sock.sendMessage(jidRespuesta, { text: `No encontré a "${busqueda}".` }); return true; }
      item.estado = 'EFECTIVO_PENDIENTE';
      await sock.sendMessage(jidRespuesta, { text: `⏳ ${item.nombres.join(', ')} ahora está como Pendiente 💵` });
      try { if(ID_GRUPO_IGLESIA) await sock.sendMessage(ID_GRUPO_IGLESIA, { text: `⏳ ${item.nombres.join(', ')} ahora está como Pendiente 💵` }); } catch(e) {}
      return true;
    }
    if(t.startsWith('!pagado')) {
      const busqueda = texto.replace(/!pagado/i, '').trim();
      const item = buscarItem(busqueda);
      if(!item) { await sock.sendMessage(jidRespuesta, { text: `No encontré a "${busqueda}".` }); return true; }
      item.estado = 'PAGADO';
      await sock.sendMessage(jidRespuesta, { text: `✅ ${item.nombres.join(', ')} ahora está como Pagado` });
      await mandarListaAlGrupo(sock);
      return true;
    }
    if(t.startsWith('!buscar')) {
      const busqueda = texto.replace(/!buscar/i, '').trim();
      const item = buscarItem(busqueda);
      if(!item) { await sock.sendMessage(jidRespuesta, { text: `No encontré a "${busqueda}".` }); return true; }
      await sock.sendMessage(jidRespuesta, { text: `Encontrado:\n${item.nombres.join(', ')}\nCódigo: ${item.codigo}\nEstado: ${item.estado}\nTotal: ${item.total} Bs\nMétodo: ${item.metodo}` });
      return true;
    }
    if(t.startsWith('!confirmar')) {
      const codigo = texto.split(' ')[1];
      const item = lista.find(x => x.codigo == codigo);
      if(item) {
        item.estado = 'PAGADO';
        delete estados[item.pagadorJid];
        if(item.pagadorJid) await sock.sendMessage(item.pagadorJid, { text: `✅ Pago confirmado por ${NOMBRE_CUENTA}! ${item.nombres.join(', ')} ya están inscritos en ${NOMBRE_EVENTO}.` });
        await sock.sendMessage(jidRespuesta, { text: `✅ Confirmado ${codigo}. Lista actualizada.` });
        await mandarListaAlGrupo(sock);
      } else { await sock.sendMessage(jidRespuesta, { text: `No encontré código ${codigo}` }); }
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
      // Si el admin escribe desde su LID, aprender que ese LID es su telefono
      if(quienEsAlt && quienEsAlt.includes('@s.whatsapp.net') && quienEs && quienEs.includes('@lid')) {
        mapaLidAdmin[quienEs] = quienEsAlt;
      }
      if(m.message.imageMessage && !esGrupo) {
        const estado = buscarEstado(jid);
        if(estado && estado.paso === 'ESPERANDO_COMPROBANTE') {
          await sock.sendMessage(jid, { text: `Ya recibí tu comprobante 📸, lo estoy leyendo... dame un segundo.` });
          try {
            const stream = await downloadContentFromMessage(m.message.imageMessage, 'image');
            let buffer = Buffer.from([]);
            for await (const chunk of stream) { buffer = Buffer.concat([buffer, chunk]); }
            const resultado = await leerComprobante(buffer, estado.total);
            if(resultado.yaUsado) { await sock.sendMessage(jid, { text: `⚠️ Este comprobante ya fue usado antes, con transacción ${resultado.nroTrans}. Manda un comprobante nuevo porfa.` }); return; }
            if(resultado.ok) {
              if(resultado.nroTrans) transaccionesUsadas.add(resultado.nroTrans);
              estado.item.estado = 'PAGADO';
              delete estados[jid];
              await sock.sendMessage(jid, { text: `✅ ¡Listo! Leí tu comprobante de ${estado.total} Bs para ${NOMBRE_CUENTA} ${CUENTA_DESTINO} y ya estás inscrito en ${NOMBRE_EVENTO}.\n\nNombres: ${estado.item.nombres.join(', ')}\nCódigo: ${estado.codigo}\nTransacción: ${resultado.nroTrans || 'sin número'}\n\n¡Nos vemos el sábado 19! 🎄` });
              await sock.sendMessage(NUMERO_TESORERO, { text: `✅ Comprobante verificado de ${estado.nombrePagador} - ${estado.total} Bs, código ${estado.codigo}, trans ${resultado.nroTrans}. Lo marcó como Pagado solo.` });
              await mandarListaAlGrupo(sock);
            } else {
              await sock.sendMessage(jid, { text: `⚠️ Leí tu comprobante pero no pude verificarlo bien.\n\nYa le pedí a Luis Oliver que lo revise personalmente, no te preocupes. Te aviso cuando lo confirme ✅\n\nCódigo: ${estado.codigo}` });
              await sock.sendMessage(NUMERO_TESORERO, { text: `⚠️ REVISAR PERSONALMENTE\n\n${estado.nombrePagador} dice que pagó ${estado.total} Bs, código ${estado.codigo}\nPero no pude leer bien su comprobante.\n\nRevisalo en tu Yape ${CUENTA_DESTINO} y si sí te llegó escribe:\n*!confirmar ${estado.codigo}*` });
              try {
                const stream2 = await downloadContentFromMessage(m.message.imageMessage, 'image');
                let buf2 = Buffer.from([]);
                for await (const ch of stream2) { buf2 = Buffer.concat([buf2, ch]); }
                await sock.sendMessage(NUMERO_TESORERO, { image: buf2, caption: `Comprobante de ${estado.nombrePagador} - ${estado.total} Bs - código ${estado.codigo}` });
              } catch(e) {}
              try { if(ID_GRUPO_IGLESIA) await sock.sendMessage(ID_GRUPO_IGLESIA, { text: `⏳ ${estado.nombrePagador} mandó comprobante de ${estado.total} Bs, código ${estado.codigo}, esperando revisión de Luis.` }); } catch(e) {}
            }
          } catch(e) { await sock.sendMessage(jid, { text: `No pude leer la foto, mandala otra vez más clara porfa.` }); }
          return;
        }
      }
      let texto = (m.message.conversation || m.message.extendedTextMessage?.text || '').trim();
      if(m.message.extendedTextMessage?.text) texto = m.message.extendedTextMessage.text.trim();
      let t = texto.toLowerCase().trim();
      if(esGrupo && t === '!id') { await sock.sendMessage(jid, { text: `ID de este grupo:\n${jid}` }); return; }
      if(esComandoAdmin(t)) {
        if(esGrupo) { await manejarComandoAdmin(sock, jid, quienEs, quienEsAlt, texto, true); return; }
        else {
          if(t === '!lista') { await sock.sendMessage(jid, { text: textoLista() }); return; }
          const fueAdmin = await manejarComandoAdmin(sock, jid, jid, quienEsAlt, texto, false);
          if(fueAdmin) return;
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
      if(!estado) {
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
      if(estado.paso === 'ESPERANDO_COMPROBANTE') {
        if(esPreguntaAQuienPago(t)) { await mandarQRaQuienPago(sock, jid); return; }
        await sock.sendMessage(jid, { text: `Ya te mandé el QR ✅\n\nAhora solo falta que pagues ${estado.total} Bs y me mandes aquí la FOTO de tu comprobante 📸\n\nNo escribas texto, manda la captura del Yape.` });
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
        estado.nombres = nombres;
        estado.paso = 'METODO';
        await sock.sendMessage(jid, { text: `Listo, anoté: ${nombres.join(', ')}\n\n¿Como vas a pagar?\nEscribe:\n*1* para Yape 📱 a ${NOMBRE_CUENTA}\n*2* para En efectivo 💵` });
        return;
      }
      if(estado.paso === 'METODO') {
        if(t === '1' || t === 'qr' || t === 'yape') { await procesarPago(sock, jid, estado, 'QR'); return; }
        if(t === '2' || t === 'efectivo') { await procesarPago(sock, jid, estado, 'EFECTIVO'); return; }
        await sock.sendMessage(jid, { text: `Escribe *1* para Yape o *2* para efectivo 👇` });
        return;
      }
    } catch(e) { console.log('Error:', e.message); }
  });
}
start();
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Servidor webhook en', PORT));
setInterval(()=>{}, 10000);
