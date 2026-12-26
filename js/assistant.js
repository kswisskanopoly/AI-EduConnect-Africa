(() => {
  'use strict';

  const messages = document.getElementById('messages');
  const form = document.getElementById('chatForm');
  const input = document.getElementById('question');
  const submitButton = form.querySelector('button[type="submit"]');
  const API_URL = 'https://ai-educonnect-africa.onrender.com/api/v1/assistant/respond';
  const FILE_API_URL = 'https://ai-educonnect-africa.onrender.com/api/v1/assistant/respond-with-file';
  const uploadInput = document.getElementById('uploadFile');
  const scanInput = document.getElementById('scanFile');
  const uploadButton = document.getElementById('uploadButton');
  const scanButton = document.getElementById('scanButton');
  const speakButton = document.getElementById('speakButton');
  const stopSpeakButton = document.getElementById('stopSpeakButton');
  let selectedFile = null;
  const REQUEST_TIMEOUT_MS = 90000;

  function appendInline(parent, source) {
    const text = source.replace(/\\([\\\\*_~`#])/g, '$1');
    const tokenPattern = /(\*\*|__)(.+?)\1|\*([^*\n]+)\*|_([^_\n]+)_|`([^`]+)`|(\\\(|\\\[)(.+?)(?:\\\)|\\\])/g;
    let last = 0;
    let match;
    while ((match = tokenPattern.exec(text)) !== null) {
      if (match.index > last) parent.appendChild(document.createTextNode(text.slice(last, match.index)));
      const value = match[2] || match[3] || match[4] || match[5] || match[7] || '';
      let node;
      if (match[2]) node = document.createElement('strong');
      else if (match[3] || match[4]) node = document.createElement('em');
      else if (match[5]) node = document.createElement('code');
      else {
        node = document.createElement('span');
        node.className = 'math-expression';
        node.setAttribute('aria-label', 'Mathematical expression');
      }
      node.textContent = value;
      parent.appendChild(node);
      last = tokenPattern.lastIndex;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }

  function renderMarkdown(container, markdown) {
    container.replaceChildren();
    const source = String(markdown || '').replace(/\\r\\n?/g, '\n');
    const lines = source.split('\n');
    let paragraph = [];
    let list = null;
    let codeBlock = null;

    function flushParagraph() {
      if (!paragraph.length) return;
      const p = document.createElement('p');
      appendInline(p, paragraph.join(' '));
      container.appendChild(p);
      paragraph = [];
    }
    function closeList() { list = null; }
    function flushTextBlocks() { flushParagraph(); closeList(); }

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (line.startsWith('```')) {
        flushTextBlocks();
        if (codeBlock) {
          container.appendChild(codeBlock);
          codeBlock = null;
        } else {
          codeBlock = document.createElement('pre');
          codeBlock.appendChild(document.createElement('code'));
        }
        continue;
      }
      if (codeBlock) {
        codeBlock.firstChild.appendChild(document.createTextNode(rawLine + '\n'));
        continue;
      }
      if (!line) { flushTextBlocks(); continue; }

      const heading = line.match(/^(#{1,6})\s+(.+)$/);
      if (heading) {
        flushTextBlocks();
        const h = document.createElement('h' + heading[1].length);
        appendInline(h, heading[2]);
        container.appendChild(h);
        continue;
      }
      if (/^(---+|\*\s*\*\s*\*|___+)$/.test(line)) {
        flushTextBlocks();
        container.appendChild(document.createElement('hr'));
        continue;
      }
      const item = line.match(/^([-*+]\s+|\d+[.)]\s+)(.+)$/);
      if (item) {
        flushParagraph();
        const ordered = /^\d/.test(item[1]);
        if (!list || list.tagName.toLowerCase() !== (ordered ? 'ol' : 'ul')) {
          closeList();
          list = document.createElement(ordered ? 'ol' : 'ul');
          container.appendChild(list);
        }
        const li = document.createElement('li');
        appendInline(li, item[2]);
        list.appendChild(li);
        continue;
      }
      closeList();
      paragraph.push(line);
    }
    flushTextBlocks();
    if (codeBlock) container.appendChild(codeBlock);
  }

  function addMessage(text, who) {
    const bubble = document.createElement('div');
    bubble.className = 'msg ' + who;
    if (who === 'bot') renderMarkdown(bubble, text);
    else bubble.textContent = text;
    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
    return bubble;
  }

  function wait(ms) {
    return new Promise(resolve => window.setTimeout(resolve, ms));
  }

  async function requestAnswer(question) {
    let lastError;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      try {
        const response = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question }),
          signal: controller.signal,
          mode: 'cors',
          credentials: 'omit'
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          const message = typeof data.detail === 'string' ? data.detail : '';
          if (response.status === 429) throw new Error('Too many questions were sent in a short time. Please wait a moment and try again.');
          if (response.status >= 500) throw new Error(message || 'The AI service is temporarily unavailable. Please try again shortly.');
          throw new Error(message || 'Your question could not be processed. Please check it and try again.');
        }
        if (typeof data.answer !== 'string' || !data.answer.trim()) {
          throw new Error('The assistant returned an empty answer. Please try again.');
        }
        return data.answer;
      } catch (error) {
        lastError = error;
        const isNetworkError = error instanceof TypeError;
        if (attempt === 0 && isNetworkError) {
          await wait(1200);
          continue;
        }
        if (error.name === 'AbortError') {
          throw new Error('The request took too long. Please try again; the service may be waking up.');
        }
        if (isNetworkError) {
          throw new Error('We could not reach the learning service. Check your internet connection and try again. If this continues, the service may be temporarily unavailable.');
        }
        throw error;
      } finally {
        window.clearTimeout(timeout);
      }
    }
    throw lastError || new Error('The learning assistant is temporarily unavailable. Please try again.');
  }

  async function requestFileAnswer(question, file) {
    const body = new FormData();
    body.append('question', question || 'Please explain the attached learning material in simple, step-by-step language.');
    body.append('file', file, file.name);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(FILE_API_URL, { method: 'POST', body, signal: controller.signal, mode: 'cors', credentials: 'omit' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || 'The file could not be processed. Please try another file.');
      if (typeof data.answer !== 'string' || !data.answer.trim()) throw new Error('The assistant returned an empty answer. Please try again.');
      return data.answer;
    } catch (error) {
      if (error.name === 'AbortError') throw new Error('File processing took too long. Please try again.');
      if (error instanceof TypeError) throw new Error('We could not reach the learning service. Check your connection and try again.');
      throw error;
    } finally { window.clearTimeout(timeout); }
  }

  async function submitQuestion(question) {
    const fileForRequest = selectedFile;
    selectedFile = null;
    addMessage(fileForRequest ? '📎 ' + fileForRequest.name + ': ' + (question || 'Please explain this material.') : question, 'user');
    const responseBubble = addMessage('Thinking…', 'bot');
    input.disabled = true;
    submitButton.disabled = true;
    submitButton.textContent = 'Thinking...';
    try {
      const answer = fileForRequest ? await requestFileAnswer(question, fileForRequest) : await requestAnswer(question);
      renderMarkdown(responseBubble, answer);
    } catch (error) {
      renderMarkdown(responseBubble, error.message || 'Unable to reach the learning assistant. Please try again.');
    } finally {
      input.disabled = false;
      submitButton.disabled = false;
      submitButton.textContent = 'Ask';
      input.focus();
      messages.scrollTop = messages.scrollHeight;
    }
  }

  form.addEventListener('submit', function(event) {
    event.preventDefault();
    const question = input.value.trim();
    if ((!question && !selectedFile) || input.disabled) return;
    input.value = '';
    submitQuestion(question);
  });

  function acceptFile(file, source) {
    if (!file) return;
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) { addMessage('Please choose a PDF, JPG, PNG, or WEBP file.', 'bot'); return; }
    if (file.size > 3 * 1024 * 1024) { addMessage('Please choose a file smaller than 3 MB.', 'bot'); return; }
    selectedFile = file;
    addMessage((source === 'scan' ? '📷 Scanned page: ' : '📎 Attached: ') + file.name + '. Add a question or press Ask to continue.', 'bot');
  }
  uploadButton.addEventListener('click', () => uploadInput.click());
  scanButton.addEventListener('click', () => scanInput.click());
  uploadInput.addEventListener('change', () => { acceptFile(uploadInput.files[0], 'upload'); uploadInput.value = ''; });
  scanInput.addEventListener('change', () => { acceptFile(scanInput.files[0], 'scan'); scanInput.value = ''; });
  speakButton.addEventListener('click', () => {
    if (!('speechSynthesis' in window)) { addMessage('Audio reading is not supported in this browser. Try a newer browser or your phone accessibility reader.', 'bot'); return; }
    const answers = messages.querySelectorAll('.msg.bot');
    const latest = answers[answers.length - 1];
    if (!latest) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(latest.innerText || latest.textContent);
    utterance.lang = 'en-NG';
    window.speechSynthesis.speak(utterance);
  });
  stopSpeakButton.addEventListener('click', () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); });

  document.querySelectorAll('[data-question]').forEach(function(button) {
    button.addEventListener('click', function() {
      if (input.disabled) return;
      input.value = button.dataset.question;
      form.requestSubmit();
    });
  });

  document.getElementById('year').textContent = new Date().getFullYear();
})();
