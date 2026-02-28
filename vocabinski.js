document.addEventListener('DOMContentLoaded', init);

// Supported options (extend here as new providers/languages are added)
const SUPPORTED_LLMS = [
  { id: 'chatgpt', name: 'ChatGPT', apiKeyLabel: 'OpenAI API Key' }
];
const DESTINATION_LANGUAGES = [
  'Russian', 'English', 'Spanish', 'French', 'Italian', 'Portuguese', 'German', 'Japanese', 'Chinese'
];

// Elements
const apiKeyInput = document.getElementById('apiKey');
const apiKeyLabel = document.getElementById('apiKeyLabel');
const llmProviderSelect = document.getElementById('llmProvider');
const destinationLanguageSelect = document.getElementById('destinationLanguage');
const vocabListEl = document.getElementById('vocabList');
const totalCountEl = document.getElementById('totalCountEl');
const selectAllCheckbox = document.getElementById('selectAll');
const downloadAllBtn = document.getElementById('downloadAllBtn');
const downloadSelectedBtn = document.getElementById('downloadSelectedBtn');

const settingsModal = document.getElementById('settingsModal');
const openSettingsBtn = document.getElementById('openSettingsBtn');
const closeSettingsModalBtn = document.getElementById('closeSettingsModal');
const saveSettingsBtn = document.getElementById('saveBtn');
const keyStatus = document.getElementById('keyStatus');

// State
let allWords = [];

function init() {
  populateDropdowns();
  restoreOptions();
  loadVocab();
  setupListeners();
}

function populateDropdowns() {
  llmProviderSelect.innerHTML = SUPPORTED_LLMS.map(llm =>
    `<option value="${llm.id}">${llm.name}</option>`
  ).join('');
  destinationLanguageSelect.innerHTML = DESTINATION_LANGUAGES.map(lang =>
    `<option value="${lang}">${lang}</option>`
  ).join('');
}

function setupListeners() {
  // Settings Modal
  openSettingsBtn.addEventListener('click', (e) => {
    e.preventDefault();
    openModal();
  });
  closeSettingsModalBtn.addEventListener('click', closeModal);
  saveSettingsBtn.addEventListener('click', saveOptions);

  // Close modal on outside click
  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) closeModal();
  });

  llmProviderSelect.addEventListener('change', updateApiKeyLabel);

  // Actions
  downloadAllBtn.addEventListener('click', () => download(allWords, 'anki_full.txt'));
  downloadSelectedBtn.addEventListener('click', downloadSelected);
  document.getElementById('clearListBtn').addEventListener('click', clearList);

  // Selection
  selectAllCheckbox.addEventListener('change', (e) => {
    const checkboxes = document.querySelectorAll('.vocab-checkbox');
    checkboxes.forEach(cb => {
      cb.checked = e.target.checked;
      const itemEl = cb.closest('.vocab-item');
      if (itemEl) {
        if (e.target.checked) itemEl.classList.add('selected');
        else itemEl.classList.remove('selected');
      }
    });
    updateButtonStates();
  });

  // Listen for storage changes from background script
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && changes.vocabList) {
      loadVocab();
    }
  });
}

function openModal() {
  settingsModal.classList.add('show');
}

function closeModal() {
  settingsModal.classList.remove('show');
}

// --- Data Loading & Rendering ---

function loadVocab() {
  chrome.storage.local.get(['vocabList'], function (data) {
    allWords = data.vocabList || [];
    renderList();
  });
}

