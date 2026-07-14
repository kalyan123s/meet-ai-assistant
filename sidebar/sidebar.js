const API_BASE = 'http://localhost:8000/api';

let recognition = null;
let isListening = false;
let fullTranscript = [];
let interimEl = null;

document.getElementById('closeBtn').addEventListener('click', () => {
  stopTranscription();
  window.parent.postMessage({ action: 'CLOSE_SIDEBAR' }, '*');
});

// Draggable divider
const divider = document.getElementById('divider');
const transcriptPanel = document.getElementById('transcriptPanel');
const chatPanel = document.getElementById('chatPanel');
let isDragging = false;

divider.addEventListener('mousedown', (e) => {
  isDragging = true;
  divider.classList.add('dragging');
  e.preventDefault();
});

document.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  const total = document.body.getBoundingClientRect().height - 44 - 6;
  const offsetY = e.clientY - document.body.getBoundingClientRect().top - 44;
  const newTop = Math.max(120, Math.min(offsetY, total - 120));
  transcriptPanel.style.flex = 'none';
  transcriptPanel.style.height = newTop + 'px';
  chatPanel.style.flex = 'none';
  chatPanel.style.height = (total - newTop) + 'px';
});

document.addEventListener('mouseup', () => {
  isDragging = false;
  divider.classList.remove('dragging');
});

document.getElementById('startBtn').addEventListener('click', startTranscription);
document.getElementById('stopBtn').addEventListener('click', stopTranscription);

function startTranscription() {
  if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
    appendToTranscript('Speech recognition not supported. Please use Chrome.', false);
    return;
  }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SR();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    isListening = true;
    document.getElementById('startBtn').disabled = true;
    document.getElementById('stopBtn').disabled = false;
    document.getElementById('liveDot').classList.add('active');
    document.getElementById('emptyState')?.remove();
  };

  recognition.onresult = (event) => {
    let interim = '';
    let finalized = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const text = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalized += text;
      } else {
        interim += text;
      }
    }

    if (interim) {
      if (!interimEl) {
        interimEl = document.createElement('span');
        interimEl.className = 'interim-text';
        document.getElementById('transcriptBox').appendChild(interimEl);
      }
      interimEl.textContent = interim;
      document.getElementById('transcriptBox').scrollTop = 9999;
    }

    if (finalized.trim()) {
      if (interimEl) {
        interimEl.remove();
        interimEl = null;
      }

      const sentence = finalized.trim();
      const isQuestion = detectQuestion(sentence);
      const time = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      });

      fullTranscript.push({ text: sentence, time, isQuestion });
      appendToTranscript(sentence, isQuestion);
    }
  };

  recognition.onerror = (event) => {
    if (event.error === 'no-speech') return;
    if (event.error === 'not-allowed') {
      appendToTranscript('Microphone access denied. Allow mic access in Chrome settings.', false);
      stopTranscription();
      return;
    }
    console.warn('Speech recognition error:', event.error);
  };

  recognition.onend = () => {
    if (isListening) {
      try { recognition.start(); } catch (e) {}
    }
  };

  recognition.start();
}

function stopTranscription() {
  isListening = false;
  if (recognition) {
    recognition.stop();
    recognition = null;
  }
  if (interimEl) {
    interimEl.remove();
    interimEl = null;
  }
  document.getElementById('startBtn').disabled = false;
  document.getElementById('stopBtn').disabled = true;
  document.getElementById('liveDot').classList.remove('active');
}

function detectQuestion(text) {
  const t = text.trim().toLowerCase();

  if (t.endsWith('?')) return true;

  const patterns = [
    'what is', 'what are', 'what was', 'what were', 'what do',
    'what does', 'what did', 'what will', 'what would', 'what can',
    'how is', 'how are', 'how was', 'how do', 'how does',
    'how did', 'how would', 'how can', 'how will', 'how come',
    'why is', 'why are', 'why was', 'why do', 'why does',
    'why did', 'why would', 'why can', 'why will',
    'who is', 'who are', 'who was', 'who did', 'who will',
    'where is', 'where are', 'where was', 'where do', 'where does',
    'when is', 'when are', 'when was', 'when do', 'when does',
    'can you', 'can i', 'can we', 'can it',
    'could you', 'could i', 'could we',
    'would you', 'would i', 'would we',
    'will you', 'will i', 'will we',
    'should i', 'should we', 'should you',
    'do you', 'do i', 'do we', 'does it', 'does this',
    'did you', 'did i', 'did we',
    'have you', 'has it', 'has this',
    'are you', 'are we', 'are there',
    'is it', 'is this', 'is there', 'is that',
    'was it', 'was there', 'were you', 'were there',
    'tell me', 'explain', 'describe', 'define',
    'walk me through', 'take me through', 'talk me through',
    'give me an example', 'give an example',
    'what do you think', 'what do you understand',
    'what do you know', 'what do you mean',
    'difference between', 'differences between',
    'your thoughts on', 'your opinion on',
    'have you ever', 'have you worked',
    'are you familiar', 'do you know',
    'tell us about', 'tell me about',
    'introduce yourself', 'about yourself',
    'your experience', 'your background',
    'a time when you', 'an example of',
    'greatest strength', 'biggest challenge',
    'where do you see',
  ];

  for (const pattern of patterns) {
    if (t.includes(pattern)) return true;
  }

  const words = t.split(' ');
  if (words.length <= 6) {
    const starters = ['what', 'why', 'how', 'when', 'where', 'who', 'which', 'explain', 'describe', 'define'];
    if (starters.includes(words[0])) return true;
  }

  return false;
}

