require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fetch = require('node-fetch');
const path = require('path');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } });

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/identify', async (req, res) => {
  const { text, imageBase64, imageMime } = req.body;

  if (!text && !imageBase64) {
    return res.status(400).json({ error: 'Provide at least a text description or image.' });
  }

  const GEMINI_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY not set in .env file.' });
  }

  const prompt = `You are an expert object identification assistant. Analyze the ${imageBase64 ? 'image' : ''}${imageBase64 && text ? ' and ' : ''}${text ? 'text description' : ''} and identify the object.

${text ? `User description: "${text}"` : ''}

Respond ONLY with a valid JSON object (no markdown, no backticks, no extra text) with this exact structure:
{
  "name": "Object Name",
  "confidence": "high|medium|low",
  "description": "2-3 sentence clear beginner-friendly description of what this object is.",
  "uses": ["use 1", "use 2", "use 3", "use 4"],
  "howToUse": ["Step 1 instruction", "Step 2 instruction", "Step 3 instruction", "Step 4 instruction", "Step 5 instruction"],
  "safetyTips": "Any relevant safety warnings. Empty string if none.",
  "videoQueries": ["specific youtube search query 1", "specific youtube search query 2", "specific youtube search query 3"],
  "category": "tool|appliance|food|plant|animal|electronics|furniture|vehicle|clothing|other"
}

Rules:
- If image and text conflict, pick the most logical one and briefly note it in description
- Keep all instructions beginner-friendly and jargon-free
- videoQueries must be specific, e.g. "how to use a hammer safely for beginners"
- If object cannot be identified, set name to "Unknown Object", confidence to "low", and explain in description`;

  try {
    const genAI = new GoogleGenerativeAI(GEMINI_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const parts = [];

    if (imageBase64) {
      parts.push({
        inlineData: {
          mimeType: imageMime || 'image/jpeg',
          data: imageBase64,
        },
      });
    }

    parts.push({ text: prompt });

    const result = await model.generateContent(parts);
    const rawText = result.response.text();

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const match = rawText.match(/\{[\s\S]*\}/);
      if (match) parsed = JSON.parse(match[0]);
      else throw new Error('Model returned invalid JSON.');
    }

    return res.json({ success: true, data: parsed });
  } catch (err) {
    console.error('[/api/identify]', err.message);
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Missing query param q' });

  const key = process.env.GOOGLE_SEARCH_API_KEY;
  const cx  = process.env.GOOGLE_SEARCH_CX;

  if (!key || !cx) {
    return res.json({ results: [], warning: 'Google Search API not configured.' });
  }

  try {
    const url = `https://www.googleapis.com/customsearch/v1?key=${key}&cx=${cx}&q=${encodeURIComponent(q)}&num=3`;
    const resp = await fetch(url);
    const data = await resp.json();

    if (!resp.ok) {
      return res.json({ results: [], warning: data.error?.message || 'Search API error' });
    }

    const results = (data.items || []).map((item) => ({
      title: item.title,
      link: item.link,
      displayLink: item.displayLink,
      snippet: item.snippet,
    }));

    return res.json({ results });
  } catch (err) {
    console.error('[/api/search]', err.message);
    return res.json({ results: [], warning: err.message });
  }
});

app.get('/api/youtube', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Missing query param q' });

  const key = process.env.YOUTUBE_API_KEY;

  if (!key) {
    return res.json({ videos: [], warning: 'YouTube API not configured.' });
  }

  try {
    const url = `https://www.googleapis.com/youtube/v3/search?key=${key}&q=${encodeURIComponent(q)}&part=snippet&type=video&maxResults=3&relevanceLanguage=en&safeSearch=moderate`;
    const resp = await fetch(url);
    const data = await resp.json();

    if (!resp.ok) {
      return res.json({ videos: [], warning: data.error?.message || 'YouTube API error' });
    }

    const videos = (data.items || []).map((item) => ({
      id: item.id.videoId,
      title: item.snippet.title,
      channel: item.snippet.channelTitle,
      thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url || null,
      url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
    }));

    return res.json({ videos });
  } catch (err) {
    console.error('[/api/youtube]', err.message);
    return res.json({ videos: [], warning: err.message });
  }
});

app.get('/api/status', (req, res) => {
  res.json({
    gemini: !!process.env.GEMINI_API_KEY,
    googleSearch: !!(process.env.GOOGLE_SEARCH_API_KEY && process.env.GOOGLE_SEARCH_CX),
    youtube: !!process.env.YOUTUBE_API_KEY,
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n✅  ObjectLens server running at http://localhost:${PORT}`);
  console.log(`    Gemini API      : ${process.env.GEMINI_API_KEY ? '✓ configured' : '✗ missing (set GEMINI_API_KEY in .env)'}`);
  console.log(`    Google Search   : ${process.env.GOOGLE_SEARCH_API_KEY ? '✓ configured' : '✗ missing'}`);
  console.log(`    YouTube API     : ${process.env.YOUTUBE_API_KEY ? '✓ configured' : '✗ missing'}\n`);
});