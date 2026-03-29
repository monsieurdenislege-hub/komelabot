const crypto = require('crypto');

function requireApiKey(req, res, next) {
  const validKey = process.env.API_KEY;

  if (!validKey) {
    console.error('FATAL: API_KEY environment variable is not set');
    return res.status(500).json({ error: 'Server misconfiguration' });
  }

  const key = req.headers['x-api-key'];

  if (!key) {
    return res.status(401).json({ error: 'Unauthorized: missing API key' });
  }

  try {
    const keyBuf = Buffer.from(key);
    const validBuf = Buffer.from(validKey);

    if (keyBuf.length !== validBuf.length || !crypto.timingSafeEqual(keyBuf, validBuf)) {
      return res.status(401).json({ error: 'Unauthorized: invalid API key' });
    }
  } catch {
    return res.status(401).json({ error: 'Unauthorized: invalid API key' });
  }

  next();
}

module.exports = requireApiKey;
