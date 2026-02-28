document.addEventListener('DOMContentLoaded', async () => {
    const exportAppBtn = document.getElementById('exportAppBtn');
    const openSettingsBtn = document.getElementById('openSettingsBtn');
    const wordCountEl = document.getElementById('wordCount');

    // 1. Fetch current vocabulary count
    chrome.storage.local.get(['vocabList'], function (data) {
        const allWords = data.vocabList || [];
        wordCountEl.textContent = `${allWords.length} words`;

        if (allWords.length === 0) {
            exportAppBtn.disabled = true;
            exportAppBtn.style.opacity = '0.5';
            exportAppBtn.style.cursor = 'not-allowed';
        }
    });

    // 2. Export All Button
    exportAppBtn.addEventListener('click', () => {
        chrome.storage.local.get(['vocabList'], function (data) {
            const list = data.vocabList || [];
            if (list.length === 0) return;

            const blob = new Blob([list.join('\n')], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);

            chrome.downloads.download({
                url: url,
                filename: 'Vocabinski/anki_full.txt',
                saveAs: true
            }, () => {
                URL.revokeObjectURL(url);
                window.close();
            });
        });
    });

    // 3. Settings Button (Opens Full App)
    openSettingsBtn.addEventListener('click', () => {
        chrome.tabs.create({ url: chrome.runtime.getURL('vocabinski.html') });
        window.close();
    });

    // 4. Site Toggle Logic
    const siteToggle = document.getElementById('siteToggle');
    const currentDomainEl = document.getElementById('currentDomain');

    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs.length > 0) {
        const currentTab = tabs[0];

        if (!currentTab.url || currentTab.url.startsWith('chrome://') || currentTab.url.startsWith('about:')) {
            siteToggle.disabled = true;
            currentDomainEl.textContent = 'this page';
        } else {
            const url = new URL(currentTab.url);
            const hostname = url.hostname;
            currentDomainEl.textContent = hostname;
            currentDomainEl.title = hostname;

            chrome.storage.sync.get(['disabledSites'], function (result) {
                const disabledSites = result.disabledSites || [];
                const isDisabled = disabledSites.includes(hostname);
                siteToggle.checked = !isDisabled;

                siteToggle.addEventListener('change', async (e) => {
                    const isEnabled = e.target.checked;
                    let newDisabledSites = [...disabledSites];

                    if (isEnabled) {
                        newDisabledSites = newDisabledSites.filter(site => site !== hostname);
                    } else {
                        if (!newDisabledSites.includes(hostname)) {
                            newDisabledSites.push(hostname);
                        }
                    }

                    await chrome.storage.sync.set({ disabledSites: newDisabledSites });

                    chrome.tabs.sendMessage(currentTab.id, {
                        action: 'toggleExtensionState',
                        enabled: isEnabled
                    }).catch(err => console.log('Content script unavailable', err));
                });
            });
        }
    }
});
