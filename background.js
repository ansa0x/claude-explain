// background.js
// Handles the actual call to the Anthropic API so the content script
// doesn't need direct network permissions beyond messaging.

const DEFAULT_MODEL = "claude-haiku-4-5-20251001";

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "EXPLAIN_REQUEST") return;

  (async () => {
    try {
      const { apiKey, model } = await chrome.storage.sync.get(["apiKey", "model"]);

      if (!apiKey) {
        sendResponse({
          ok: false,
          error: "No API key set. Click the extension icon and paste your Anthropic API key."
        });
        return;
      }

      const selectedModel = model || DEFAULT_MODEL;
      const { text, context } = message.payload;

      const systemPrompt =
        "You explain a highlighted word, phrase, or concept from a webpage as simply as possible, " +
        "like explaining to a curious friend with no background in the topic. " +
        "Use short sentences and everyday words. Avoid jargon; if a technical term is unavoidable, " +
        "define it immediately in plain language. " +
        "Structure your reply as exactly two short parts, with no headers or markdown: " +
        "(1) a 1-2 sentence plain explanation, then (2) one short concrete, relatable example " +
        "starting with 'For example,'. " +
        "No preamble like 'This refers to' or 'This is a term for'. Just explain it directly.";

      const userPrompt = context
        ? `Explain this in simple terms: "${text}"\n\nIt appeared in this context on the page: "${context}"`
        : `Explain this in simple terms: "${text}"`;

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: JSON.stringify({
          model: selectedModel,
          max_tokens: 300,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }]
        })
      });

      if (!response.ok) {
        const errBody = await response.text();
        let friendly = `Request failed (${response.status}).`;
        if (response.status === 401) friendly = "Invalid API key. Check it in the extension popup.";
        if (response.status === 429) friendly = "Rate limited. Wait a moment and try again.";
        sendResponse({ ok: false, error: friendly, detail: errBody });
        return;
      }

      const data = await response.json();
      const textBlock = data.content?.find((b) => b.type === "text");
      sendResponse({ ok: true, text: textBlock?.text?.trim() || "No explanation returned." });
    } catch (err) {
      sendResponse({ ok: false, error: "Network or extension error: " + err.message });
    }
  })();

  // Required to keep the message channel open for the async response above.
  return true;
});
