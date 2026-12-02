const express = require("express");
const cors = require("cors");
const axios = require("axios");
require("dotenv").config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const PI_API_KEY = process.env.PI_API_KEY || "";
const CRICKET_API_KEY = process.env.CRICKET_API_KEY || "";

// Pi Platform API Client
const piApi = axios.create({
  baseURL: "https://api.minepi.com/v2",
  timeout: 15000,
  headers: { Authorization: `Key ${PI_API_KEY}` }
});

// 1. Health Check Route
app.get("/", (req, res) => {
  res.json({ status: "online", app: "Pioneer 11 Backend", timestamp: new Date() });
});

// 2. Live Cricket Matches & Score API
app.get("/api/cricket/live", async (req, res) => {
  try {
    if (!CRICKET_API_KEY) {
      return res.json({ source: "fallback", matches: [] });
    }
    const response = await axios.get(
      `https://api.cricapi.com/v1/currentMatches?apikey=${CRICKET_API_KEY}&offset=0`
    );
    const rawMatches = response.data?.data || [];

    const formatted = rawMatches.slice(0, 8).map((m, idx) => {
      const scoreObj = m.score?.[0] || { r: 0, w: 0, o: 0 };
      const teamA = m.teamInfo?.[0]?.shortname || m.teams?.[0]?.slice(0, 6).toUpperCase() || "TMA";
      const teamB = m.teamInfo?.[1]?.shortname || m.teams?.[1]?.slice(0, 6).toUpperCase() || "TMB";
      const balls = Math.floor(scoreObj.o) * 6 + Math.round((scoreObj.o % 1) * 10);

      return {
        id: m.id || idx + 100,
        day: "TODAY",
        dayLabel: m.matchStarted && !m.matchEnded ? "TODAY • LIVE" : m.status.slice(0, 22),
        venue: m.venue || "International Stadium",
        teamA,
        teamB,
        isLive: Boolean(m.matchStarted && !m.matchEnded),
        runs: scoreObj.r || 0,
        wickets: scoreObj.w || 0,
        balls: balls || 0,
        target: scoreObj.inning || m.status,
        lastBall: m.status || "Live Match in Progress",
        batters: `${teamA} vs ${teamB} • Live Feed`
      };
    });

    res.json({ source: "cricapi", matches: formatted });
  } catch (err) {
    console.error("Cricket API Error:", err.message);
    res.json({ source: "fallback", matches: [] });
  }
});

// 3. Pi Payment: Server-Side Approval
app.post("/api/payments/approve", async (req, res) => {
  const { paymentId } = req.body;
  try {
    const response = await piApi.post(`/payments/${paymentId}/approve`);
    res.json({ approved: true, data: response.data });
  } catch (err) {
    console.error("Pi Approve Error:", err.response?.data || err.message);
    res.status(500).json({ error: "Payment approval failed" });
  }
});

// 4. Pi Payment: Server-Side Completion
app.post("/api/payments/complete", async (req, res) => {
  const { paymentId, txid } = req.body;
  try {
    const response = await piApi.post(`/payments/${paymentId}/complete`, { txid });
    res.json({ completed: true, data: response.data });
  } catch (err) {
    console.error("Pi Complete Error:", err.response?.data || err.message);
    res.status(500).json({ error: "Payment completion failed" });
  }
});

// 5. Pi Payment: Incomplete Payment Recovery
app.post("/api/payments/incomplete", async (req, res) => {
  const { payment } = req.body;
  try {
    if (payment?.identifier && payment?.transaction?.txid) {
      await piApi.post(`/payments/${payment.identifier}/complete`, {
        txid: payment.transaction.txid
      });
    }
    res.json({ handled: true });
  } catch (err) {
    res.status(500).json({ error: "Incomplete recovery failed" });
  }
});

app.listen(PORT, () => console.log(`Pioneer 11 Server running on port ${PORT}`));
