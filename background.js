// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyze') {
    handleAnalysis(request.text).then(result => {
      sendResponse({ success: true, data: result });
    }).catch(error => {
      sendResponse({ success: false, error: error.message });
    });
    return true; // Keep channel open for async response
  }
});

// Source language is fixed for now; destination is user-chosen
const SOURCE_LANGUAGE = 'German';

async function handleAnalysis(text) {
  // 1. Get settings from storage
  const data = await chrome.storage.sync.get(['openaiKey', 'llmProvider', 'destinationLanguage']);
  const apiKey = data.openaiKey;
  const llmProvider = data.llmProvider || 'chatgpt';
  const destLang = data.destinationLanguage || 'Russian';

  if (!apiKey) {
    throw new Error("Please set your API key in the extension popup (Settings).");
  }

  // 2. Prepare prompt with user-chosen translation language
  const prompt = buildPrompt(text, destLang);

  // 3. Call the configured LLM (only ChatGPT/OpenAI implemented for now)
  let resultText;
  if (llmProvider === 'chatgpt') {
    resultText = await callChatGPT(apiKey, prompt, destLang);
  } else {
    throw new Error("Unsupported LLM provider. Please choose ChatGPT in Settings.");
  }

  await saveToStorage(resultText);
  return resultText;
}

function buildPrompt(text, destLang) {
  return `
    Analyze the ${SOURCE_LANGUAGE} word or phrase: "${text}".

    Rules:
    1. If Noun: Transform to Singular with article (die, der, das) where applicable for ${SOURCE_LANGUAGE}. Add ${destLang} translation after semicolon.
       Format: [Article] [Word]; [${destLang} translation]
    2. If Verb: Transform to Infinitive. Add (Perfect, Präteritum) in parentheses where applicable. Add ${destLang} translation after semicolon.
       Format: [Infinitive] (hat/ist [Partizip II], [Präteritum]); [${destLang} translation]
    3. If Adjective/Adverb: Transform to Singular/Base form. Add ${destLang} translation after semicolon.
       Format: [Word]; [${destLang} translation]

    Return ONLY the formatted string. No markdown, no extra text.
  `;
}

async function callChatGPT(apiKey, prompt, destLang) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: `You are a ${SOURCE_LANGUAGE}-${destLang} linguistic assistant. Output only the requested formatted line.` },
        { role: "user", content: prompt }
      ]
    })
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || "API Error");
  }

  const json = await response.json();
  const resultText = json.choices?.[0]?.message?.content?.trim();

  if (!resultText) throw new Error("Empty response from AI");
  return resultText;
}

async function saveToStorage(newEntry) {
  const data = await chrome.storage.local.get(['vocabList']);
  const list = data.vocabList || [];

  // Duplicate check: compare trimmed, lowercased entries
  const normalized = newEntry.trim().toLowerCase();
  const isDuplicate = list.some(item => item.trim().toLowerCase() === normalized);
  if (isDuplicate) {
    return; // Silently skip — word already exists
  }

  list.push(newEntry);
  await chrome.storage.local.set({ vocabList: list });
}
