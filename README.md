# Claude Explain — Chrome Extension

Highlight any word, phrase, or concept on a webpage and get a simple explanation from Claude.

## Setup

1. **Get an API key**
   Go to https://console.anthropic.com, sign in, and create an API key (Settings → API Keys).
   Note: API usage is billed separately from any Claude.ai subscription — Haiku calls for this
   are very cheap (fractions of a cent per explanation).

2. **Load the extension in Chrome**
   - Open `chrome://extensions`
   - Turn on **Developer mode** (top right toggle)
   - Click **Load unpacked**
   - Select this folder (`claude-explain-extension`)

3. **Add your API key**
   - Click the extension icon in the Chrome toolbar
   - Paste your API key, pick a model (Haiku is default and fastest/cheapest), click **Save**

## How to use

- On any webpage, select a word or short phrase you don't understand
- A small **Explain ✨** button appears near your selection — click it
- A card pops up with a short, plain-language explanation
- Click the **×** to close it

## Notes / limitations

- Works best on selections under ~300 characters (single words, terms, short phrases work great).
- Your API key is stored in Chrome's synced storage (`chrome.storage.sync`) and is sent directly
  from your browser to Anthropic's API — no separate backend server is involved.
- Some sites with very strict Content Security Policies may block the popup UI from appearing;
  this is rare but possible.
- If you see "Invalid API key," re-check it was pasted fully into the popup and saved.

## Files

- `manifest.json` — extension configuration (Manifest V3)
- `content.js` / `content.css` — the in-page selection button and result card
- `background.js` — makes the actual call to the Anthropic API
- `popup.html` / `popup.js` — settings UI for your API key and model choice
