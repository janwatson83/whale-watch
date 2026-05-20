const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3001;
const BSC_KEY = process.env.BSC_API_KEY || 'QKCSXFQXUC84NK9KGTP38X4MEQ27ZTU22E';

app.use(cors());
app.use(express.json());

async function bscFetch(params) {
  const url = `https://api.bscscan.com/api?${params}&apikey=${BSC_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`BscScan error: ${res.status}`);
  return res.json();
}

// GET /token/:address — returns tokeninfo + top 25 holders + supply
app.get('/token/:address', async (req, res) => {
  const { address } = req.params;
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
    return res.status(400).json({ error: 'Invalid address' });
  }
  try {
    const [tokenInfo, holders, supply] = await Promise.all([
      bscFetch(`module=token&action=tokeninfo&contractaddress=${address}`),
      bscFetch(`module=token&action=tokenholderlist&contractaddress=${address}&page=1&offset=25`),
      bscFetch(`module=stats&action=tokensupply&contractaddress=${address}`)
    ]);
    res.json({
      tokeninfo: tokenInfo.status === '1' ? tokenInfo.result : null,
      holders:   holders.status   === '1' ? holders.result   : [],
      supply:    supply.status    === '1' ? supply.result     : null
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /health
app.get('/health', (_, res) => res.json({ ok: true }));

app.listen(PORT, () => console.log(`Whale scanner proxy running on port ${PORT}`));
