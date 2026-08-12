// content.js
// Detects text selection on the page, shows a small "Explain" button near it,
// and on click, sends the selection to the background script and displays
// the returned explanation in a floating card.

(() => {
  let explainBtn = null;
  let resultCard = null;
  let lastSelectionText = "";
  let lastSelectionContext = "";

  function removeExplainBtn() {
    explainBtn?.remove();
    explainBtn = null;
  }

  function removeResultCard() {
    resultCard?.remove();
    resultCard = null;
  }

  function getSurroundingContext(selection) {
    try {
      const node = selection.anchorNode;
      const container = node?.parentElement?.closest("p, li, td, blockquote, div, span") || node?.parentElement;
      const text = container?.innerText || container?.textContent || "";
      return text.slice(0, 500);
    } catch {
      return "";
    }
  }

  function showExplainButton(x, y) {
    removeExplainBtn();
    explainBtn = document.createElement("button");
    explainBtn.className = "claude-explain-btn";
    explainBtn.textContent = "Explain ✨";
    explainBtn.style.left = `${x}px`;
    explainBtn.style.top = `${y}px`;
    explainBtn.addEventListener("mousedown", (e) => {
      // mousedown (not click) so it fires before selection is cleared
      e.preventDefault();
      e.stopPropagation();
      requestExplanation(x, y);
    });
    document.body.appendChild(explainBtn);
  }

  function showLoadingCard(x, y) {
    removeResultCard();
    resultCard = document.createElement("div");
    resultCard.className = "claude-explain-card";
    resultCard.style.left = `${x}px`;
    resultCard.style.top = `${y}px`;
    resultCard.innerHTML = `
      <div class="claude-explain-header">
        <span>Claude Explain</span>
        <button class="claude-explain-close" title="Close">×</button>
      </div>
      <div class="claude-explain-body claude-explain-loading">Thinking…</div>
    `;
    resultCard.querySelector(".claude-explain-close").addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      removeResultCard();
    });
    document.body.appendChild(resultCard);
  }

  function updateCard(content, isError) {
    if (!resultCard) return;
    const body = resultCard.querySelector(".claude-explain-body");
    body.classList.remove("claude-explain-loading");
    if (isError) body.classList.add("claude-explain-error");
    body.textContent = content;
  }

  function requestExplanation(x, y) {
    removeExplainBtn();
    showLoadingCard(x, y);

    try {
      chrome.runtime.sendMessage(
        {
          type: "EXPLAIN_REQUEST",
          payload: { text: lastSelectionText, context: lastSelectionContext }
        },
        (response) => {
          if (chrome.runtime.lastError) {
            updateCard(
              "Lost connection to the extension. Please refresh this page and try again.",
              true
            );
            return;
          }
          if (!response) {
            updateCard("No response from extension. Try reloading the page.", true);
            return;
          }
          if (!response.ok) {
            updateCard(response.error || "Something went wrong.", true);
            return;
          }
          updateCard(response.text, false);
        }
      );
    } catch (err) {
      updateCard("Lost connection to the extension. Please refresh this page and try again.", true);
    }
  }

  document.addEventListener("mouseup", (e) => {
    // Ignore clicks on our own UI
    if (e.target.closest?.(".claude-explain-btn, .claude-explain-card")) return;

    const selection = window.getSelection();
    const text = selection?.toString().trim() || "";

    if (!text || text.length < 2 || text.length > 300) {
      removeExplainBtn();
      return;
    }

    lastSelectionText = text;
    lastSelectionContext = getSurroundingContext(selection);

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const x = rect.left + window.scrollX;
    const y = rect.bottom + window.scrollY + 8;

    showExplainButton(x, y);
  });

  document.addEventListener("mousedown", (e) => {
    if (e.target.closest?.(".claude-explain-btn, .claude-explain-card")) return;
    removeExplainBtn();
    // Keep result card open until explicitly closed, unless clicking elsewhere on a fresh selection start
  });

  document.addEventListener("scroll", () => removeExplainBtn(), true);
})();
