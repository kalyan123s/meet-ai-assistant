// popup.js

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function isMeetTab(tab) {
  return tab?.url?.includes('meet.google.com');
}

async function ensureContentScript(tabId) {
  try {
    // Try pinging the content script first
    await chrome.tabs.sendMessage(tabId, { action: 'PING' });
  } catch (e) {
    // Content script not there — inject it manually
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js']
    });
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const tab = await getActiveTab();
  const statusEl = document.getElementById('status');

  if (!isMeetTab(tab)) {
    document.getElementById('openBtn').disabled = true;
    document.getElementById('closeBtn').disabled = true;
    statusEl.textContent = 'Open a Google Meet first';
    return;
  }

  statusEl.textContent = 'Ready';
  statusEl.classList.add('active');

  document.getElementById('openBtn').addEventListener('click', async () => {
    await ensureContentScript(tab.id);
    await chrome.tabs.sendMessage(tab.id, { action: 'OPEN_SIDEBAR' });
    window.close();
  });

  document.getElementById('closeBtn').addEventListener('click', async () => {
    await ensureContentScript(tab.id);
    await chrome.tabs.sendMessage(tab.id, { action: 'CLOSE_SIDEBAR' });
    window.close();
  });
});