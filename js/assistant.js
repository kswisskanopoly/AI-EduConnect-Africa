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

  function formatMath(value) {
    const sub = { '0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉','+':'₊','-':'₋','=':'₌','(':'₍',')':'₎','a':'ₐ','e':'ₑ','h':'ₕ','i':'ᵢ','j':'ⱼ','k':'ₖ','l':'ₗ','m':'ₘ','n':'ₙ','o':'ₒ','p':'ₚ','r':'ᵣ','s':'ₛ','t':'ₜ','u':'ᵤ','v':'ᵥ','x':'ₓ' };
    const sup = { '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':'⁺','-':'⁻','=':'⁼','(':'⁽',')':'⁾','n':'ⁿ','i':'ⁱ' };
    const script = (text, map) => Array.from(text).map(char => map[char] || char).join('');
    return String(value || '')
      .replace(/\\(?:text|mathrm|mathbf)\{([^{}]*)\}/g, '$1')
      .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2')
      .replace(/\\sqrt\{([^{}]+)\}/g, '√($1)')
      .replace(/_\{([^{}]+)\}/g, (_, part) => script(part, sub))
      .replace(/\^\{([^{}]+)\}/g, (_, part) => script(part, sup))
      .replace(/_([0-9a-z])/gi, (_, part) => script(part, sub))
      .replace(/\^([0-9+-])/g, (_, part) => script(part, sup))
      .replace(/\\rightarrow|\\to/g, '→')
      .replace(/\\left|\\right/g, '')
      .replace(/\\times/g, '×').replace(/\\cdot/g, '·')
      .replace(/\\leq/g, '≤').replace(/\\geq/g, '≥')
      .replace(/\\approx/g, '≈').replace(/\\pi/g, 'π')
      .replace(/\\degree/g, '°').replace(/\\,/g, ' ')
      .replace(/[{}]/g, '');
  }

  const APPROVED_EDUCATIONAL_HOSTS = {
    'khanacademy.org': 'https://www.khanacademy.org/',
    'bbc.co.uk': 'https://www.bbc.co.uk/bitesize',
    'bbc.com': 'https://www.bbc.com/',
    'phet.colorado.edu': 'https://phet.colorado.edu/',
    'duolingo.com': 'https://www.duolingo.com/',
    'coursera.org': 'https://www.coursera.org/',
    'ck12.org': 'https://www.ck12.org/',
    'openstax.org': 'https://openstax.org/',
    'britannica.com': 'https://www.britannica.com/',
    'quizlet.com': 'https://quizlet.com/',
    'nationalgeographic.com': 'https://www.nationalgeographic.com/',
    'education.gov.ng': 'https://education.gov.ng/',
    'waeconline.org.ng': 'https://waeconline.org.ng/',
    'neco.gov.ng': 'https://neco.gov.ng/'
  };

  function getSafeExternalUrl(candidate) {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
      if (parsed.username || parsed.password) return null;
      const hostname = parsed.hostname.toLowerCase();
      const approvedHost = Object.keys(APPROVED_EDUCATIONAL_HOSTS).find(host =>
        hostname === host || hostname.endsWith('.' + host)
      );
      return approvedHost ? APPROVED_EDUCATIONAL_HOSTS[approvedHost] : null;
    } catch (_) {
      return null;
    }
  }

  function appendInline(parent, source) {
    let text = String(source || '');
    // AI responses may HTML-escape these entities more than once.
    for (let pass = 0; pass < 3; pass += 1) {
      text = text
        .replace(/&(?:amp;)?#91;|&(?:amp;)?lbrack;/gi, '[')
        .replace(/&(?:amp;)?#93;|&(?:amp;)?rbrack;/gi, ']');
    }
    text = text.replace(/\\+([\\*_~#|\x60])/g, '$1');
    const tokenPattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(\*\*|__)(.+?)\3|~~(.+?)~~|\*([^*\n]+)\*|_([^_\n]+)_|(\x60)(.+?)\8|\\\((.+?)\\\)|\\\[(.+?)\\\]|\$([^$\n]+)\$/g;
    let last = 0;
    let match;
    while ((match = tokenPattern.exec(text)) !== null) {
      if (match.index > last) parent.appendChild(document.createTextNode(text.slice(last, match.index)));
      let node;
      let value;
      if (match[1] && match[2]) {
        const safeUrl = getSafeExternalUrl(match[2]);
        if (safeUrl) {
          node = document.createElement('a');
          node.href = safeUrl;
          node.target = '_blank';
          node.rel = 'noopener noreferrer';
          value = match[1];
        } else {
          node = document.createTextNode(match[1]);
          value = null;
        }
      } else if (match[4]) { node = document.createElement('strong'); value = match[4]; }
      else if (match[5]) { node = document.createElement('del'); value = match[5]; }
      else if (match[6] || match[7]) { node = document.createElement('em'); value = match[6] || match[7]; }
      else if (match[9]) { node = document.createElement('code'); value = match[9]; }
      else {
        node = document.createElement('span');
        node.className = 'math-expression';
        node.setAttribute('aria-label', 'Mathematical expression');
        value = formatMath(match[10] || match[11] || match[12] || '');
      }
      if (value !== null) node.textContent = value;
      parent.appendChild(node);
      last = tokenPattern.lastIndex;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }

  function renderMarkdown(container, markdown) {
    container.replaceChildren();
    const source = String(markdown || '').replace(/\r\n?/g, '\n');
    const lines = source.split('\n');
    let paragraph = [];
    let list = null;
    let codeBlock = null;
    let orderedItemCount = 0;

    function flushParagraph() {
      if (!paragraph.length) return;
      const p = document.createElement('p');
      appendInline(p, paragraph.join(' '));
      container.appendChild(p);
      paragraph = [];
    }
    function closeList() { list = null; }
    function flushTextBlocks() { flushParagraph(); closeList(); }
    function splitTableRow(line) {
      return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim().replace(/\\\|/g, '|'));
    }
    function isTableSeparator(line) {
      return /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(line.trim());
    }
    function appendTable(start) {
      flushTextBlocks();
      const headerCells = splitTableRow(lines[start]);
      const separatorCells = splitTableRow(lines[start + 1]);
      const wrapper = document.createElement('div');
      wrapper.className = 'markdown-table-wrap';
      const table = document.createElement('table');
      table.className = 'markdown-table';
      const thead = document.createElement('thead');
      const headRow = document.createElement('tr');
      headerCells.forEach((cell, index) => {
        const th = document.createElement('th');
        const alignment = (separatorCells[index] || '').trim();
        th.classList.add(alignment.startsWith(':') && alignment.endsWith(':') ? 'align-center' : alignment.endsWith(':') ? 'align-right' : 'align-left');
        appendInline(th, cell);
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);
      table.appendChild(thead);
      const tbody = document.createElement('tbody');
      let cursor = start + 2;
      while (cursor < lines.length && lines[cursor].trim() && lines[cursor].includes('|')) {
        const cells = splitTableRow(lines[cursor]);
        const row = document.createElement('tr');
        headerCells.forEach((_, index) => {
          const td = document.createElement('td');
          appendInline(td, cells[index] || '');
          row.appendChild(td);
        });
        tbody.appendChild(row);
        cursor += 1;
      }
      table.appendChild(tbody);
      wrapper.appendChild(table);
      container.appendChild(wrapper);
      return cursor - 1;
    }

    for (let i = 0; i < lines.length; i += 1) {
      const rawLine = lines[i];
      const line = rawLine.trim();
      if (line.startsWith('\x60\x60\x60')) {
        flushTextBlocks();
        if (codeBlock) { container.appendChild(codeBlock); codeBlock = null; }
        else {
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
      if (i + 1 < lines.length && line.includes('|') && isTableSeparator(lines[i + 1])) {
        i = appendTable(i);
        continue;
      }
      const heading = line.match(/^(#{1,6})\s+(.+)$/);
      if (heading) {
        flushTextBlocks();
        orderedItemCount = 0;
        const h = document.createElement('h' + heading[1].length);
        appendInline(h, heading[2]);
        container.appendChild(h);
        continue;
      }
      if (/^(---+|\*\s*\*\s*\*|___+)$/.test(line)) {
        flushTextBlocks();
        orderedItemCount = 0;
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
          if (ordered && orderedItemCount > 0) list.start = orderedItemCount + 1;
          container.appendChild(list);
        }
        const li = document.createElement('li');
        if (ordered) {
          // Explicit values preserve numbering when Markdown paragraphs or
          // nested bullet lists split one logical ordered list into several <ol>s.
          const ordinal = orderedItemCount + 1;
          list.setAttribute('start', String(ordinal));
          li.setAttribute('value', String(ordinal));
        }
        appendInline(li, item[2]);
        list.appendChild(li);
        if (ordered) orderedItemCount += 1;
        continue;
      }
      closeList();
      orderedItemCount = 0;
      paragraph.push(line);
    }
    flushTextBlocks();
    if (codeBlock) container.appendChild(codeBlock);
  }

  const VISUAL_DIAGRAMS = [
    { keys: ['acids, bases and salts','acids bases and salts','acid base','acids and bases','neutralisation','neutralization','ph scale'], title: 'The pH scale and neutralisation', subtitle: 'Acids and bases can react to form salt and water', note: 'At about 25°C, pH below 7 is acidic, pH 7 is neutral and pH above 7 is alkaline. Never taste or touch laboratory chemicals.', steps: [['🍋','Acid','pH below 7; turns blue litmus red'],['🧪','Base / alkali','A base accepts H⁺ or produces OH⁻ in water'],['⚖️','Neutralisation','An acid reacts with a base'],['💧','Salt + water','Typical products of acid–base neutralisation']] },

    { keys: ['photosynthesis'], title: 'Photosynthesis', subtitle: 'How plants use light energy to make food', note: 'Simplified process diagram; the light-dependent and light-independent reactions involve additional steps.', steps: [['☀️','Sunlight','Energy from the Sun'],['💧','Water + carbon dioxide','Water enters roots; carbon dioxide enters leaves'],['🌿','Green leaf','Chlorophyll captures light energy'],['🍃','Glucose + oxygen','The plant makes glucose and releases oxygen']] },
    { keys: ['water cycle','hydrologic cycle'], title: 'The water cycle', subtitle: 'Water moves continuously through the environment', note: 'The cycle is continuous; water can move through several pathways.', steps: [['☀️','Sun heats water','Energy causes evaporation'],['☁️','Condensation','Water vapour cools into tiny droplets'],['🌧️','Precipitation','Water falls as rain, snow or hail'],['🌊','Collection','Water gathers in rivers, lakes and oceans']] },
    { keys: ['electric circuit','electrical circuit','circuit'], title: 'A simple electric circuit', subtitle: 'A complete path allows electric current to flow', note: 'The bulb lights only when the circuit is closed and the components are connected correctly.', steps: [['🔋','Battery','Supplies electrical energy'],['〰️','Connecting wires','Provide a conducting path'],['💡','Bulb','Changes electrical energy into light and heat'],['🔁','Closed path','The loop returns to the battery']] },
    { keys: ['food chain','ecosystem'], title: 'A simple food chain', subtitle: 'Energy passes from one organism to another', note: 'Real ecosystems contain many connected food chains called food webs.', steps: [['🌱','Grass','Producer makes its own food'],['🦗','Grasshopper','Primary consumer'],['🐸','Frog','Secondary consumer'],['🦅','Hawk','Higher-level consumer']] },
    { keys: ['computer system','how computer works','computer components'], title: 'How a computer works', subtitle: 'Information moves through the main computer functions', note: 'Modern computers also use memory, networks and many supporting components.', steps: [['⌨️','Input','Keyboard, mouse or sensor'],['🧠','Processing','CPU works on instructions'],['🖥️','Output','Screen or speakers present results'],['💾','Storage','Files and information are saved']] },
    { keys: ['internet','computer network','networking'], title: 'How information travels online', subtitle: 'A simplified view of a web request and response', note: 'Real internet traffic may pass through many routers, networks and security systems.', steps: [['📱','Your device','Sends a request'],['📡','Router / network','Forwards data towards the internet'],['🌐','Web server','Finds or prepares the requested content'],['↩️','Response','Data returns to your device']] },
    { keys: ['digestive system','digestion'], title: 'The digestive system', subtitle: 'Food travels through organs that break it down and absorb nutrients', note: 'The liver, pancreas and gallbladder also support digestion.', steps: [['👄','Mouth','Chewing and saliva begin digestion'],['↘️','Oesophagus','Moves food to the stomach'],['🫧','Stomach','Mixes food with digestive juices'],['🧬','Small intestine','Most nutrient absorption occurs'],['➡️','Large intestine','Absorbs water and forms waste']] },
    { keys: ['solar system','planets'], title: 'Our solar system', subtitle: 'The eight planets orbit the Sun', note: 'This order is correct, but the sizes and distances are not drawn to scale.', steps: [['☀️','Sun','The star at the centre'],['☿','Mercury · Venus','The two inner planets'],['🌍','Earth · Mars','The next two rocky planets'],['🪐','Jupiter · Saturn','The two largest planets'],['🔵','Uranus · Neptune','The two outer planets']] },
    { keys: ['atom','atomic structure'], title: 'Basic atomic structure', subtitle: 'An atom has a nucleus and surrounding electrons', note: 'This is a simplified model. Electrons occupy quantum orbitals, not fixed planetary paths.', steps: [['＋','Protons','Positive charge in the nucleus'],['０','Neutrons','No electric charge in the nucleus'],['－','Electrons','Negative charge in orbitals around the nucleus']] } ,
    { keys: ['plant cell','cell structure'], title: 'Main parts of a plant cell', subtitle: 'Structures that help a plant cell stay alive and function', note: 'This is a labelled parts guide, not a scale drawing. Plant cells also contain other structures.', steps: [['🧱','Cell wall','Provides support and protection'],['🫧','Cell membrane','Controls what enters and leaves'],['🟢','Chloroplasts','Contain chlorophyll for photosynthesis'],['💧','Large vacuole','Stores cell sap and helps maintain pressure'],['🔵','Nucleus','Contains genetic material and controls cell activities']] },
    { keys: ['human heart','heart structure'], title: 'How blood flows through the heart', subtitle: 'A simplified route through the four chambers', note: 'The right side sends blood to the lungs; the left side sends oxygen-rich blood to the body.', steps: [['🩸','Body → right atrium','Blood returning from the body'],['⬇️','Right ventricle','Pumps blood to the lungs'],['🫁','Lungs → left atrium','Blood receives oxygen'],['❤️','Left ventricle','Pumps blood around the body']] },
    { keys: ['triangle','geometry'], title: 'Triangle geometry', subtitle: 'A triangle has three sides, three vertices and three interior angles', note: 'The interior angles of every Euclidean triangle add up to 180 degrees.', steps: [['A','Vertex A','One corner of the triangle'],['B','Vertex B','Second corner of the triangle'],['C','Vertex C','Third corner of the triangle'],['∠A + ∠B + ∠C','Angle sum','The three interior angles total 180°']] },
    { keys: ['respiratory system','human breathing'], title: 'The respiratory system', subtitle: 'Air travels through passages to the lungs', note: 'Gas exchange occurs in tiny air sacs called alveoli.', steps: [['👃','Nose / mouth','Air enters the body'],['↘️','Trachea','Air passes down the windpipe'],['🌿','Bronchi','Air moves into each lung'],['🫁','Alveoli','Oxygen enters blood; carbon dioxide leaves']] }
  ];

  function appendVisualAid(container, context) {
    const text = String(context || '').toLowerCase();
    const diagram = VISUAL_DIAGRAMS.find(item => item.keys.some(key => text.includes(key)));
    if (!diagram) return;
    const card = document.createElement('section');
    card.className = 'visual-aid';
    card.setAttribute('aria-label', 'Illustrated learning diagram: ' + diagram.title);
    const heading = document.createElement('div');
    heading.className = 'visual-aid-heading';
    const eyebrow = document.createElement('span');
    eyebrow.textContent = 'VISUAL LEARNING AID';
    const title = document.createElement('h3');
    title.textContent = diagram.title;
    const subtitle = document.createElement('p');
    subtitle.textContent = diagram.subtitle;
    heading.append(eyebrow, title, subtitle);
    const flow = document.createElement('div');
    flow.className = 'diagram-flow';
    diagram.steps.forEach((step, index) => {
      const node = document.createElement('div');
      node.className = 'diagram-node';
      const symbol = document.createElement('span');
      symbol.className = 'diagram-symbol';
      symbol.setAttribute('aria-hidden', 'true');
      symbol.textContent = step[0];
      const label = document.createElement('strong');
      label.textContent = step[1];
      const detail = document.createElement('small');
      detail.textContent = step[2];
      node.append(symbol, label, detail);
      flow.appendChild(node);
      if (index < diagram.steps.length - 1) {
        const arrow = document.createElement('span');
        arrow.className = 'diagram-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = '→';
        flow.appendChild(arrow);
      }
    });
    const note = document.createElement('p');
    note.className = 'diagram-note';
    note.textContent = diagram.note;
    card.append(heading, flow, note);
    container.appendChild(card);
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
      appendVisualAid(responseBubble, question);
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

  const topicFromHub = new URLSearchParams(window.location.search).get('topic');
  if (topicFromHub) input.value = 'Explain ' + topicFromHub + ' with a labelled diagram and simple step-by-step explanation.';

  document.getElementById('year').textContent = new Date().getFullYear();
})();