// Strip speaker name from question before passing to AI
function stripName(text) {
  const nameInput = document.getElementById('userName');
  const name = nameInput ? nameInput.value.trim() : '';

  if (!name) return text;

  // Remove name with optional comma or period after it
  const regex = new RegExp(`\\b${name}\\b[,.]?\\s*`, 'gi');
  return text.replace(regex, '').replace(/\s{2,}/g, ' ').trim();
}

function appendToTranscript(text, isQuestion) {
  const box = document.getElementById('transcriptBox');

  const wrapper = document.createElement('span');
  wrapper.className = isQuestion ? 'transcript-sentence question-sentence' : 'transcript-sentence';

  const textNode = document.createElement('span');
  textNode.className = 'sentence-text';
  textNode.textContent = text + ' ';
  wrapper.appendChild(textNode);

  if (isQuestion) {
    const link = document.createElement('a');
    link.href = '#';
    link.className = 'question-link';
    link.textContent = '[Ask AI]';
    link.title = text;

    link.addEventListener('click', (e) => {
      e.preventDefault();
      const cleaned = stripName(text);
      sendToChat(cleaned);
    });

    wrapper.appendChild(link);
    wrapper.appendChild(document.createTextNode(' '));
  }

  box.appendChild(wrapper);
  box.scrollTop = box.scrollHeight;
}

document.getElementById('summarizeBtn').addEventListener('click', () => {
  if (fullTranscript.length === 0) {
    addChatMessage('assistant', 'No transcript yet. Start transcription first.');
    return;
  }

  const fullText = fullTranscript
    .map(e => `[${e.time}] ${e.text}`)
    .join('\n');

  const prompt = `Here is the complete meeting transcript:\n\n${fullText}\n\nPlease summarize the key points, main topics discussed, questions that were asked, and any important decisions or conclusions.`;

  sendToChat(prompt);
});

function sendToChat(text) {
  addChatMessage('user', text);
  askAI(text);
}

async function askAI(question) {
  showTyping();

  try {
    const res = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, transcript_context: '' })
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'API error');
    }

    const data = await res.json();
    removeTyping();
    addChatMessage('assistant', data.answer);

  } catch (err) {
    removeTyping();

    const msg = err.message || '';

    if (msg.includes('429') || msg.includes('quota') || msg.includes('RESOURCE_EXHAUSTED')) {
      addChatMessage('assistant', 'Gemini rate limit reached. Wait a moment and try again.');
    } else if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
      addChatMessage('assistant', 'Cannot reach backend. Make sure the server is running:\n\ncd backend\nuvicorn main:app --reload --port 8000');
    } else {
      addChatMessage('assistant', 'Error: ' + msg);
    }
  }
}

document.getElementById('sendBtn').addEventListener('click', () => {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  sendToChat(text);
});

document.getElementById('chatInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    document.getElementById('sendBtn').click();
  }
});

document.getElementById('clearBtn').addEventListener('click', () => {
  document.getElementById('chatBox').innerHTML = '';
  addChatMessage('assistant', 'Chat cleared.');
});

function addChatMessage(role, text) {
  const box = document.getElementById('chatBox');
  const msg = document.createElement('div');
  msg.className = 'chat-msg ' + role;
  const formatted = escapeHtml(text).replace(/\n/g, '<br>');
  msg.innerHTML = `
    <div class="msg-label">${role === 'user' ? 'You' : 'AI Assistant'}</div>
    <div class="msg-bubble">${formatted}</div>
  `;
  box.appendChild(msg);
  box.scrollTop = box.scrollHeight;
}

function showTyping() {
  if (document.getElementById('typingIndicator')) return;
  const box = document.getElementById('chatBox');
  const msg = document.createElement('div');
  msg.className = 'chat-msg assistant';
  msg.id = 'typingIndicator';
  msg.innerHTML = `
    <div class="msg-label">AI Assistant</div>
    <div class="msg-bubble">
      <div class="typing-dots"><span></span><span></span><span></span></div>
    </div>
  `;
  box.appendChild(msg);
  box.scrollTop = box.scrollHeight;
}

function removeTyping() {
  document.getElementById('typingIndicator')?.remove();
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}