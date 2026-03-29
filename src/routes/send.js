const express = require('express');
const router = express.Router();
const { getSocket, getConnectionStatus } = require('../whatsapp');
const axios = require('axios');

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

function isValidPublicUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;

  const hostname = parsed.hostname;
  // Bloquer localhost et IPs privées (SSRF protection)
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') return false;
  if (/^10\./.test(hostname)) return false;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(hostname)) return false;
  if (/^192\.168\./.test(hostname)) return false;
  if (/^169\.254\./.test(hostname)) return false; // link-local / cloud metadata
  return true;
}

function formatNumber(to) {
  const cleaned = to.replace(/\D/g, '');
  if (!cleaned) return null;
  return `${cleaned}@s.whatsapp.net`;
}

function checkConnection(res) {
  if (!getConnectionStatus()) {
    res.status(503).json({ error: 'WhatsApp not connected' });
    return false;
  }
  return true;
}

// POST /send/text
router.post('/send/text', async (req, res) => {
  const { to, message } = req.body;
  if (!to || !message) {
    return res.status(400).json({ error: 'Missing required fields: to, message' });
  }
  const jid = formatNumber(to);
  if (!jid) {
    return res.status(400).json({ error: 'Invalid phone number: no digits found' });
  }
  if (!checkConnection(res)) return;

  try {
    const sock = getSocket();
    await sock.sendMessage(jid, { text: message });
    res.json({ success: true });
  } catch (err) {
    console.error('Error sending text:', err);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// POST /send/audio
router.post('/send/audio', async (req, res) => {
  const { to, url } = req.body;
  if (!to || !url) {
    return res.status(400).json({ error: 'Missing required fields: to, url' });
  }
  const jid = formatNumber(to);
  if (!jid) {
    return res.status(400).json({ error: 'Invalid phone number: no digits found' });
  }
  if (!isValidPublicUrl(url)) {
    return res.status(400).json({ error: 'Invalid or disallowed URL' });
  }
  if (!checkConnection(res)) return;

  try {
    const sock = getSocket();
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      maxContentLength: MAX_FILE_SIZE,
      maxBodyLength: MAX_FILE_SIZE,
    });
    const buffer = Buffer.from(response.data);

    await sock.sendMessage(jid, {
      audio: buffer,
      mimetype: 'audio/mpeg',
      ptt: false,
    });
    res.json({ success: true });
  } catch (err) {
    console.error('Error sending audio:', err);
    res.status(500).json({ error: 'Failed to send audio' });
  }
});

// POST /send/file
router.post('/send/file', async (req, res) => {
  const { to, url, filename } = req.body;
  if (!to || !url) {
    return res.status(400).json({ error: 'Missing required fields: to, url' });
  }
  const jid = formatNumber(to);
  if (!jid) {
    return res.status(400).json({ error: 'Invalid phone number: no digits found' });
  }
  if (!isValidPublicUrl(url)) {
    return res.status(400).json({ error: 'Invalid or disallowed URL' });
  }
  if (!checkConnection(res)) return;

  try {
    const sock = getSocket();
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      maxContentLength: MAX_FILE_SIZE,
      maxBodyLength: MAX_FILE_SIZE,
    });
    const buffer = Buffer.from(response.data);
    const name = filename || url.split('/').pop() || 'file';

    await sock.sendMessage(jid, {
      document: buffer,
      fileName: name,
      mimetype: 'application/octet-stream',
    });
    res.json({ success: true });
  } catch (err) {
    console.error('Error sending file:', err);
    res.status(500).json({ error: 'Failed to send file' });
  }
});

module.exports = router;
