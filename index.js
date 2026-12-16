const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion, Browsers } = require('@whiskeysockets/baileys');
const pino = require('pino');
const express = require('express');
const app = express();
app.use(express.json());
const PRECIO_POR_PERSONA = 10;
const NOMBRE_EVENTO = 'Campamento';
const NUMERO_TESORERO = '59162617379@s.whatsapp.net';
const ID_GRUPO_IGLESIA = 'PON_AQUI_EL_ID_DEL_GRUPO';
let lista = [];
let estados = {};
let codigoCounter = 1001;
let intentosCodigo = 0;
let yaPidolCodigo = false;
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
async function mandarListaCantidad(sock, jid) {
  await sock.sendMessage(jid, {
    text: `¿Para cuántas personas vas a pagar?\n\nPrecio: ${PRECIO_POR_PERSONA} Bs por persona.\n\nToca *Elegir* y elige una opción 👇`,
    footer: `${NOMBRE_EVENTO} - Iglesia`,
    buttonText: 'Elegir 👇',
    sections: [{
      title: 'Cantidad de personas',
      rows: [
        { title: '1 persona', description: '10 Bs', rowId: 'cant_1' },
        { title: '2 personas', description: '20 Bs', rowId: 'cant_2' },
        { title: '3 personas', description: '30 Bs', rowId: 'cant_3' },
        { title: '4 personas', description: '40 Bs', rowId: 'cant_4' },
        { title: '5 personas', description: '50 Bs', rowId: 'cant_5' },
        { title: '6 personas', description: '60 Bs', rowId: 'cant_6' },
        { title: '7 personas', description: '70 Bs', rowId: 'cant_7' },
        { title: '8 personas', description: '80 Bs', rowId: 'cant_8' },
        { title: '9 personas', description: '90 Bs', rowId: 'cant_9' },
        { title: '10 personas', description: '100 Bs', rowId: 'cant_10' }
      ]
    }]
  });
  console.log('Lista CANTIDAD enviada');
}
async function mandarBotonesMetodo(sock, jid) {
  await sock.sendMessage(jid, {
    text: '¿Cómo vas a pagar?',
    footer: `${NOMBRE_EVENTO} - Iglesia`,
    buttons: [
      { buttonId: 'metodo_qr', buttonText: { displayText: 'Por QR 📱' }, type: 1 },
      { buttonId: 'metodo_efectivo', buttonText: { displayText: 'En efectivo 💵' }, type: 1 }
    ],
    headerType: 1
  });
  console.log('Botones METODO enviados');
}
async function start() {
  const { state, saveCreds } = await useMultiFileAuthState('auth-iglesia-636');
  const eraRegistradoAlInicio = !!state.creds.registered;
  console.log('Era registrado al inicio?', eraRegistradoAlInicio, 'Intentos codigo:', intentosCodigo);
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ logger: pino({level:'silent'}), auth: state, printQRInTerminal: false, syncFullHistory: false, version, browser: Browsers.macOS('Chrome') });
  sock.ev.on('creds.update', saveCreds);
  sock.ev.on('connection.update', (u) => {
    if(u.connection === 'open') { console.log('BOT IGLESIA CONECTADO!'); console.log('MI JID:', sock.user?.id); intentosCodigo = 0; yaPidolCodigo = false; }
    if(u.connection === 'close') {
      console.log('Conexion cerrada...');
      if(!eraRegistradoAlInicio) {
        if(intentosCodigo < 2) {
          console.log('Reintento en 30 seg, intento', intentosCodigo + 1, 'de 2 - para no bloquearte');
          setTimeout(start, 30000);
        } else {
          console.log('Ya intente 2 veces, ME DETENGO para no bloquearte. Haz Redeploy manual para intentar de nuevo.');
        }
      } else {
        console.log('Ya estaba vinculado, reinicio en 8 seg');
        setTimeout(start, 8000);
      }
    }
  });
  if(!eraRegistradoAlInicio && !yaPidolCodigo && intentosCodigo < 2) {
    yaPidolCodigo = true;
    const numeroBot = process.env.BOT_NUMBER;
    console.log('Pidiendo codigo para:', numeroBot);
    setTimeout(async () => {
      try { intentosCodigo++; const code = await sock.requestPairingCode(numeroBot); console.log('TU CODIGO ES: ' + code); } catch(e) { console.log('ERROR PIDIENDO CODIGO: ' + e.message); }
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
      const botonId = m.message.buttonsResponseMessage?.selectedButtonId || '';
      const listaId = m.message.listResponseMessage?.selectedRowId || m.message.listResponseMessage?.singleSelectReply?.selectedRowId || '';
      const textoBoton = m.message.buttonsResponseMessage?.selectedDisplayText || m.message.listResponseMessage?.title || '';
      let texto = (m.message.conversation || m.message.extendedTextMessage?.text || '').trim();
      if(m.message.extendedTextMessage?.text) texto = m.message.extendedTextMessage.text.trim();
      let t = texto.toLowerCase().trim();
      const jid = m.key.remoteJid;
      const esGrupo = jid.endsWith('@g.us');
      const nombre = m.pushName || 'Usuario';
      console.log('Mensaje recibido: boton=', botonId, 'lista=', listaId, 'texto=', textoBoton || texto);
      if(esGrupo && t === '!id') { await sock.sendMessage(jid, { text: `ID de este grupo:\n${jid}` }); return; }
      if(esGrupo && t.includes('quiero pagar')) {
        const jidPrivado = m.key.participantAlt || m.key.participant;
        if(jidPrivado) {
          await sock.sendMessage(jid, { text: `@${nombre} te hablé en privado para tu pago 🙏`, mentions: [jidPrivado] });
          await sock.sendMessage(jidPrivado, { text: `Hola ${nombre} 👋 ¡Vamos a anotarte para ${NOMBRE_EVENTO}!` });
          estados[jidPrivado] = { paso: 'CANTIDAD', nombrePagador: nombre };
          await mandarListaCantidad(sock, jidPrivado);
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
          await sock.sendMessage(jid, { text: `Hola ${nombre} 👋 ¡Vamos a anotarte para ${NOMBRE_EVENTO}!` });
          await mandarListaCantidad(sock, jid);
        }
        return;
      }
      if(estado.paso === 'CANTIDAD') {
        let cant = 0;
        if(listaId.startsWith('cant_')) cant = parseInt(listaId.replace('cant_', ''));
        else if(['1','2','3','4','5','6','7','8','9','10'].includes(t)) cant = parseInt(t);
        else if(textoBoton.includes('persona')) cant = parseInt(textoBoton);
        if(cant >= 1 && cant <= 10) {
          estado.cantidad = cant;
          estado.paso = 'NOMBRES';
          await sock.sendMessage(jid, { text: `Perfecto, son ${cant} personas = ${cant * PRECIO_POR_PERSONA} Bs.\n\nAhora pásame los nombres, separados por coma.\nEj: Juan, Maria, Pedro` });
          return;
        }
      }
      if(estado.paso === 'NOMBRES') {
        if(botonId || listaId) return;
        const nombres = texto.split(',').map(s => s.trim()).filter(Boolean);
        if(nombres.length === 0) return;
        estado.nombres = nombres;
        estado.paso = 'METODO';
        await mandarBotonesMetodo(sock, jid);
        return;
      }
      if(estado.paso === 'METODO') {
        if(botonId === 'metodo_qr' || t === '1' || t === 'qr' || textoBoton.toLowerCase().includes('qr')) { await procesarPago(sock, jid, estado, 'QR'); return; }
        if(botonId === 'metodo_efectivo' || t === '2' || t === 'efectivo' || textoBoton.toLowerCase().includes('efectivo')) { await procesarPago(sock, jid, estado, 'EFECTIVO'); return; }
      }
    } catch(e) { console.log('Error:', e.message); }
  });
}
start();
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Servidor webhook en', PORT));
setInterval(()=>{}, 10000);
