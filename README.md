# ObjectLens 🔭

> AI-powered object identifier — upload an image or describe an object to get instant information, web sources, and YouTube tutorials.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js + Express |
| AI Identification | Anthropic Claude API (vision + text) |
| Web Info | Google Custom Search API |
| Videos | YouTube Data API v3 |
| Frontend | Vanilla HTML/CSS/JS (served by Express) |

---

## Project Structure

```
objectlens/
├── server.js          ← Express backend + all API proxy routes
├── public/
│   └── index.html     ← Full frontend (single page app)
├── .env               ← Your API keys (create from .env.example)
├── .env.example       ← Template
└── package.json
```

---

## Setup Instructions

### 1. Install dependencies

```bash
npm install
```

### 2. Get your free API keys

#### A) Anthropic API Key (Claude AI)
1. Sign up at https://console.anthropic.com
2. Go to **API Keys** → Create new key
3. Free credits on signup; pay-as-you-go after

#### B) Google Custom Search API + CX
1. Go to https://console.cloud.google.com
2. Create a new project
3. Enable **"Custom Search JSON API"**
4. Go to **Credentials** → Create API Key → copy it
5. Go to https://programmablesearchengine.google.com
6. Click **"Add"** → Name it anything → Select **"Search the entire web"**
7. Copy the **Search engine ID (cx)**
- **Free tier:** 100 queries/day

#### C) YouTube Data API v3
1. Same Google Cloud project from step B
2. Enable **"YouTube Data API v3"**
3. Use the same API key from step B (or create a new one)
- **Free tier:** 10,000 units/day (~100 searches)

### 3. Create your .env file

```bash
cp .env.example .env
```

Edit `.env` and fill in your keys:

```env
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_SEARCH_API_KEY=AIza...
GOOGLE_SEARCH_CX=1234567890abc
YOUTUBE_API_KEY=AIza...
PORT=3000
```

### 4. Start the server

```bash
npm start
```

Open your browser at: **http://localhost:3000**

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/identify` | Identify object using Claude (image + text) |
| `GET` | `/api/search?q=...` | Google Custom Search |
| `GET` | `/api/youtube?q=...` | YouTube video search |
| `GET` | `/api/status` | Check which APIs are configured |

### POST /api/identify — Request body

```json
{
  "text": "optional text description",
  "imageBase64": "base64 encoded image data (no data:// prefix)",
  "imageMime": "image/jpeg"
}
```

### POST /api/identify — Response

```json
{
  "success": true,
  "data": {
    "name": "Claw Hammer",
    "confidence": "high",
    "description": "A claw hammer is a hand tool...",
    "uses": ["Driving nails", "Pulling nails", "Light demolition"],
    "howToUse": ["Grip the handle firmly...", "..."],
    "safetyTips": "Always wear safety glasses...",
    "videoQueries": ["how to use a hammer for beginners", "..."],
    "category": "tool"
  }
}
```

---

## Features

- 📸 **Drag-and-drop** image upload
- 🤖 **Claude Vision** — analyzes both image and text together
- 🌐 **Google Custom Search** — real web sources linked inline
- 🎥 **YouTube API** — actual video thumbnails with direct links
- ⚠️ **Safety tips** when relevant
- 🟢 **API status indicators** in the header
- 📱 **Responsive** — works on mobile
- 🔄 **Graceful fallbacks** — if Google/YouTube not configured, shows search links

---

## Troubleshooting

| Problem | Solution |
|---|---|
| `ANTHROPIC_API_KEY not set` | Add key to `.env` and restart server |
| `Failed to fetch` | Make sure the server is running (`npm start`) |
| Google Search returns no results | Check your CX ID and API key in `.env` |
| YouTube returns no videos | Verify YouTube Data API v3 is enabled in Google Cloud |
| Port already in use | Change `PORT=3001` in `.env` |