function renderList() {
  totalCountEl.textContent = allWords.length;
  vocabListEl.innerHTML = '';

  if (allWords.length === 0) {
    vocabListEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📝</div>
        <h3>No words saved yet</h3>
        <p>Highlight words on supported web pages to analyze and add them to your collection.</p>
      </div>`;
    downloadAllBtn.disabled = true;
    downloadSelectedBtn.disabled = true;
    selectAllCheckbox.disabled = true;
    selectAllCheckbox.checked = false;
    return;
  }

  downloadAllBtn.disabled = false;
  selectAllCheckbox.disabled = false;

  allWords.forEach((word, index) => {
    const item = document.createElement('div');
    item.className = 'vocab-item';

    // Checkbox container
    const checkboxContainer = document.createElement('label');
    checkboxContainer.className = 'checkbox-container list-checkbox';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'vocab-checkbox';
    checkbox.dataset.index = index;
    checkbox.addEventListener('change', (e) => {
      if (e.target.checked) item.classList.add('selected');
      else item.classList.remove('selected');
      updateButtonStates();
    });

    const checkmark = document.createElement('span');
    checkmark.className = 'checkmark';

    checkboxContainer.appendChild(checkbox);
    checkboxContainer.appendChild(checkmark);

    // Text container
    const text = document.createElement('div');
    text.className = 'vocab-text';
    text.textContent = word;

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-icon delete-item-btn';
    deleteBtn.title = "Delete word";
    deleteBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/></svg>`;
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteWord(index);
    });

    item.appendChild(checkboxContainer);
    item.appendChild(text);
    item.appendChild(deleteBtn);
    vocabListEl.appendChild(item);
  });

  updateButtonStates();
}

function updateButtonStates() {
  const checkedCount = document.querySelectorAll('.vocab-checkbox:checked').length;
  downloadSelectedBtn.disabled = checkedCount === 0;

  const iconHtml = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`;
  downloadSelectedBtn.innerHTML = checkedCount > 0
    ? `${iconHtml} Download (${checkedCount})`
    : `${iconHtml} Selected`;

  // Update Select All state
  const totalCheckboxes = document.querySelectorAll('.vocab-checkbox').length;
  if (totalCheckboxes > 0) {
    selectAllCheckbox.checked = checkedCount === totalCheckboxes;
    selectAllCheckbox.indeterminate = checkedCount > 0 && checkedCount < totalCheckboxes;
  }
}

// --- Settings Logic ---

function updateApiKeyLabel() {
  const id = llmProviderSelect.value;
  const llm = SUPPORTED_LLMS.find(l => l.id === id);
  if (llm && apiKeyLabel) apiKeyLabel.textContent = llm.apiKeyLabel;
}

function saveOptions() {
  const key = apiKeyInput.value;
  const llmProvider = llmProviderSelect.value;
  const destinationLanguage = destinationLanguageSelect.value;

  saveSettingsBtn.disabled = true;
  saveSettingsBtn.textContent = 'Saving...';

  chrome.storage.sync.set({
    openaiKey: key,
    llmProvider,
    destinationLanguage
  }, function () {
    saveSettingsBtn.disabled = false;
    saveSettingsBtn.textContent = 'Save Settings';
    keyStatus.textContent = 'Settings saved!';
    setTimeout(() => { keyStatus.textContent = ''; }, 3000);
  });
}

function restoreOptions() {
  chrome.storage.sync.get({
    openaiKey: '',
    llmProvider: 'chatgpt',
    destinationLanguage: 'Russian'
  }, function (items) {
    apiKeyInput.value = items.openaiKey;
    llmProviderSelect.value = items.llmProvider || 'chatgpt';
    destinationLanguageSelect.value = items.destinationLanguage || 'Russian';
    updateApiKeyLabel();
  });
}

// --- Action Logic ---

function downloadSelected() {
  const checkboxes = document.querySelectorAll('.vocab-checkbox:checked');
  const selectedIndices = Array.from(checkboxes).map(cb => parseInt(cb.dataset.index));
  const selectedWords = selectedIndices.map(i => allWords[i]);

  download(selectedWords, 'anki_selected.txt');
}

function download(list, filename) {
  if (list.length === 0) return;

  const blob = new Blob([list.join('\n')], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);

  chrome.downloads.download({
    url: url,
    filename: 'Vocabinski/' + filename,
    saveAs: true
  }, () => {
    URL.revokeObjectURL(url);
  });
}

function clearList() {
  if (confirm('Are you sure you want to clear your vocabulary list? This cannot be undone.')) {
    chrome.storage.local.set({ vocabList: [] }, function () {
      loadVocab();
      selectAllCheckbox.checked = false;
    });
  }
}

function deleteWord(index) {
  allWords.splice(index, 1);
  chrome.storage.local.set({ vocabList: allWords }, function () {
    renderList();
  });
}
