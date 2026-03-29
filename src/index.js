require('dotenv').config();
const express = require('express');
const requireApiKey = require('./middleware/auth');
const { connectToWhatsApp } = require('./whatsapp');
const statusRouter = require('./routes/status');

const app = express();
app.use(express.json());
app.use(requireApiKey);
app.use(statusRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Bot API running on port ${PORT}`);
  connectToWhatsApp();
});
