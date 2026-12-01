
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PI_API_URL = 'https://api.minepi.com/v2/payments';
const PI_API_KEY = process.env.PI_API_KEY;

app.get('/', (req, res) => {
  res.send('Pioneer 11 Backend API is running!');
});

// 1. Payment Approve Route
app.post('/approve', async (req, res) => {
  const { paymentId } = req.body;
  try {
    const response = await fetch(`${PI_API_URL}/${paymentId}/approve`, {
      method: 'POST',
      headers: {
        'Authorization': `Key ${PI_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Payment Complete Route
app.post('/complete', async (req, res) => {
  const { paymentId, txid } = req.body;
  try {
    const response = await fetch(`${PI_API_URL}/${paymentId}/complete`, {
      method: 'POST',
      headers: {
        'Authorization': `Key ${PI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ txid })
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

