const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion, Browsers, decryptPollVote } = require('@whiskeysockets/baileys');
const pino = require('pino');
const express = require('express');
const crypto = require('crypto');
const app = express();
app.use(express.json());
const PRECIO_POR_PERSONA = 10;
const NOMBRE_EVENTO = 'Campamento';
const NUMERO_TESORERO = '59163604338@s.whatsapp.net';
const ID_GRUPO_IGLESIA = 'PON_AQUI_EL_ID_DEL_GRUPO';
let lista = [];
let estados = {};
let encuestas = {};
let codigoCounter = 1001;
let MI_JID = '';
function textoLista() {
  if(lista.length === 0) return `📋 LISTA ${NOMBRE_EVENTO.toUpperCase()} - ACTUALIZADA\n\nTodavía nadie se anotó. Escribe *quiero pagar* para anotarte.`;
  let txt = `📋 LISTA ${NOMBRE_EVENTO.toUpperCase()} - ACTUALIZADA\n\n`;
  let totalRecaudado = 0;
  let totalPendiente = 0;
  lista.forEach((item) => {
    let emoji = '⏳';
    if(item.estado === 'PAGADO') emoji = '✅';
    if(item.estado === 'EFECTIVO_PENDIENTE') emoji = '💵';
    if(item.estado === 'PAGANDO') emoji = '⏳';
    let estadoTxt = item.estado === 'PAGADO' ? 'Pagado' : item.estado === 'PAGANDO' ? 'Pagando...' : 'En efectivo, esperando';
    if(item.estado === 'PAGADO') estadoTxt = item.metodo === 'EFECTIVO' ? 'Pagado en efectivo' : 'Pagado';
    item.nombres.forEach(n => { txt += `${emoji} ${n} - ${estadoTxt}\n`; });
    if(item.estado === 'PAGADO') totalRecaudado += item.total;
    else totalPendiente += item.total;
  });
  txt += `\nTotal recaudado: ${totalRecaudado} Bs\nTotal pendiente: ${totalPendiente} Bs`;
  return txt;
}
async function mandarListaAlGrupo(sock) {
  try {
    if(ID_GRUPO_IGLESIA === 'PON_AQUI_EL_ID_DEL_GRUPO') return;
    await sock.sendMessage(ID_GRUPO_IGLESIA, { text: textoLista() });
  } catch(e) { console.log('Error lista:', e.message); }
}
function generarQR(total, codigo) {
  const textoQR = `PAGO-${NOMBRE_EVENTO}-${codigo}-${total}Bs`;
  const linkQR = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(textoQR)}`;
  return { textoQR, linkQR };
}
async function mandarEncuestaCantidad(sock, jid) {
  const miLlave = crypto.randomBytes(32);
  const enviado = await sock.sendMessage(jid, { poll: { name: '¿Para cuántas personas vas a pagar?', values: ['1 persona', '2 personas', '3 personas', '4 personas', '5 personas', '6 personas', '7 personas', '8 personas', '9 personas', '10 personas'], selectableCount: 1, pollEncKey: miLlave } });
  encuestas[enviado.key.id] = { jid: jid, tipo: 'CANTIDAD', encKey: miLlave };
  console.log('Encuesta CANTIDAD creada CON MI LLAVE, id:', enviado.key.id);
}
async function mandarEncuestaMetodo(sock, jid) {
  const miLlave = crypto.randomBytes(32);
  const enviado = await sock.sendMessage(jid, { poll: { name: '¿Cómo vas a pagar?', values: ['Por QR 📱', 'En efectivo 💵'], selectableCount: 1, pollEncKey: miLlave } });
  encuestas[enviado.key.id] = { jid: jid, tipo: 'METODO', encKey: miLlave };
  console.log('Encuesta METODO creada CON MI LLAVE, id:', enviado.key.id);
}
async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth-iglesia');
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ logger: pino({level:'silent'}), auth: state, printQRInTerminal: false, syncFullHistory: false, version, browser: Browsers.macOS('Chrome') });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', (u) => {
    if(u.connection === 'open') { console.log('BOT IGLESIA CONECTADO!'); MI_JID = sock.user?.id || ''; console.log('MI JID:', MI_JID); }
    if(u.connection === 'close') setTimeout(start, 8000);
  });
  if(!state.creds.registered) {
    const numeroBot = process.env.BOT_NUMBER;
    setTimeout(async () => {
      try { const code = await sock.requestPairingCode(numeroBot); console.log('TU CODIGO ES: ' + code); } catch(e) { console.log('ERROR PIDIENDO CODIGO: ' + e.message); }
    }, 5000);
  }
  app.post('/webhook-pago', async (req, res) => {
    try {
      const { codigo } = req.body;
      const item = lista.find(x => x.codigo == codigo);
      if(!item) return res.json({ok:false});
      item.estado = 'PAGADO';
      await sock.sendMessage(item.pagadorJid, { text: `✅ Pago realizado! ${item.nombres.join(', ')} ya están inscritos en ${NOMBRE_EVENTO}.\nTotal: ${item.total} Bs. ¡Nos vemos ahí! 🙏` });
      await mandarListaAlGrupo(sock);
      res.json({ok:true});
    } catch(e) { res.json({ok:false}); }
  });

  async function procesarVoto(jid, pollUpdateMsg, pollId, voterJid) {
    try {
      let info = encuestas[pollId];
      if(!info) { const vals = Object.values(encuestas); info = vals.find(v => v.jid === jid); }
      if(!info || !info.encKey) { console.log('No tengo llave'); return; }
      let opcion = '';
      try {
        // LLAMADA EXACTA SEGUN CODIGO DE BAILEYS
        const dec = decryptPollVote(pollUpdateMsg.vote, { pollCreatorJid: MI_JID, pollMsgId: pollId, pollEncKey: info.encKey, voterJid: voterJid || jid });
        console.log('DECRYPT OK:', JSON.stringify(dec));
        // dec.selectedOptions son hashes, hay que convertir hash a texto
        const hashes = dec?.selectedOptions || [];
        const opcionesPosibles = info.tipo === 'CANTIDAD' ? ['1 persona','2 personas','3 personas','4 personas','5 personas','6 personas','7 personas','8 personas','9 personas','10 personas'] : ['Por QR 📱','En efectivo 💵'];
        for(let h of hashes) {
          const hStr = Buffer.isBuffer(h) ? h.toString('base64') : h;
          for(let op of opcionesPosibles) {
            const hashOp = crypto.createHash('sha256').update(op).digest('base64');
            const hashOpHex = crypto.createHash('sha256').update(op).digest('hex');
            if(hStr === hashOp || hStr === hashOpHex || hStr === op) { opcion = op; break; }
          }
          if(opcion) break;
          // Si no es hash, puede ser texto directo
          if(typeof h === 'string' && h.length < 20) opcion = h;
        }
        // Si dec trae texto directo
        if(!opcion && dec?.selectedOptions?.[0] && typeof dec.selectedOptions[0] === 'string' && dec.selectedOptions[0].length < 20) opcion = dec.selectedOptions[0];
      } catch(e) { console.log('Error decrypt:', e.message); }
      console.log('OPCION FINAL:', opcion);
      const estado = estados[jid];
      if(!estado || !opcion) return;
      if(estado.paso === 'CANTIDAD') {
        const cant = parseInt(opcion);
        if(cant >= 1 && cant <= 10) {
          estado.cantidad = cant;
          estado.paso = 'NOMBRES';
          await sock.sendMessage(jid, { text: `Perfecto, son ${cant} personas = ${cant * PRECIO_POR_PERSONA} Bs.\n\nAhora pásame los nombres, separados por coma.\nEj: Juan, Maria, Pedro` });
        }
      } else if(estado.paso === 'METODO') {
        if(opcion.toLowerCase().includes('qr')) await procesarPago(sock, jid, estado, 'QR');
        else if(opcion.toLowerCase().includes('efectivo')) await procesarPago(sock, jid, estado, 'EFECTIVO');
      }
    } catch(e) { console.log('Error procesarVoto:', e.message); }
  }

  sock.ev.on('messages.update', async (updates) => {
    try {
      for(let up of updates) {
        if(!up.update.pollUpdates) continue;
        for(let pu of up.update.pollUpdates) {
          const pollId = pu.pollUpdateMessageKey?.id || up.key.id;
          let jid = up.key.remoteJidAlt || up.key.remoteJid;
          let voter = up.key.participantAlt || up.key.participant || jid;
          let estadoJid = jid;
          if(!estados[estadoJid]) { const keys = Object.keys(estados); if(keys.length === 1) estadoJid = keys[0]; }
          await procesarVoto(estadoJid, pu.pollUpdateMessage, pollId, voter);
        }
      }
    } catch(e) { console.log('Error poll update:', e.message); }
  });

  sock.ev.on('messages.upsert', async ({messages}) => {
    try {
      for(let m of messages) {
        if(m.message?.pollUpdateMessage) {
          const pollId = m.message.pollUpdateMessage.pollCreationMessageKey?.id || '';
          let jid = m.key.remoteJidAlt || m.key.remoteJid;
          let voter = m.key.participantAlt || m.key.participant || jid;
          let estadoJid = jid;
          if(!estados[estadoJid]) { const keys = Object.keys(estados); if(keys.length === 1) estadoJid = keys[0]; }
          await procesarVoto(estadoJid, m.message.pollUpdateMessage, pollId, voter);
          continue;
        }
      }
    } catch(e) { console.log('Error upsert poll:', e.message); }
  });

  async function procesarPago(sock, jid, estado, metodo) {
    const total = estado.cantidad * PRECIO_POR_PERSONA;
    const codigo = codigoCounter++;
    const item = { nombres: estado.nombres, pagadorJid: jid, pagadorNombre: estado.nombrePagador, cantidad: estado.cantidad, total: total, metodo: metodo, estado: metodo === 'QR' ? 'PAGANDO' : 'EFECTIVO_PENDIENTE', codigo: codigo };
    lista.push(item);
    delete estados[jid];
    if(metodo === 'QR') {
      const qr = generarQR(total, codigo);
      await sock.sendMessage(jid, { image: { url: qr.linkQR }, caption: `Aquí está tu QR para pagar ${total} Bs (${estado.cantidad} personas x ${PRECIO_POR_PERSONA} Bs)\n\nNombres: ${estado.nombres.join(', ')}\nCódigo: ${codigo}\n\nCuando pagues, te confirmo solo y te pongo en la lista como Pagado ✅` });
      await sock.sendMessage(NUMERO_TESORERO, { text: `🔔 ${estado.nombrePagador} generó QR de ${total} Bs, código ${codigo}. Cuando pague, se confirma solo.` });
    } else {
      await sock.sendMessage(jid, { text: `Listo, quedaste anotado como pago en efectivo 💵\nTotal: ${total} Bs\n\nCuando le des el efectivo al tesorero, él lo confirma y te pongo como Pagado ✅` });
      await sock.sendMessage(NUMERO_TESORERO, { text: `💵 ${estado.nombrePagador} dice que pagó ${total} Bs en efectivo.\nNombres: ${estado.nombres.join(', ')}\nCódigo: ${codigo}\n\n¿Lo confirmas?\nResponde *!confirmar ${codigo}* para confirmar.` });
    }
    await mandarListaAlGrupo(sock);
  }
  sock.ev.on('messages.upsert', async ({messages}) => {
    try {
      const m = messages[0];
      if(!m.message || m.key.fromMe) return;
      if(m.message.pollUpdateMessage) return;
      let texto = (m.message.conversation || m.message.extendedTextMessage?.text || '').trim();
      if(m.message.extendedTextMessage?.text) texto = m.message.extendedTextMessage.text.trim();
      let t = texto.toLowerCase().trim();
      const jid = m.key.remoteJid;
      const esGrupo = jid.endsWith('@g.us');
      const nombre = m.pushName || 'Usuario';
      if(esGrupo && t === '!id') { await sock.sendMessage(jid, { text: `ID de este grupo:\n${jid}` }); return; }
      if(esGrupo && t.includes('quiero pagar')) {
        const jidPrivado = m.key.participantAlt || m.key.participant;
        if(jidPrivado) {
          await sock.sendMessage(jid, { text: `@${nombre} te hablé en privado para tu pago 🙏`, mentions: [jidPrivado] });
          await sock.sendMessage(jidPrivado, { text: `Hola ${nombre} 👋 ¡Vamos a anotarte para ${NOMBRE_EVENTO}!\n\nPrecio: ${PRECIO_POR_PERSONA} Bs por persona.` });
          estados[jidPrivado] = { paso: 'CANTIDAD', nombrePagador: nombre };
          await mandarEncuestaCantidad(sock, jidPrivado);
        }
        return;
      }
      if(esGrupo) return;
      if(texto.startsWith('!confirmar')) {
        const codigo = texto.split(' ')[1];
        const item = lista.find(x => x.codigo == codigo);
        if(item) {
          item.estado = 'PAGADO';
          await sock.sendMessage(item.pagadorJid, { text: `✅ Pago en efectivo confirmado! ${item.nombres.join(', ')} ya están inscritos en ${NOMBRE_EVENTO}.` });
          await sock.sendMessage(jid, { text: `✅ Confirmado ${codigo}. Lista actualizada.` });
          await mandarListaAlGrupo(sock);
        }
        return;
      }
      if(texto.startsWith('!pagoqr')) {
        const codigo = texto.split(' ')[1];
        const item = lista.find(x => x.codigo == codigo);
        if(item) { item.estado = 'PAGADO'; await sock.sendMessage(item.pagadorJid, { text: `✅ Pago realizado! Ya están inscritos.` }); await mandarListaAlGrupo(sock); }
        return;
      }
      if(t === '!lista') { await sock.sendMessage(jid, { text: textoLista() }); return; }
      const estado = estados[jid];
      if(!estado) {
        if(t === 'quiero pagar' || t === 'pagar' || t === 'hola') {
          estados[jid] = { paso: 'CANTIDAD', nombrePagador: nombre };
          await sock.sendMessage(jid, { text: `Hola ${nombre} 👋 ¡Vamos a anotarte para ${NOMBRE_EVENTO}!\n\nPrecio: ${PRECIO_POR_PERSONA} Bs por persona.` });
          await mandarEncuestaCantidad(sock, jid);
        }
        return;
      }
      if(estado.paso === 'CANTIDAD' && ['1','2','3','4','5','6','7','8','9','10'].includes(t)) {
        estado.cantidad = parseInt(t);
        estado.paso = 'NOMBRES';
        await sock.sendMessage(jid, { text: `Perfecto, son ${estado.cantidad} personas = ${estado.cantidad * PRECIO_POR_PERSONA} Bs.\n\nPásame los nombres, separados por coma.\nEj: Juan, Maria, Pedro` });
        return;
      }
      if(estado.paso === 'NOMBRES') {
        const nombres = texto.split(',').map(s => s.trim()).filter(Boolean);
        if(nombres.length === 0) return;
        estado.nombres = nombres;
        estado.paso = 'METODO';
        await mandarEncuestaMetodo(sock, jid);
        return;
      }
      if(estado.paso === 'METODO') {
        if(t === 'qr' || t === '1') await procesarPago(sock, jid, estado, 'QR');
        else if(t === 'efectivo' || t === '2') await procesarPago(sock, jid, estado, 'EFECTIVO');
        return;
      }
    } catch(e) { console.log('Error:', e.message); }
  });
}
start();
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Servidor webhook en', PORT));
setInterval(()=>{}, 10000);
