const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const path = require('path');
const fs = require('fs');

const SESSION_DIR = path.join(__dirname, '../session');

if (!fs.existsSync(SESSION_DIR)) {
  fs.mkdirSync(SESSION_DIR, { recursive: true });
}

let sock = null;
let isConnected = false;

async function connectToWhatsApp() {
  try {
    const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);

    sock = makeWASocket({
      auth: state,
      printQRInTerminal: true,
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
      const { connection, lastDisconnect } = update;

      if (connection === 'close') {
        isConnected = false;
        const error = lastDisconnect?.error;
        const statusCode = error ? new Boom(error).output?.statusCode : undefined;
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

        console.log('Connection closed. Status:', statusCode, '— Reconnecting:', shouldReconnect);
        if (shouldReconnect) {
          setTimeout(connectToWhatsApp, 3000);
        }
      } else if (connection === 'open') {
        isConnected = true;
        console.log('WhatsApp connected!');
      }
    });
  } catch (err) {
    console.error('Failed to initialize WhatsApp connection:', err);
    console.log('Retrying in 5 seconds...');
    setTimeout(connectToWhatsApp, 5000);
  }
}

function getSocket() {
  return sock;
}

function getConnectionStatus() {
  return isConnected;
}

module.exports = { connectToWhatsApp, getSocket, getConnectionStatus };
