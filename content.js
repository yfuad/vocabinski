// content.js - Vocabinski tooltip logic
// Flow: highlight text → show tooltip → click → analyze → saved/error → reset

const TOOLTIP_ID = 'vocabinski-tooltip';
let isExtensionEnabled = true;
let isAnalyzing = false;
let pendingText = '';

// Track ALL pending timers so we can nuke them when showing a fresh tooltip
let timers = [];

function setTimer(fn, ms) {
  const id = setTimeout(() => {
    // Remove from tracked list when it fires
    timers = timers.filter(t => t !== id);
    fn();
  }, ms);
  timers.push(id);
  return id;
}

function clearAllTimers() {
  timers.forEach(id => clearTimeout(id));
  timers = [];
}

// ─── Init & messaging ──────────────────────────────────────────────────────

chrome.storage.sync.get(['disabledSites'], (result) => {
  const disabledSites = result.disabledSites || [];
  if (disabledSites.includes(window.location.hostname)) {
    isExtensionEnabled = false;
  }
});

chrome.runtime.onMessage.addListener((request) => {
  if (request.action === 'toggleExtensionState') {
    isExtensionEnabled = request.enabled;
    if (!isExtensionEnabled) hideTooltip();
  }
});

// ─── Tooltip DOM ───────────────────────────────────────────────────────────

let tooltipEl = null;
let btnEl = null;
let errEl = null;

function ensureTooltip() {
  if (tooltipEl) return;

  tooltipEl = document.createElement('div');
  tooltipEl.id = TOOLTIP_ID;
  tooltipEl.style.cssText =
    'display:none; position:absolute; z-index:2147483647; transform:translateX(-50%); pointer-events:auto;';
  tooltipEl.innerHTML = `
    <div class="vocab-btn-container">
      <button class="vocab-btn"><span class="icon">＋</span> Add to Vocabulary</button>
      <div class="vocab-error-msg" style="display:none;"></div>
    </div>`;

  (document.body || document.documentElement).appendChild(tooltipEl);
  btnEl = tooltipEl.querySelector('.vocab-btn');
  errEl = tooltipEl.querySelector('.vocab-error-msg');

  btnEl.addEventListener('click', onBtnClick);
}

function onBtnClick(evt) {
  evt.stopPropagation();
  evt.preventDefault();
  if (isAnalyzing || !pendingText) return;
  analyzeWord(pendingText);
}

// Show tooltip immediately at position, cancelling ALL pending timers first
function showTooltip(x, y) {
  clearAllTimers();
  resetButton();

  tooltipEl.style.display = 'block';
  tooltipEl.style.top = y + 'px';
  tooltipEl.style.left = x + 'px';
  tooltipEl.style.transition = 'none'; // No transition for instant show
  tooltipEl.style.opacity = '1';
}

function hideTooltip() {
  if (!tooltipEl || tooltipEl.style.display === 'none') return;
  tooltipEl.style.transition = 'opacity 0.15s';
  tooltipEl.style.opacity = '0';
  setTimer(() => {
    if (tooltipEl) tooltipEl.style.display = 'none';
  }, 160);
}

function resetButton() {
  if (!btnEl) return;
  btnEl.innerHTML = '<span class="icon">＋</span> Add to Vocabulary';
  btnEl.disabled = false;
  btnEl.classList.remove('success', 'error');
  if (errEl) errEl.style.display = 'none';
  isAnalyzing = false;
}

// ─── Selection handling ────────────────────────────────────────────────────

function init() {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
    return;
  }
  ensureTooltip();
  document.addEventListener('mouseup', onMouseUp);
}

function onMouseUp(e) {
  // Clicks inside the tooltip: do nothing, let the button handler work
  if (tooltipEl && tooltipEl.contains(e.target)) return;
  if (!isExtensionEnabled) return;

  const selection = window.getSelection();
  const text = selection ? selection.toString().trim() : '';

  if (!text) {
    // Only hide if we're not mid-analysis (don't interrupt "Analyzing..." state)
    if (!isAnalyzing) {
      hideTooltip();
    }
    return;
  }

  if (selection.rangeCount > 0) {
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    const x = window.scrollX + rect.left + rect.width / 2;
    const y = window.scrollY + rect.top - 44;

    pendingText = text;
    showTooltip(x, y);
  }
}

init();

// ─── Analyze word via background ───────────────────────────────────────────

function analyzeWord(text) {
  isAnalyzing = true;
  btnEl.disabled = true;
  btnEl.textContent = 'Analyzing…';
  errEl.style.display = 'none';

  chrome.runtime.sendMessage({ action: 'analyze', text: text }, (response) => {
    // If the tooltip was already replaced by a new selection, bail out
    if (pendingText !== text) {
      isAnalyzing = false;
      return;
    }

    if (chrome.runtime.lastError) {
      btnEl.textContent = 'Error';
      btnEl.classList.add('error');
      errEl.textContent = chrome.runtime.lastError.message || 'Extension error';
      errEl.style.display = 'block';
      setTimer(() => resetButton(), 3000);
      return;
    }

    if (response && response.success) {
      btnEl.textContent = 'Saved! ✓';
      btnEl.classList.add('success');
      setTimer(() => {
        hideTooltip();
        setTimer(() => resetButton(), 200);
      }, 1200);
    } else {
      btnEl.textContent = 'Failed';
      btnEl.classList.add('error');
      errEl.textContent = response ? response.error : 'Unknown error';
      errEl.style.display = 'block';
      setTimer(() => resetButton(), 3000);
    }
  });
}
