const express = require('express');
const router = express.Router();
const { getSocket, getConnectionStatus } = require('../whatsapp');
const axios = require('axios');

function formatNumber(to) {
  const cleaned = to.replace(/\D/g, '');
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
  if (!checkConnection(res)) return;

  try {
    const sock = getSocket();
    await sock.sendMessage(formatNumber(to), { text: message });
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
  if (!checkConnection(res)) return;

  try {
    const sock = getSocket();
    const response = await axios.get(url, { responseType: 'arraybuffer' });
    const buffer = Buffer.from(response.data);

    await sock.sendMessage(formatNumber(to), {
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
  if (!checkConnection(res)) return;

  try {
    const sock = getSocket();
    const response = await axios.get(url, { responseType: 'arraybuffer' });
    const buffer = Buffer.from(response.data);
    const name = filename || url.split('/').pop() || 'file';

    await sock.sendMessage(formatNumber(to), {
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
