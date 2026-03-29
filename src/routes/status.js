const express = require('express');
const router = express.Router();
const { getConnectionStatus } = require('../whatsapp');

router.get('/status', (req, res) => {
  res.json({ connected: getConnectionStatus() });
});

module.exports = router;
