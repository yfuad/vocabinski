# Vocabinski

A sleek, robust browser extension that lets you build a vocabulary list while browsing the web. Select any word or phrase, click **+ Add to Vocabulary**, and your configured AI agent (powered by **OpenAI `gpt-4o-mini`**) will analyze it and format it for Anki import — instantly.

---

## Features

- **One-click AI analysis** via OpenAI's lightweight and fast `gpt-4o-mini` model.
- **Dynamic Site Selection**: Enable or disable the extension specifically on your current website through a quick toggle in the extension dropdown menu.
- **Standalone App Experience**: A beautifully designed, full-page interface for managing your words, accessible directly via the extension icon.
- **Detailed Parsing**: Automatically formats words for Anki (structure depends on language and agent):
  - **Nouns** → normalized form (e.g., with an article where applicable) + translation.
  - **Verbs** → infinitive with relevant forms + translation.
  - **Adjectives/Adverbs** → base form + translation.
- **Granular Control**: Delete singular translations you no longer need via the trash icon inside the app list.
- **Effortless Export**: Export selected words or the full list as a `.txt` file ready for Anki import.
- **Seamless Integrations**: Works cleanly on any supported website via an unobtrusive tooltip element.

---

## Supported Languages & AI Agents

- **Source language** (language of the text you select): **German**
- **Translation language**: Choose your desired final language right from the App Settings (e.g., Russian, English, Spanish, French, Italian, Portuguese, Japanese, Chinese).
- **LLM providers**: Currently explicitly uses **ChatGPT `gpt-4o-mini`** (via OpenAI API) for rapid, cost-effective inference.

Enter your API key via the **Settings (⚙️)** in the main Vocabinski App.

---

## Requirements

- A modern browser: Firefox 109+ or Google Chrome / Edge (100% Manifest V3 compliant).
- An active API key from OpenAI. You can generate one [here](https://platform.openai.com/api-keys).

---

## Installation

### Option 1: Temporary Install (Firefox)
1. Clone or download this repository.
2. Go to `about:debugging` → **This Firefox**, click **Load Temporary Add-on...** and select `manifest.json`.

### Option 2: Developer Mode (Chrome / Edge)
1. Clone or download this repository.
2. Navigate to `chrome://extensions/` (or `edge://extensions/`), toggle "Developer mode" on, and click **Load unpacked**. 
3. Select this repository's root folder.

### Option 3: Zip Installation
1. Create a zip of the root directory containing `manifest.json`.
2. Load via the respective developer-mode / debugging process in your browser.

---

## Setup & Usage

### 1. Activating

1. Click the **Vocabinski icon** in the browser toolbar to open the dropdown menu.
2. Click **Settings** ⚙️ to open the main app.
3. Inside the app, hit the **Settings** gear ⚙️. Paste your [OpenAI API key](https://platform.openai.com/api-keys) and choose your translation language.
4. Click **Save Settings**. (Your settings and API key are stored locally and fully secured natively within the browser using `chrome.storage.sync`.)

### 2. Disabling on Specific Sites
If the tooltip conflicts with a website you are working on, click the extension icon and toggle the switch to temporarily pause Vocabinski from running on that specific domain.

### 3. Adding Words
1. Browse any webpage. 
2. **Highlight** a word or phrase with your mouse.
3. Click the minimal **+ Add to Vocabulary** tooltip that pops up. The model (`gpt-4o-mini`) processes it in the background.

### 4. Viewing & Exporting for Anki
1. Re-open the main full-page App to see your populated list.
2. **Download All** or select distinct options using the checkboxes to **Download Selected** entries as `anki_selected.txt`.
3. Not happy with a specific output? Hover over the item row in the App and hit the **Trash Can** icon to softly delete it. 

#### Importing into Anki
1. Open Anki and go to **File → Import**.
2. Select the downloaded `.txt` file.
3. Set the field separator to **Semicolon** (`;`).
4. Map your fields appropriately (Field 1 → Front, Field 2 → Back).

---

## Output Format

The `gpt-4o-mini` model is explicitly prompted to return entries directly mapped to an Anki 2-column configuration:

| Type | Typical format | Example (e.g. one language) |
|------|----------------|-----------------------------|
| Noun | `[Article] [Noun]; [Translation]` | `die Seite; page` |
| Verb | `[Infinitive] ([Conjugation]); [Translation]` | `machen (hat gemacht, machte); to make` |
| Adjective | `[Base form]; [Translation]` | `schnell; fast` |

---

## File Structure

```
vocabinski-extension/
├── manifest.json         # Extension manifest (MV3)
├── background.js         # Service worker: processes GPT-4o-mini calls 
├── content.js            # Injects the selection tooltip directly onto websites
├── popup_menu.html       # The compact dropdown menu (Word Count, Export, Site Toggle, Settings)
├── menu.js               # Logic for toggling active state per site
├── vocabinski.html       # The Standalone Single Page App layout
├── vocabinski.css        # App specific modern styling (Grayscale CSS layout)
├── vocabinski.js         # State logic, API configurations, list management
├── styles.css            # Scoped tooltip CSS logic injected to external sites
└── icons/                # Extension SVGs
```

---

## Security Notes

Your API key is stored safely locally in `chrome.storage.sync`. The extension bypasses middle-men completely and contacts OpenAI's official `https://api.openai.com` endpoint directly via `fetch`. No analytics or trackers are bundled. 

---

## License

MIT
