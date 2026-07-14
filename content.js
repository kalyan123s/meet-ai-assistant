// content.js — runs inside meet.google.com
// Listens for messages from popup, injects/removes sidebar

let sidebarFrame = null;

// Add this at the top of content.js, inside the onMessage listener

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
if (message.action === 'PING') {
    sendResponse({ status: 'ok' });
    return;
}
if (message.action === 'OPEN_SIDEBAR') openSidebar();
if (message.action === 'CLOSE_SIDEBAR') closeSidebar();
});

function openSidebar() {
  if (sidebarFrame) return;

  document.body.style.marginRight = '380px';
  document.body.style.transition = 'margin-right 0.3s ease';

  sidebarFrame = document.createElement('iframe');
  sidebarFrame.src = chrome.runtime.getURL('sidebar/sidebar.html');
  sidebarFrame.id = 'meet-assistant-sidebar';

  // ← These two lines are the fix
  sidebarFrame.allow = 'microphone; camera';
  sidebarFrame.setAttribute('allow', 'microphone; camera');

  Object.assign(sidebarFrame.style, {
    position: 'fixed',
    top: '0',
    right: '0',
    width: '375px',
    height: '100vh',
    border: 'none',
    zIndex: '9999',
    boxShadow: '-4px 0 20px rgba(0,0,0,0.3)',
    transition: 'transform 0.3s ease',
    transform: 'translateX(100%)',
  });

  document.body.appendChild(sidebarFrame);

  requestAnimationFrame(() => {
    sidebarFrame.style.transform = 'translateX(0)';
  });
}

function closeSidebar() {
  if (!sidebarFrame) return;

  sidebarFrame.style.transform = 'translateX(100%)';
  document.body.style.marginRight = '0';

  // Remove from DOM after animation
  setTimeout(() => {
    sidebarFrame.remove();
    sidebarFrame = null;
  }, 300);
}

// Add this to content.js — listen for postMessage from the iframe
window.addEventListener('message', (event) => {
  if (event.data?.action === 'CLOSE_SIDEBAR') {
    closeSidebar();
  }
});