(() => {
  'use strict';

  const messages = document.getElementById('messages');
  const connectionBadge = document.getElementById('assistantConnectionBadge');
  const connectionText = document.getElementById('assistantConnectionText');

  function setAssistantConnection(state, badgeText, description) {
    if (!connectionBadge || !connectionText) return;
    connectionBadge.dataset.state = state;
    connectionBadge.textContent = badgeText;
    connectionText.textContent = description;
  }
  const form = document.getElementById('chatForm');
  const aiProcessingConsent = document.getElementById('aiProcessingConsent');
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
      .replace(/\\times/g, '×').replace(/\\cdots/g, '…').replace(/\\cdot/g, '·')
      .replace(/\\leq/g, '≤').replace(/\\geq/g, '≥')
      .replace(/\\approx/g, '≈').replace(/\\pi/g, 'π')
      .replace(/\\div/g, '÷').replace(/\\pm/g, '±').replace(/\\neq|\\ne/g, '≠')
      .replace(/\\infty/g, '∞').replace(/\\sum/g, 'Σ').replace(/\\int/g, '∫')
      .replace(/\\alpha/g, 'α').replace(/\\beta/g, 'β').replace(/\\gamma/g, 'γ')
      .replace(/\\theta/g, 'θ').replace(/\\Delta/g, 'Δ').replace(/\\lambda/g, 'λ')
      .replace(/\\mu/g, 'μ').replace(/\\sigma/g, 'σ').replace(/\\omega/g, 'ω')
      .replace(/\\dots/g, '…')
      .replace(/\\(?:begin|end)\{(?:aligned|align\*?|gathered|cases)\}/g, '')
      .replace(/\\\\/g, '  ')
      .replace(/\\qquad|\\quad/g, '   ')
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

  function decodeMarkdownEntities(value) {
    const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', lbrack: '[', rbrack: ']' };
    return String(value || '').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp|lbrack|rbrack);/gi, (match, entity) => {
      const key = entity.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(named, key)) return named[key];
      const hexadecimal = key.startsWith('#x');
      const codePoint = Number.parseInt(key.slice(hexadecimal ? 2 : 1), hexadecimal ? 16 : 10);
      if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)) return match;
      return String.fromCodePoint(codePoint);
    });
  }

  function appendInline(parent, source) {
    const text = decodeMarkdownEntities(String(source || ''))
      .replace(/\\+([\\*_~#|\x60>])/g, '$1');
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
      if (line.startsWith('\\[')) {
        flushTextBlocks();
        const firstPart = line.slice(2);
        const sameLineClose = firstPart.indexOf('\\]');
        const expressionParts = [];
        if (sameLineClose >= 0) {
          expressionParts.push(firstPart.slice(0, sameLineClose));
        } else {
          let closingLine = -1;
          for (let candidate = i + 1; candidate < lines.length; candidate += 1) {
            if (lines[candidate].includes('\\]')) { closingLine = candidate; break; }
          }
          if (closingLine < 0) {
            paragraph.push(rawLine);
            continue;
          }
          expressionParts.push(firstPart);
          for (let candidate = i + 1; candidate <= closingLine; candidate += 1) {
            const closingIndex = lines[candidate].indexOf('\\]');
            expressionParts.push(closingIndex >= 0 ? lines[candidate].slice(0, closingIndex) : lines[candidate]);
          }
          i = closingLine;
        }
        const displayMath = document.createElement('div');
        displayMath.className = 'math-expression math-display';
        displayMath.setAttribute('role', 'math');
        displayMath.setAttribute('aria-label', 'Displayed mathematical expression');
        displayMath.textContent = formatMath(expressionParts.join(' '));
        container.appendChild(displayMath);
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
      if (line.startsWith('>')) {
        flushTextBlocks();
        const quote = document.createElement('blockquote');
        appendInline(quote, line.replace(/^>\s?/, ''));
        container.appendChild(quote);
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
    { keys: ['parable of the good samaritan','good samaritan','luke 10:25','luke 10:37'], title: 'The Good Samaritan · showing mercy in action', subtitle: 'Luke 10:25–37 · from seeing a person in need to giving practical care', note: 'The parable does not explain why the priest or Levite passed by. Any suggested reason, such as fear or ritual concerns, is an interpretation rather than a stated fact.', steps: [['📍','Jerusalem → Jericho','A traveller is attacked and left badly injured beside the road.'],['🚶','Priest passes by','He sees the injured traveller but goes past on the other side.'],['🚶','Levite passes by','He also sees the traveller and passes on the other side.'],['❤️','Samaritan shows compassion','He stops, treats the wounds, places the man on his animal and takes him to an inn.'],['🏠','Care is continued','He pays the innkeeper and promises to cover further costs.'],['🤝','Jesus’ lesson','The true neighbour is the one who shows mercy: “Go and do likewise.”']] },
    { keys: ['acids, bases and salts','acids bases and salts','acid base','acids and bases','neutralisation','neutralization','ph scale'], title: 'The pH scale and neutralisation', subtitle: 'Acids and bases can react to form salt and water', note: 'At about 25°C, pH below 7 is acidic, pH 7 is neutral and pH above 7 is alkaline. Never taste or touch laboratory chemicals.', steps: [['🍋','Acid','pH below 7; turns blue litmus red'],['🧪','Base / alkali','A base accepts H⁺ or produces OH⁻ in water'],['⚖️','Neutralisation','An acid reacts with a base'],['💧','Salt + water','Typical products of acid–base neutralisation']] },

    { keys: ['french greetings','basic french greetings','bonjour','bonsoir','comment allez-vous','comment allez vous','salut','french pronunciation'], title: 'French greetings: choose the right expression', subtitle: 'Daytime and evening greetings, with polite and informal ways to continue the conversation', note: 'Bonjour and bonsoir work in both polite and familiar situations. Salut is informal. The time boundary is contextual; use bonsoir when greeting someone in the evening.', steps: [['☀️','Daytime','Start with Bonjour.'],['🌙','Evening','Start with Bonsoir.'],['🤝','Polite / unfamiliar','Use Comment allez-vous ?'],['😊','Friend / familiar','Use Salut ! or Ça va ?'],['👋','Leaving','Use Au revoir.']] },
    { keys: ['arabic alphabet','arabic letters','harakat','fatḥah','fathah','kasrah','dammah','ḍammah','sukun','sukūn','short vowels in arabic','arabic short vowels'], title: 'Arabic alphabet and short vowels · الحروف والحركات', subtitle: 'Read from right to left; see how fatḥah, kasrah and ḍammah sit around ب', note: 'Arabic letters change shape with their joining position. ا د ذ ر ز و do not join to a following letter on their left. The vowel marks shown here are short vowels; long-vowel letters are a separate spelling pattern.', steps: [['ا ب ت ث','Alphabet','The 28 basic letters are read from right to left.'],['بَ','Fatḥah','A short /a/ sound; the mark is above ب.'],['بِ','Kasrah','A short /i/ sound; the mark is below ب.'],['بُ','Ḍammah','A short /u/ sound; the mark is above ب.'],['بْ','Sukūn','No short vowel follows the consonant.']] },
    { keys: ['hausa grammar','hausa language','hausa sentence','hausa comprehension','karatun hausa','harshe'], title: 'Hausa sentence structure: subject, action and object', subtitle: 'A beginner example using the present/continuous form', note: 'Hausa subject-aspect forms vary by person and tense. This diagram illustrates one common beginner pattern, not every Hausa sentence structure.', steps: [['👤','Tana','She is · subject + aspect'],['🏃','shan','Drinking · verb phrase'],['💧','ruwa','Water · object']] },
    { keys: ['yoruba alphabet','yoruba letters','yoruba language','yoruba greetings','yoruba pronunciation','ede yoruba','èdè yorùbá','ẹ káàárọ̀','báwo ni'], title: 'Yoruba alphabet, tones and everyday greetings', subtitle: 'Learn the seven oral vowels, the GB digraph, tone marks and respectful greetings', note: 'Standard Yoruba uses high, low and mid tones; the mid tone is usually unmarked. Preserve Ẹ, Ọ, Ṣ and tone marks. Greeting forms vary with relationship, time and dialect.', steps: [['A E Ẹ I O Ọ U','Seven vowels','Ẹ and Ọ are distinct letters; keep their underdots.'],['GB','Consonant digraph','GB represents a single consonant sound in Yoruba.'],['á · à · a','Three tones','High (acute), low (grave), and mid (usually unmarked).'],['Ẹ káàárọ̀','Good morning','A respectful greeting; tone marks guide pronunciation.'],['Báwo ni? · Ẹ ṣé','How are you? · Thank you','Practise a natural exchange and polite forms.']] },
    { keys: ['igbo alphabet','igbo letters','igbo language','igbo greetings','igbo pronunciation','asusu igbo','asụsụ igbo','nde wo','ndewo'], title: 'Igbo alphabet and everyday greetings', subtitle: 'Preserve Igbo letters and practise a short, respectful greeting exchange', note: 'The standard teaching alphabet is commonly presented with 36 letters. Dialect, tone and greeting usage can vary; tone marks are useful for learning even when omitted in ordinary writing.', steps: [['A–Z + digraphs','Alphabet','Notice Ị, Ọ, Ụ, Ṅ and consonant digraphs such as CH, GB, KP and NW.'],['Ndewo','Hello','A common greeting; usage varies with context and dialect.'],['Kedu?','How are you? / What?','Meaning depends on the conversation.'],['Ọ dị m mma.','I am fine.','A common response; practise the sounds and tone.'],['Daalụ · Biko','Thank you · Please','Use polite expressions in context.']] },
    { keys: ['salah','as-salah','five daily prayers','daily prayers','rak\'ah','rakah','wudhu','wudu','prayer in islam'], title: 'Salah: one rak\'ah and completion of prayer', subtitle: 'The opening Takbir, prayer postures, and the final sitting and Taslim', note: 'This diagram separates the stages of one rak\'ah from the final Tashahhud and Taslim of the complete prayer. Some details of practice differ among Islamic schools of jurisprudence.', steps: [['☝️','Opening Takbir','Begin the prayer by saying Allahu Akbar'],['🧍','Qiyam','Stand and recite the Qur\'an'],['🙇','Ruku','Bow and glorify Allah'],['🧍','I\'tidal','Stand upright after bowing'],['🤲','First Sujud','Prostrate'],['🧎','Jalsah','Sit between the two prostrations'],['🤲','Second Sujud','Prostrate again; one rak\'ah is completed'],['📿','Continue prayer','Repeat the required units; sit for Tashahhud as appropriate'],['🕊️','Final Tashahhud & Taslim','At the end, sit for Tashahhud and conclude with Taslim']] },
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
    { keys: ['orthographic projection','first angle projection','third angle projection'], title: 'Orthographic projection · first-angle example', subtitle: 'A stepped block shown in three aligned 2D views', note: 'This example uses first-angle projection: the top view is below the front view, and the right-side view is to the left. The block is 60 mm long, 40 mm high and 30 mm deep; the right-hand step is 20 mm high.', steps: [['1','Front view','A 60 mm × 40 mm stepped outline'],['2','Top view','A 60 mm × 30 mm rectangle with the step edge'],['3','Right-side view','A 30 mm × 20 mm rectangle, placed left of the front view']] },
    { keys: ['respiratory system','human breathing'], title: 'The respiratory system', subtitle: 'Air travels through passages to the lungs', note: 'Gas exchange occurs in tiny air sacs called alveoli.', steps: [['👃','Nose / mouth','Air enters the body'],['↘️','Trachea','Air passes down the windpipe'],['🌿','Bronchi','Air moves into each lung'],['🫁','Alveoli','Oxygen enters blood; carbon dioxide leaves']] },
    { keys: ['principles of democracy','principles of democratic government','democracy principles','pillars of democracy'], title: 'The five principles of democracy', subtitle: 'Five connected principles help make government representative, lawful and accountable', note: 'Human rights and constitutional government support all five principles. Majority decisions must still respect the rights of minorities.', steps: [['🗳️','Citizen participation','People vote, speak, organise and take part in public decisions.'],['✓','Free and fair elections','Voters choose leaders in regular, competitive elections without intimidation.'],['⚖️','Rule of law','Everyone, including public officials, is subject to the law.'],['👥','Majority rule + minority rights','The majority decides many issues while basic minority rights remain protected.'],['🔎','Transparency + accountability','Government explains decisions, shares public information and answers for its actions.']] },
    { keys: ['double-entry bookkeeping','double entry bookkeeping','double-entry book-keeping','double entry book-keeping','double entry system','double-entry system'], title: 'Double-entry bookkeeping · equal debit and credit', subtitle: 'Every transaction has two or more entries, and total debits equal total credits', note: 'Debit means the left side and credit means the right side. Increases in assets and expenses are debits; increases in liabilities, capital and income are credits. The correct account depends on the transaction.', steps: [['1','Identify accounts','Find every account affected by the transaction.'],['2','Classify accounts','Decide whether each account is an asset, expense, liability, capital or income.'],['3','Apply debit and credit','Use the rules for increases and decreases in each account.'],['4','Balance the entry','Make sure total debit equals total credit.']] },


    { keys: ['trading account','trading profit','gross profit','cost of goods sold','cost of sales'], title: 'Trading account · calculating gross profit', subtitle: 'Find net sales, cost of sales and gross profit for an accounting period', note: 'Traditional sole-trader format: show the period clearly. Net sales = sales less returns inwards. Cost of sales = opening inventory + net purchases + carriage inwards (where relevant) - closing inventory. Closing inventory is also a current asset at period end.', steps: [['1','Net sales','Sales less returns inwards.'],['2','Net purchases','Purchases less returns outwards.'],['3','Cost of sales','Opening inventory + net purchases + direct carriage inwards - closing inventory.'],['4','Gross profit','Net sales less cost of sales.']] },
    { keys: ['profit and loss account','profit or loss account','income statement','net profit','net loss'], title: 'Profit and loss account · net profit or loss', subtitle: 'Start with gross profit, include other income and deduct period expenses', note: 'Separate operating expenses from cost of sales. Apply accruals, prepayments and depreciation consistently. Drawings are not an expense; capital expenditure is not an ordinary revenue expense.', steps: [['1','Bring down gross profit','Use the result from the trading account.'],['2','Add other income','Include income earned in the period.'],['3','Deduct expenses','Include relevant administrative, selling, distribution and finance costs.'],['4','Find net result','Other income + gross profit - expenses = net profit or loss.']] },
    { keys: ['balance sheet','statement of financial position','financial position statement','assets liabilities capital'], title: 'Balance sheet · statement of financial position', subtitle: 'Show what the business owns and owes at a particular date', note: 'Use the stated traditional or modern format consistently. The accounting equation is Assets = Equity + Liabilities. Closing inventory appears as a current asset; drawings reduce capital and profit increases it.', steps: [['1','Non-current assets','Show cost and accumulated depreciation or net carrying amount.'],['2','Current assets','Inventory, receivables, cash and other short-term assets.'],['3','Equity and liabilities','Capital adjusted for profit and drawings, plus liabilities.'],['4','Check equation','Total assets must equal total equity and liabilities.']] },
    { keys: ['manufacturing account','cost of production','prime cost','work in progress','factory overhead'], title: 'Manufacturing account · cost of production', subtitle: 'Calculate the cost of goods manufactured in the factory', note: 'Raw materials consumed = opening raw materials + net purchases + carriage inwards (if relevant) - closing raw materials. Prime cost adds direct labour and direct expenses. Add factory production overheads and adjust work-in-progress where required. Exclude office and selling expenses from factory cost.', steps: [['1','Materials consumed','Opening raw materials + net purchases + direct carriage - closing raw materials.'],['2','Prime cost','Materials consumed + direct wages + other direct expenses.'],['3','Factory cost','Prime cost + production overheads.'],['4','Cost of production','Adjust for opening and closing work-in-progress as the required format directs.']] },
    { keys: ['departmental accounts','departmental trading account','departmental profit','interdepartmental transfer'], title: 'Departmental accounts · comparing departments', subtitle: 'Calculate each department’s result and allocate shared costs fairly', note: 'Use separate departmental trading results. Allocate common expenses on a rational, stated and consistently applied basis (for example floor area, staff numbers, sales or measured usage). Record interdepartmental transfers and eliminate internal transfers in whole-business totals; consider unrealised profit in closing inventory when required.', steps: [['1','Separate direct items','Assign each department’s sales, purchases, inventory and direct costs.'],['2','Calculate gross results','Prepare a trading result for each department.'],['3','Allocate common costs','State and apply a suitable allocation basis consistently.'],['4','Consolidate','Add departmental results and account for internal transfers correctly.']] },
    { keys: ['suspense account','suspense accounts','correction of errors','errors disclosed by trial balance','errors not disclosed by trial balance'], title: 'Suspense account · temporary error-clearing account', subtitle: 'Use it only for a trial-balance difference pending investigation', note: 'A suspense account is temporary, not a normal permanent asset, liability, income or expense. Correct each error with a journal entry; post the suspense side only where the original difference was placed there. When all relevant errors are corrected, the suspense account should clear to nil.', steps: [['1','Find the difference','Check the trial balance and identify the one-sided discrepancy.'],['2','Open suspense temporarily','Use it only to make the trial balance agree pending investigation.'],['3','Correct each error','Prepare journal entries with the proper debit and credit sides.'],['4','Clear and verify','Post suspense corrections and confirm its balance is nil.']] },
    { keys: ['journal entries','journal entry','general journal','books of original entry','source documents'], title: 'Journal entries · recording transactions', subtitle: 'Record each transaction with equal debit and credit amounts', note: 'A journal is a book of original entry. Use the actual transaction date, account names, amounts and a concise narration; source documents provide evidence.', steps: [['1','Read the source','Identify the transaction and supporting document.'],['2','Identify accounts','Name every account affected.'],['3','Apply Dr / Cr','Classify accounts and record the correct sides.'],['4','Check totals','Total debits must equal total credits.']] },
    { keys: ['ledger posting','posting to the ledger','ledger accounts','t accounts','t-account'], title: 'Ledger posting · T-accounts', subtitle: 'Transfer journal entries into the individual accounts', note: 'Post debits to the debit side and credits to the credit side of the correct ledger accounts. Balance accounts when required; balance c/d and b/d are carried balances, not new transactions.', steps: [['1','Open accounts','Use a separate ledger account for each account title.'],['2','Post entries','Transfer date, details, amount and cross-reference.'],['3','Balance','Find the difference between debit and credit totals.'],['4','Carry forward','Bring the balance down to the next accounting period.']] },
    { keys: ['trial balance','errors not disclosed by trial balance','errors disclosed by trial balance'], title: 'Trial balance · checking ledger balances', subtitle: 'List debit and credit balances at a particular date', note: 'Equal totals do not prove that the books are completely error-free. Errors of omission, principle, original entry, reversal and compensating errors may leave totals agreeing.', steps: [['1','Extract balances','Take each ledger balance at the stated date.'],['2','Classify columns','Place debit balances and credit balances correctly.'],['3','Add columns','Calculate total debits and total credits.'],['4','Investigate','If totals differ, check posting, additions and balances.']] },
    { keys: ['cash book','three column cash book','two column cash book','petty cash','imprest system'], title: 'Cash book · cash, bank and petty cash', subtitle: 'Record money received and paid by the business', note: 'A cash book may include cash, bank and discount columns. A petty cash book often uses the imprest system; contra entries record transfers between cash and bank.', steps: [['1','Record receipts','Enter money received on the debit side.'],['2','Record payments','Enter money paid on the credit side.'],['3','Mark contra entries','Identify transfers between cash and bank.'],['4','Reconcile petty cash','Restore the imprest amount using supported vouchers.']] },
    { keys: ['bank reconciliation','bank reconciliation statement','reconcile bank statement'], title: 'Bank reconciliation · matching balances', subtitle: 'Explain and reconcile differences between the cash book and bank statement', note: 'First update the cash book for bank-originated items not yet recorded. Then reconcile timing differences such as unpresented cheques and deposits not yet credited. State whether the starting balance is favourable or an overdraft.', steps: [['1','Compare records','Compare the cash-book bank column with the statement.'],['2','Update cash book','Record charges, direct credits, standing orders and dishonoured cheques.'],['3','List timing items','Identify unpresented cheques and deposits in transit.'],['4','Prepare statement','Reconcile from a clearly stated favourable or overdraft balance.']] },
    { keys: ['income statement','statement of financial position','financial statements','profit and loss account','trading account'], title: 'Financial statements · profit and position', subtitle: 'Summarise business performance and financial position', note: 'The income statement covers a period; the statement of financial position is at a specific date. Profit is not the same as cash. Show workings for inventory, accruals, prepayments and depreciation when details are supplied.', steps: [['1','Classify items','Separate income, expenses, assets, liabilities and equity.'],['2','Calculate result','Prepare revenue and expense workings to find profit or loss.'],['3','Adjust carefully','Apply only supported adjustments such as closing inventory or accruals.'],['4','Show position','Present assets, liabilities and owner’s equity at the reporting date.']] },
    { keys: ['demand and supply','demand curve','supply curve','market equilibrium','law of demand','law of supply'], title: 'Demand and supply · market equilibrium', subtitle: 'The downward-sloping demand curve and upward-sloping supply curve meet at equilibrium', note: 'Above the equilibrium price, quantity supplied exceeds quantity demanded (surplus). Below it, quantity demanded exceeds quantity supplied (shortage). A change in the good’s own price causes movement along a curve; other factors can shift the whole curve.', steps: [['📉','Demand (D)','As price rises, quantity demanded usually falls.'],['📈','Supply (S)','As price rises, quantity supplied usually rises.'],['⚖️','Equilibrium (E)','Quantity demanded equals quantity supplied.']] },
    { keys: ['literary devices','literary device','figures of speech','simile','metaphor','personification','alliteration','onomatopoeia','hyperbole','symbolism','irony'], title: 'Literary devices and their effects', subtitle: 'Writers make deliberate language choices to shape meaning and a reader’s response', note: 'Devices can create different effects, including imagery, sound, rhythm, emphasis, humour, tension and irony. Their effect depends on context; this diagram is a guide, not a fixed formula.', steps: [['🖼️','Figurative language','Simile, metaphor, personification and hyperbole'],['🔊','Sound devices','Alliteration, assonance, consonance and onomatopoeia'],['🔁','Pattern and meaning','Repetition, symbolism, irony and contrast'],['📖','Read in context','Identify the words, explain the effect and support the interpretation with textual evidence.']] },
    { keys: ['home trade','domestic trade','internal trade','foreign trade','international trade','import trade','export trade','entrepot trade','entrepôt trade'], title: 'Home trade and foreign trade', subtitle: 'Trade is classified by whether buying and selling takes place within one country or across national borders', note: 'Home trade takes place within one country and commonly involves wholesalers and retailers. Foreign trade takes place between countries and includes imports, exports and entrepôt trade. The diagram shows the main classifications, not every possible trading channel.', steps: [['🏠','Home trade','Within one country: wholesale trade and retail trade.'],['🌍','Foreign trade','Between countries: import, export and entrepôt trade.'],['📦','Import','Goods or services enter a country from abroad.'],['🚢','Export / entrepôt','Exports go abroad; entrepôt goods are imported for re-export.']] },
  ];

  function createLiteraryDevicesDiagram() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 900 590');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Literary devices diagram. Writers choose figurative language such as simile, metaphor and personification; sound devices such as alliteration, assonance and onomatopoeia; and pattern or meaning devices such as repetition, symbolism, irony and contrast. Readers identify the words, explain their effect in context and support interpretations with evidence.');
    svg.classList.add('literary-devices-diagram');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs || {}).forEach(([key, val]) => node.setAttribute(key, val));
      if (value !== undefined && value !== null) node.textContent = value;
      svg.appendChild(node);
      return node;
    };
    const label = (x, y, value, size = 16, fill = '#153c5b', weight = 700) =>
      add('text', { x, y, 'text-anchor': 'middle', 'font-size': size, fill, 'font-weight': weight }, value);
    const multiline = (x, y, lines, size = 14, fill = '#52677b', weight = 600, gap = 23) =>
      lines.forEach((line, index) => label(x, y + index * gap, line, size, fill, weight));
    add('rect', { x: 0, y: 0, width: 900, height: 590, rx: 18, fill: '#f7fafc' });
    add('rect', { x: 110, y: 24, width: 680, height: 66, rx: 12, fill: '#153c5b' });
    label(450, 53, 'THE WRITER’S LANGUAGE CHOICES', 22, '#ffffff', 800);
    label(450, 76, 'Literary devices shape meaning and the reader’s response', 14, '#e5f1f8', 600);
    const groups = [
      { x: 35, title: 'FIGURATIVE LANGUAGE', color: '#e6f3fb', items: ['Simile · “brave as a lion”', 'Metaphor · “time is a thief”', 'Personification · “wind whispered”', 'Hyperbole · deliberate exaggeration'] },
      { x: 322, title: 'SOUND DEVICES', color: '#e8f5ee', items: ['Alliteration · “wild winds”', 'Assonance · repeated vowel sounds', 'Consonance · repeated consonant sounds', 'Onomatopoeia · “buzz”, “bang”'] },
      { x: 609, title: 'PATTERN & MEANING', color: '#fff2d8', items: ['Repetition · repeated words or ideas', 'Symbolism · an object suggests an idea', 'Irony · contrast between expectation and reality', 'Contrast · differences placed together'] }
    ];
    groups.forEach(group => {
      add('rect', { x: group.x, y: 125, width: 256, height: 255, rx: 12, fill: group.color, stroke: '#b8cbd8', 'stroke-width': 2 });
      label(group.x + 128, 158, group.title, 15, '#153c5b', 800);
      group.items.forEach((item, index) => {
        add('circle', { cx: group.x + 19, cy: 195 + index * 48, r: 5, fill: '#168477' });
        add('text', { x: group.x + 32, y: 200 + index * 48, 'font-size': 12.5, fill: '#29465d', 'font-weight': 600 }, item);
      });
    });
    add('path', { d: 'M450 91 L450 112 M163 380 L163 411 L450 411 M450 380 L450 411 M737 380 L737 411 L450 411', fill: 'none', stroke: '#7892a5', 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    add('path', { d: 'M441 402 L450 414 L459 402', fill: 'none', stroke: '#7892a5', 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    add('rect', { x: 95, y: 435, width: 710, height: 105, rx: 12, fill: '#ffffff', stroke: '#9eb4c3', 'stroke-width': 2 });
    label(450, 466, 'HOW TO ANALYSE A DEVICE', 18, '#153c5b', 800);
    multiline(450, 494, ['1. Identify the exact word, phrase or pattern.', '2. Name the device and explain its effect in this particular context.', '3. Support your interpretation with a quotation or precise textual reference.'], 14, '#52677b', 600, 21);
    label(450, 570, 'A device does not always create imagery: effects may include sound, rhythm, emphasis, mood or irony.', 12.5, '#52677b', 600);
    return svg;
  }

  function createGoodSamaritanDiagram() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 900 430');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Good Samaritan parable diagram: on the road from Jerusalem to Jericho, a traveller is attacked and left injured. A priest and a Levite pass by. A Samaritan stops, treats the wounds, takes the traveller to an inn and pays for continued care. Jesus teaches, Go and do likewise.');
    svg.classList.add('good-samaritan-diagram');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs || {}).forEach(([key, val]) => node.setAttribute(key, val));
      if (value !== undefined) node.textContent = value;
      svg.appendChild(node);
      return node;
    };
    const label = (x, y, value, size = 16, fill = '#153c5b', weight = 700) => add('text', { x, y, 'text-anchor': 'middle', 'font-size': size, fill, 'font-weight': weight }, value);
    const box = (x, y, w, h, title, detail, fill) => {
      add('rect', { x, y, width: w, height: h, rx: 13, fill, stroke: '#9fb4c3', 'stroke-width': 2 });
      label(x + w / 2, y + 29, title, 16, '#153c5b', 800);
      label(x + w / 2, y + 54, detail, 12.5, '#52677b', 600);
    };
    add('rect', { x: 0, y: 0, width: 900, height: 430, rx: 16, fill: '#f7fafc' });
    box(30, 28, 190, 72, 'JERUSALEM', 'Journey begins', '#e7f1fa');
    box(680, 28, 190, 72, 'JERICHO', 'Destination', '#e7f1fa');
    add('path', { d: 'M220 64 C340 30 540 100 680 64', fill: 'none', stroke: '#c49a62', 'stroke-width': 15, 'stroke-linecap': 'round' });
    label(450, 35, 'ROAD FROM JERUSALEM TO JERICHO', 13, '#79552e', 800);
    box(28, 145, 190, 86, 'INJURED TRAVELLER', 'Robbed and left badly hurt', '#fde9e7');
    box(250, 145, 185, 86, 'PRIEST', 'Sees him · passes by', '#fff2d8');
    box(465, 145, 185, 86, 'LEVITE', 'Sees him · passes by', '#fff2d8');
    box(680, 145, 190, 86, 'SAMARITAN', 'Sees him · feels compassion', '#e4f4eb');
    add('path', { d: 'M218 188 L245 188 M435 188 L460 188 M650 188 L675 188', fill: 'none', stroke: '#7892a5', 'stroke-width': 2.5, 'stroke-linecap': 'round' });
    add('path', { d: 'M665 180 L677 188 L665 196', fill: 'none', stroke: '#7892a5', 'stroke-width': 2.5 });
    box(115, 280, 300, 78, 'PRACTICAL HELP', 'Bandages · oil and wine · own transport', '#e7f1fa');
    box(485, 280, 300, 78, 'CONTINUED CARE', 'Takes him to an inn · pays · promises more', '#e4f4eb');
    add('path', { d: 'M775 232 L775 260 L635 260 L635 275 M775 260 L265 260 L265 275', fill: 'none', stroke: '#168477', 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    label(450, 398, 'JESUS’ INSTRUCTION: “GO AND DO LIKEWISE” · SHOW MERCY THROUGH ACTION', 16, '#153c5b', 800);
    return svg;
  }

  function createSalahDiagram() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 900 560');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Salah diagram: opening Takbir, standing Qiyam, bowing Ruku, standing I tidal, first prostration Sujud, sitting Jalsah, second prostration Sujud completing one rakah, then continuing the required units and completing the whole prayer with final Tashahhud and Taslim.');
    svg.classList.add('salah-sequence-diagram');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs || {}).forEach(([key, val]) => node.setAttribute(key, val));
      if (value !== undefined) node.textContent = value;
      svg.appendChild(node);
      return node;
    };
    const label = (x, y, value, size = 16, fill = '#153c5b', weight = 700) =>
      add('text', { x, y, 'text-anchor': 'middle', 'font-size': size, fill, 'font-weight': weight }, value);
    const box = (x, y, w, h, title, detail, fill) => {
      add('rect', { x, y, width: w, height: h, rx: 13, fill, stroke: '#9fb4c3', 'stroke-width': 2 });
      label(x + w / 2, y + 28, title, 16);
      label(x + w / 2, y + 52, detail, 12, '#52677b', 600);
    };
    add('rect', { x: 0, y: 0, width: 900, height: 560, rx: 18, fill: '#f7fafc' });
    label(450, 34, 'ONE RAK\'AH · THE MAIN POSTURE SEQUENCE', 20);
    const nodes = [
      [25, 65, '1 · OPENING TAKBIR', 'Allahu Akbar', '#e7f1fa'],
      [245, 65, '2 · QIYAM', 'Standing and recitation', '#e7f1fa'],
      [465, 65, '3 · RUKU', 'Bowing', '#fff2d8'],
      [685, 65, '4 · I\'TIDAL', 'Standing upright', '#e7f1fa'],
      [135, 190, '5 · FIRST SUJUD', 'Prostration', '#e4f4eb'],
      [355, 190, '6 · JALSAH', 'Sitting between prostrations', '#e7f1fa'],
      [575, 190, '7 · SECOND SUJUD', 'Prostration; rak\'ah completed', '#e4f4eb']
    ];
    nodes.forEach(n => box(n[0], n[1], 190, 76, n[2], n[3], n[4]));
    const line = (d) => add('path', { d, fill: 'none', stroke: '#168477', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    line('M215 103 L240 103 M435 103 L460 103 M655 103 L680 103');
    line('M780 141 L780 164 L230 164 L230 185 M325 228 L350 228 M545 228 L570 228');
    label(450, 310, 'AFTER ONE RAK\'AH', 17, '#153c5b', 800);
    box(75, 335, 340, 78, 'CONTINUE THE PRAYER', 'Stand for the next rak\'ah when required', '#e7f1fa');
    box(485, 335, 340, 78, 'AT THE END OF THE PRAYER', 'Final sitting: Tashahhud and blessings', '#fff2d8');
    line('M670 266 L670 310 L245 310 L245 330 M670 310 L655 330');
    box(245, 455, 410, 76, 'TASLIM · CONCLUSION', 'Conclude the prayer with the greeting of peace', '#e4f4eb');
    line('M655 413 L655 438 L450 438 L450 450');
    label(450, 548, 'The final Tashahhud and Taslim conclude the complete prayer—not every rak\'ah.', 13, '#52677b', 600);
    return svg;
  }

  function createTradeDiagram() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 820 520');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Trade classification diagram. Commerce includes trade and aids to trade. Trade divides into home trade, which includes wholesale and retail, and foreign trade, which includes import, export and entrepot trade.');
    svg.classList.add('trade-classification-diagram');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs || {}).forEach(([key, val]) => node.setAttribute(key, val));
      if (value) node.textContent = value;
      svg.appendChild(node);
      return node;
    };
    const label = (x, y, value, size = 17, fill = '#153c5b', weight = 700) =>
      add('text', { x, y, 'text-anchor': 'middle', 'font-size': size, fill, 'font-weight': weight }, value);
    const box = (x, y, w, h, title, detail, fill) => {
      add('rect', { x, y, width: w, height: h, rx: 12, fill, stroke: '#9fb4c3', 'stroke-width': 2 });
      label(x + w / 2, y + 30, title, 17, '#153c5b', 800);
      if (detail) label(x + w / 2, y + 56, detail, 13, '#52677b', 600);
    };
    const link = (x1, y1, x2, y2) => add('path', { d: `M${x1} ${y1} V${(y1+y2)/2} H${x2} V${y2}`, fill: 'none', stroke: '#668397', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    add('rect', { x: 0, y: 0, width: 820, height: 520, rx: 18, fill: '#f7fafc' });
    box(285, 18, 250, 66, 'COMMERCE', 'Trade + aids to trade', '#e5eef6');
    box(35, 125, 300, 72, 'TRADE', 'Buying and selling', '#dcefe9');
    box(485, 125, 300, 72, 'AIDS TO TRADE', 'Banking · transport · insurance · etc.', '#fff0d5');
    link(410, 84, 185, 125); link(410, 84, 635, 125);
    box(35, 250, 350, 82, 'HOME TRADE', 'Within one country', '#e5f1fb');
    box(435, 250, 350, 82, 'FOREIGN TRADE', 'Between different countries', '#f0eafb');
    link(185, 197, 210, 250); link(185, 197, 610, 250);
    box(35, 385, 160, 75, 'WHOLESALE', 'Bulk → retailers', '#e8f5ee');
    box(225, 385, 160, 75, 'RETAIL', 'To final consumers', '#e8f5ee');
    box(435, 385, 105, 75, 'IMPORT', 'Into country', '#fcece7');
    box(550, 385, 105, 75, 'EXPORT', 'Out of country', '#fcece7');
    box(665, 385, 120, 75, 'ENTREPÔT', 'Import → re-export', '#fcece7');
    link(210, 332, 115, 385); link(210, 332, 305, 385);
    link(610, 332, 487, 385); link(610, 332, 602, 385); link(610, 332, 725, 385);
    label(410, 495, 'Classify trade by the location of buyer and seller—not simply by currency.', 14, '#52677b', 600);
    return svg;
  }

  function createDoubleEntryDiagram() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 820 500');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Double-entry bookkeeping example: owner introduces 50,000 naira cash. Debit Cash 50,000 naira and credit Capital 50,000 naira. Debits equal credits.');
    svg.classList.add('double-entry-diagram');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs || {}).forEach(([key, val]) => node.setAttribute(key, val));
      if (value) node.textContent = value;
      svg.appendChild(node);
      return node;
    };
    const label = (x,y,value,size=18,fill='#153c5b',weight=700,anchor='middle') =>
      add('text',{x,y,'text-anchor':anchor,'font-size':size,fill,'font-weight':weight},value);
    add('rect',{x:0,y:0,width:820,height:500,rx:18,fill:'#f7fafc'});
    label(410,42,'WORKED EXAMPLE: OWNER INTRODUCES ₦50,000 CASH',21,'#153c5b',800);
    label(410,76,'One transaction · two equal entries',16,'#52677b',600);
    const accounts=[
      {x:55,title:'CASH ACCOUNT',side:'DEBIT (Dr.)',amount:'₦50,000',desc:'Asset increases',color:'#e6f3fb'},
      {x:435,title:'CAPITAL ACCOUNT',side:'CREDIT (Cr.)',amount:'₦50,000',desc:'Owner’s equity increases',color:'#e8f5ee'}
    ];
    accounts.forEach(account=>{
      add('rect',{x:account.x,y:115,width:330,height:235,rx:12,fill:'#ffffff',stroke:'#b8cbd8','stroke-width':2});
      add('rect',{x:account.x,y:115,width:330,height:48,rx:10,fill:account.color});
      label(account.x+165,146,account.title,18,'#153c5b',800);
      add('line',{x1:account.x+165,y1:163,x2:account.x+165,y2:310,stroke:'#8ba1b2','stroke-width':2});
      label(account.x+82,194,account.side,16,'#168477',800);
      label(account.x+247,194,account.side.includes('DEBIT')?'CREDIT (Cr.)':'DEBIT (Dr.)',16,'#52677b',700);
      if(account.side.includes('DEBIT')){
        label(account.x+82,238,account.amount,22,'#153c5b',800);
        label(account.x+82,267,'Cash received',14,'#52677b',600);
      } else {
        label(account.x+247,238,account.amount,22,'#153c5b',800);
        label(account.x+247,267,'Capital introduced',14,'#52677b',600);
      }
      label(account.x+165,330,account.desc,14,'#52677b',600);
    });
    label(410,390,'TOTAL DEBITS  =  TOTAL CREDITS',21,'#168477',800);
    label(410,422,'₦50,000  =  ₦50,000',24,'#153c5b',800);
    label(410,468,'The accounting equation remains balanced: Assets = Liabilities + Owner’s Equity',14,'#52677b',600);
    return svg;
  }

  function createDemocracyDiagram() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 900 510');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Diagram of democracy: a democratic government supported by five pillars: citizen participation, free and fair elections, rule of law, majority rule with minority rights, and transparency and accountability. The foundation is the constitution and fundamental human rights.');
    svg.classList.add('democracy-diagram');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs || {}).forEach(([key, val]) => node.setAttribute(key, val));
      if (value) node.textContent = value;
      svg.appendChild(node);
      return node;
    };
    const label = (x, y, value, size = 17, fill = '#153c5b', weight = 700) =>
      add('text', { x, y, 'text-anchor': 'middle', 'font-size': size, fill, 'font-weight': weight }, value);
    add('rect', { x: 0, y: 0, width: 900, height: 510, rx: 18, fill: '#f7fafc' });
    add('rect', { x: 105, y: 35, width: 690, height: 75, rx: 13, fill: '#153c5b' });
    label(450, 66, 'DEMOCRATIC GOVERNMENT', 25, '#ffffff', 800);
    label(450, 91, 'Power belongs to the people', 16, '#e5f1f8', 600);
    const pillars = [
      { x: 115, title: ['Citizen', 'participation'], detail: 'People take part', color: '#e6f3fb' },
      { x: 250, title: ['Free and fair', 'elections'], detail: 'Choose leaders', color: '#e8f5ee' },
      { x: 385, title: ['Rule of', 'law'], detail: 'Law applies to all', color: '#fff2d8' },
      { x: 520, title: ['Majority rule', '+ minority rights'], detail: 'Rights are protected', color: '#f0eafb' },
      { x: 655, title: ['Transparency', '+ accountability'], detail: 'Leaders answer', color: '#fbece8' }
    ];
    pillars.forEach((pillar, index) => {
      add('rect', { x: pillar.x, y: 145, width: 120, height: 220, rx: 9, fill: pillar.color, stroke: '#b8cbd8', 'stroke-width': 2 });
      add('rect', { x: pillar.x - 5, y: 135, width: 130, height: 18, rx: 5, fill: '#168477' });
      label(pillar.x + 60, 205, pillar.title[0], 15);
      label(pillar.x + 60, 228, pillar.title[1], 15);
      label(pillar.x + 60, 280, pillar.detail, 12, '#52677b', 600);
      label(pillar.x + 60, 330, String(index + 1), 18, '#168477', 800);
    });
    add('rect', { x: 95, y: 375, width: 710, height: 85, rx: 12, fill: '#fcefc9', stroke: '#e2c879', 'stroke-width': 2 });
    label(450, 408, 'SUPPORTING FOUNDATION', 18, '#6c5011', 800);
    label(450, 435, 'Constitution  •  Fundamental human rights  •  Independent institutions', 15, '#5d4b22', 650);
    label(450, 488, 'All five principles work together; none alone makes a democracy complete.', 14, '#52677b', 600);
    return svg;
  }

  function createDemandSupplyDiagram() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 760 500');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Demand and supply graph. Price is on the vertical axis and quantity on the horizontal axis. Demand slopes downward, supply slopes upward, and they intersect at equilibrium E. Dotted guides mark equilibrium price and quantity.');
    svg.classList.add('demand-supply-diagram');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs || {}).forEach(([key, val]) => node.setAttribute(key, val));
      if (value) node.textContent = value;
      svg.appendChild(node);
      return node;
    };
    const label = (x, y, value, size = 17, anchor = 'middle', fill = '#153c5b', weight = 700) =>
      add('text', { x, y, 'text-anchor': anchor, 'font-size': size, fill, 'font-weight': weight }, value);
    add('rect', { x: 0, y: 0, width: 760, height: 500, rx: 16, fill: '#f7fafc' });
    // Axes: price vertically, quantity horizontally.
    add('path', { d: 'M105 420 L105 55 M105 420 L700 420', fill: 'none', stroke: '#183d59', 'stroke-width': 3, 'stroke-linecap': 'round' });
    add('path', { d: 'M96 68 L105 52 L114 68 M684 411 L702 420 L684 429', fill: 'none', stroke: '#183d59', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    label(52, 78, 'Price', 18); label(52, 101, '(P)', 15);
    label(690, 455, 'Quantity (Q)', 17, 'end');
    // Demand falls and supply rises; both intersect at E.
    add('path', { d: 'M165 105 L625 365', fill: 'none', stroke: '#bd5a45', 'stroke-width': 5, 'stroke-linecap': 'round' });
    add('path', { d: 'M165 365 L625 105', fill: 'none', stroke: '#168477', 'stroke-width': 5, 'stroke-linecap': 'round' });
    // Equilibrium at the intersection, with guides to both axes.
    add('line', { x1: 395, y1: 235, x2: 105, y2: 235, stroke: '#647b8d', 'stroke-width': 2, 'stroke-dasharray': '7 7' });
    add('line', { x1: 395, y1: 235, x2: 395, y2: 420, stroke: '#647b8d', 'stroke-width': 2, 'stroke-dasharray': '7 7' });
    add('circle', { cx: 395, cy: 235, r: 8, fill: '#183d59', stroke: '#fff', 'stroke-width': 3 });
    label(410, 215, 'E', 20, 'start');
    label(82, 241, 'Pₑ', 15, 'end'); label(395, 447, 'Qₑ', 15);
    label(635, 374, 'D', 21, 'start', '#bd5a45', 800);
    label(635, 104, 'S', 21, 'start', '#168477', 800);
    label(260, 75, 'Supply (S)', 16, 'middle', '#168477', 750);
    label(540, 330, 'Demand (D)', 16, 'middle', '#bd5a45', 750);
    label(250, 160, 'Surplus above Pₑ', 14, 'middle', '#52677b', 600);
    label(540, 270, 'Shortage below Pₑ', 14, 'middle', '#52677b', 600);
    label(105, 475, '0', 14, 'middle', '#52677b', 600);
    return svg;
  }

  function createOrthographicDiagram() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 760 620');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'First-angle orthographic projection of a stepped block: front view above, top view below, and right-side view to the left of the front view.');
    svg.classList.add('orthographic-diagram');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs || {}).forEach(([key, val]) => node.setAttribute(key, val));
      if (value) node.textContent = value;
      svg.appendChild(node);
      return node;
    };
    const text = (x, y, value, size = 16, weight = 650, anchor = 'middle') =>
      add('text', { x, y, 'text-anchor': anchor, 'font-size': size, 'font-weight': weight, fill: '#153c5b' }, value);
    add('rect', { x: 0, y: 0, width: 760, height: 620, rx: 16, fill: '#f7fafc' });
    text(380, 34, 'FIRST-ANGLE PROJECTION', 19, 800);
    text(150, 205, 'RIGHT-SIDE VIEW', 15, 750);
    text(480, 82, 'FRONT VIEW', 15, 750);
    text(480, 420, 'TOP VIEW', 15, 750);
    // Right-side view: depth 30 mm × the 20 mm height of the low end.
    add('rect', { x: 60, y: 230, width: 180, height: 120, fill: '#e8f2f8', stroke: '#183d59', 'stroke-width': 4 });
    // Front elevation: 60 mm long × 40 mm high, with a 20 mm high step at the right.
    add('path', { d: 'M300 350 L300 110 L540 110 L540 230 L660 230 L660 350 Z', fill: '#e8f2f8', stroke: '#183d59', 'stroke-width': 4, 'stroke-linejoin': 'round' });
    // Plan: 60 mm × 30 mm; the line at 40 mm marks the change in height.
    add('rect', { x: 300, y: 450, width: 360, height: 120, fill: '#e8f2f8', stroke: '#183d59', 'stroke-width': 4 });
    add('line', { x1: 540, y1: 450, x2: 540, y2: 570, stroke: '#183d59', 'stroke-width': 3 });
    // Light projection guides show alignment without confusing the visible outlines.
    add('line', { x1: 300, y1: 360, x2: 300, y2: 440, stroke: '#8aa4b7', 'stroke-width': 1.8, 'stroke-dasharray': '6 6' });
    add('line', { x1: 540, y1: 360, x2: 540, y2: 440, stroke: '#8aa4b7', 'stroke-width': 1.8, 'stroke-dasharray': '6 6' });
    add('line', { x1: 250, y1: 230, x2: 290, y2: 230, stroke: '#8aa4b7', 'stroke-width': 1.8, 'stroke-dasharray': '5 5' });
    text(480, 600, 'Front: 60 × 40 mm  |  Top: 60 × 30 mm  |  Right side: 30 × 20 mm', 14, 650);
    text(150, 375, '30 × 20 mm', 13, 600);
    text(480, 385, '60 × 40 mm', 13, 600);
    text(480, 515, '60 × 30 mm', 13, 600);
    return svg;
  }

  function createFrenchGreetingsDiagram() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 840 440');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'French greeting decision diagram. During daytime say Bonjour; in the evening say Bonsoir. For a teacher, elder or unfamiliar person continue with Comment allez-vous. With a friend use Salut or Ça va. When leaving say Au revoir.');
    svg.classList.add('french-greetings-diagram');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs || {}).forEach(([key, val]) => node.setAttribute(key, val));
      if (value) node.textContent = value;
      svg.appendChild(node);
      return node;
    };
    const label = (x, y, value, size = 18, fill = '#153c5b', weight = 700) =>
      add('text', { x, y, 'text-anchor': 'middle', 'font-size': size, fill, 'font-weight': weight }, value);
    const box = (x, y, w, h, title, detail, fill, titleSize = 19) => {
      add('rect', { x, y, width: w, height: h, rx: 13, fill, stroke: '#b8cbd8', 'stroke-width': 2 });
      label(x + w / 2, y + 31, title, titleSize, '#153c5b', 800);
      label(x + w / 2, y + 59, detail, 14, '#52677b', 600);
    };
    add('rect', { x: 0, y: 0, width: 840, height: 440, rx: 18, fill: '#f7fafc' });
    label(420, 38, 'WHEN DO YOU GREET SOMEONE?', 21, '#153c5b', 800);
    box(35, 72, 365, 75, '☀️ DAYTIME', 'Morning and afternoon', '#e6f3fb');
    box(440, 72, 365, 75, '🌙 EVENING', 'When evening begins', '#f0eafb');
    box(35, 177, 365, 75, 'BONJOUR', 'Hello / Good morning / Good afternoon', '#e8f5ee', 23);
    box(440, 177, 365, 75, 'BONSOIR', 'Good evening', '#fff0d9', 23);
    add('path', { d: 'M217 147 V177 M622 147 V177', fill: 'none', stroke: '#168477', 'stroke-width': 3 });
    box(35, 282, 175, 88, 'POLITE', 'Teacher · elder\nnew acquaintance', '#e6f3fb', 17);
    box(225, 282, 175, 88, 'FRIENDLY', 'Friend · classmate', '#e8f5ee', 17);
    box(440, 282, 175, 88, 'POLITE', 'Teacher · elder\nnew acquaintance', '#e6f3fb', 17);
    box(630, 282, 175, 88, 'FRIENDLY', 'Friend · classmate', '#e8f5ee', 17);
    add('path', { d: 'M217 252 V265 H122 V282 M217 265 H312 V282 M622 252 V265 H527 V282 M622 265 H717 V282', fill: 'none', stroke: '#168477', 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
    label(122, 405, 'Comment allez-vous ?', 17, '#153c5b', 800);
    label(312, 405, 'Salut ! / Ça va ?', 17, '#153c5b', 800);
    label(527, 405, 'Comment allez-vous ?', 17, '#153c5b', 800);
    label(717, 405, 'Salut ! / Ça va ?', 17, '#153c5b', 800);
    return svg;
  }

  function createArabicAlphabetDiagram() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 900 500');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Arabic alphabet and short vowel diagram. Arabic is read from right to left. Fatḥah is above ب and gives a short a sound, kasrah is below ب and gives a short i sound, ḍammah is above ب and gives a short u sound, and sukūn marks no following short vowel. The six non-joining letters are alif, dal, dhal, ra, zay and waw.');
    svg.classList.add('arabic-alphabet-diagram');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs || {}).forEach(([key, val]) => node.setAttribute(key, val));
      if (value !== undefined) node.textContent = value;
      svg.appendChild(node);
      return node;
    };
    const label = (x, y, value, size = 20, fill = '#153c5b', weight = 700) =>
      add('text', { x, y, 'text-anchor': 'middle', 'font-size': size, fill, 'font-weight': weight }, value);
    add('rect', { x: 0, y: 0, width: 900, height: 500, rx: 18, fill: '#f5f9fc' });
    label(450, 42, 'ARABIC IS READ FROM RIGHT TO LEFT  ←', 22, '#153c5b', 800);
    label(450, 78, 'الحروف الهجائية · 28 basic letters', 25, '#153c5b', 800);
    add('rect', { x: 34, y: 96, width: 832, height: 68, rx: 12, fill: '#e7f1f8', stroke: '#c5d9e7' });
    add('text', { x: 450, y: 140, 'text-anchor': 'middle', direction: 'rtl', 'unicode-bidi': 'plaintext', 'font-size': 30, fill: '#153c5b', 'font-weight': 700 }, 'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي');
    label(450, 194, 'SHORT VOWELS (HARAKAT) · practise on ب', 19, '#52677b', 800);
    const cards = [
      { x: 55, glyph: 'بَ', name: 'FATḤAH  ـَ', sound: 'short /a/', place: 'ABOVE the letter', fill: '#e8f4eb', stroke: '#4d9660' },
      { x: 270, glyph: 'بِ', name: 'KASRAH  ـِ', sound: 'short /i/', place: 'BELOW the letter', fill: '#eaf2fb', stroke: '#4380b2' },
      { x: 485, glyph: 'بُ', name: 'ḌAMMAH  ـُ', sound: 'short /u/', place: 'ABOVE the letter', fill: '#fff3df', stroke: '#c88928' },
      { x: 700, glyph: 'بْ', name: 'SUKŪN  ـْ', sound: 'no short vowel', place: 'NO vowel after ب', fill: '#f0eafb', stroke: '#8064ae' }
    ];
    cards.forEach(card => {
      add('rect', { x: card.x, y: 210, width: 190, height: 170, rx: 14, fill: card.fill, stroke: card.stroke, 'stroke-width': 2 });
      add('text', { x: card.x + 95, y: 285, 'text-anchor': 'middle', direction: 'rtl', 'font-size': 64, fill: '#153c5b', 'font-weight': 700 }, card.glyph);
      label(card.x + 95, 316, card.name, 15, card.stroke, 800);
      label(card.x + 95, 344, card.sound, 17, '#153c5b', 700);
      label(card.x + 95, 365, card.place, 12, '#52677b', 600);
    });
    label(450, 416, 'Some letters do not join to the next letter on their left:', 16, '#153c5b', 700);
    add('text', { x: 450, y: 454, 'text-anchor': 'middle', direction: 'rtl', 'font-size': 30, fill: '#8a5420', 'font-weight': 800 }, 'ا د ذ ر ز و');
    label(450, 482, 'Alif · Dāl · Dhāl · Rāʾ · Zāy · Wāw', 14, '#52677b', 600);
    return svg;
  }

  function createHausaSentenceDiagram() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 760 300');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Hausa sentence diagram: Tana shan ruwa means She is drinking water. Tana is subject plus aspect, shan is the verb phrase drinking, and ruwa is the object water.');
    svg.classList.add('hausa-sentence-diagram');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs || {}).forEach(([key, val]) => node.setAttribute(key, val));
      if (value) node.textContent = value;
      svg.appendChild(node);
      return node;
    };
    const label = (x, y, value, size = 19, fill = '#153c5b', weight = 700) =>
      add('text', { x, y, 'text-anchor': 'middle', 'font-size': size, fill, 'font-weight': weight }, value);
    add('rect', { x: 0, y: 0, width: 760, height: 300, rx: 16, fill: '#f4f8fb' });
    label(380, 42, 'HAUSA SENTENCE', 20);
    label(380, 83, 'Tana shan ruwa.', 27, '#153c5b', 800);
    const parts = [
      { x: 35, title: 'Tana', role: 'SUBJECT + ASPECT', meaning: 'She is', fill: '#e3f1fb', stroke: '#3984b8' },
      { x: 270, title: 'shan', role: 'VERB PHRASE', meaning: 'drinking', fill: '#fff0d9', stroke: '#c88928' },
      { x: 505, title: 'ruwa', role: 'OBJECT', meaning: 'water', fill: '#e6f4e9', stroke: '#4d9660' }
    ];
    parts.forEach((part) => {
      add('rect', { x: part.x, y: 120, width: 220, height: 125, rx: 12, fill: part.fill, stroke: part.stroke, 'stroke-width': 2 });
      label(part.x + 110, 157, part.title, 25, '#153c5b', 800);
      label(part.x + 110, 190, part.role, 13, part.stroke, 800);
      label(part.x + 110, 220, part.meaning, 17, '#52677b', 600);
    });
    label(260, 184, '+', 25, '#52677b', 700);
    label(495, 184, '+', 25, '#52677b', 700);
    label(380, 278, 'Meaning: She is drinking water.', 16, '#52677b', 650);
    return svg;
  }

  function createYorubaAlphabetDiagram() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 900 590');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Standard Nigerian Yoruba alphabet with all 25 entries, seven oral vowels, 18 consonant entries including GB, underdotted Ẹ Ọ Ṣ, and tone contrasts: ọkọ husband, ọkọ́ hoe, ọkọ̀ vehicle, ọ̀kọ̀ spear.');
    svg.classList.add('yoruba-language-diagram');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs || {}).forEach(([key, val]) => node.setAttribute(key, val));
      if (value !== undefined) node.textContent = value;
      svg.appendChild(node);
      return node;
    };
    const label = (x, y, value, size = 18, fill = '#153c5b', weight = 700) =>
      add('text', { x, y, 'text-anchor': 'middle', 'font-size': size, fill, 'font-weight': weight }, value);
    add('rect', { x: 0, y: 0, width: 900, height: 590, rx: 18, fill: '#f5f9fc' });
    label(450, 34, 'ÈDÈ YORÙBÁ · STANDARD 25-LETTER ALPHABET', 22, '#153c5b', 800);
    label(450, 63, 'Seven oral vowels · 18 consonant entries (GB counts as one digraph)', 15, '#52677b', 650);
    const rows = [
      'A   B   D   E   Ẹ',
      'F   G   GB   H   I',
      'J   K   L   M   N',
      'O   Ọ   P   R   S',
      'Ṣ   T   U   W   Y'
    ];
    rows.forEach((row, index) => {
      add('rect', { x: 70, y: 82 + index * 38, width: 760, height: 32, rx: 7, fill: index % 2 ? '#edf4f8' : '#e4eff6', stroke: '#c5d9e7' });
      add('text', { x: 450, y: 105 + index * 38, 'text-anchor': 'middle', 'font-size': 19, fill: '#153c5b', 'font-weight': 750 }, row);
    });
    label(450, 292, 'SEVEN ORAL VOWELS', 16, '#52677b', 800);
    const vowels = ['A','E','Ẹ','I','O','Ọ','U'];
    vowels.forEach((v, i) => {
      const x = 58 + i * 112;
      add('rect', { x, y: 305, width: 88, height: 42, rx: 8, fill: ['Ẹ','Ọ'].includes(v) ? '#fff0d9' : '#e7f1f8', stroke: '#c5d9e7' });
      label(x + 44, 333, v, 23, '#153c5b', 800);
    });
    label(450, 373, 'THREE TONES · tone marks change meaning', 17, '#52677b', 800);
    const tones = [
      { x: 150, mark: 'á', name: 'High', detail: 'Acute accent' },
      { x: 450, mark: 'à', name: 'Low', detail: 'Grave accent' },
      { x: 750, mark: 'a', name: 'Mid', detail: 'Usually unmarked' }
    ];
    tones.forEach(t => {
      add('rect', { x: t.x - 100, y: 384, width: 200, height: 55, rx: 10, fill: '#e7f1f8', stroke: '#c5d9e7' });
      label(t.x, 409, t.mark, 22, '#153c5b', 800);
      label(t.x, 429, t.name + ' · ' + t.detail, 12, '#52677b', 650);
    });
    label(450, 463, 'SAME LETTERS · DIFFERENT TONES · DIFFERENT MEANINGS', 14, '#52677b', 800);
    const contrasts = [
      { x: 25, word: 'ọkọ', meaning: 'husband', tone: 'mid · mid' },
      { x: 245, word: 'ọkọ́', meaning: 'hoe', tone: 'mid · high' },
      { x: 465, word: 'ọkọ̀', meaning: 'vehicle', tone: 'mid · low' },
      { x: 685, word: 'ọ̀kọ̀', meaning: 'spear', tone: 'low · low' }
    ];
    contrasts.forEach(item => {
      add('rect', { x: item.x, y: 475, width: 190, height: 58, rx: 9, fill: '#fff0d9', stroke: '#d8c49f' });
      label(item.x + 95, 499, item.word, 21, '#153c5b', 800);
      label(item.x + 95, 518, item.meaning + ' · ' + item.tone, 11.5, '#52677b', 650);
    });
    label(450, 559, 'Keep Ẹ, Ọ and Ṣ underdots; GB is one consonant digraph. Mid tone is normally unmarked.', 13, '#52677b', 650);
    return svg;
  }

  function createIgboAlphabetDiagram() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 900 550');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Igbo language learning diagram showing all 36 standard alphabet entries, eight vowels, nine consonant digraphs, the underdotted vowels Ị Ọ Ụ, dot-above Ṅ, I and Ị pronunciation guidance, and everyday greetings.');
    svg.classList.add('igbo-alphabet-diagram');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs || {}).forEach(([key, val]) => node.setAttribute(key, val));
      if (value !== undefined) node.textContent = value;
      svg.appendChild(node);
      return node;
    };
    const label = (x, y, value, size = 19, fill = '#153c5b', weight = 700) =>
      add('text', { x, y, 'text-anchor': 'middle', 'font-size': size, fill, 'font-weight': weight });
    add('rect', { x: 0, y: 0, width: 900, height: 550, rx: 18, fill: '#f5f9fc' });
    label(450, 34, 'IGBO · ASỤ̀SỤ̀ ÌGBÒ', 23, '#153c5b', 800);
    label(450, 62, 'Standard 36-letter alphabet · 8 vowels + 28 consonants', 16, '#52677b', 700);
    const letters = ['A','B','CH','D','E','F','G','GB','GH','GW','H','I','Ị','J','K','KP','KW','L','M','N','Ṅ','NW','NY','O','Ọ','P','R','S','SH','T','U','Ụ','V','W','Y','Z'];
    letters.forEach((letter, index) => {
      const col = index % 9, row = Math.floor(index / 9);
      const x = 30 + col * 94, y = 78 + row * 48;
      const underdotted = ['Ị','Ọ','Ụ'].includes(letter);
      const dotAbove = letter === 'Ṅ';
      add('rect', { x, y, width: 78, height: 36, rx: 8, fill: underdotted ? '#fff0d9' : dotAbove ? '#f0eafb' : '#e7f1f8', stroke: underdotted ? '#c88928' : dotAbove ? '#9b83c8' : '#c5d9e7' });
      label(x + 39, y + 25, letter, 19, '#153c5b', 800);
    });
    label(450, 288, 'CONSONANT DIGRAPHS · EACH COUNTS AS ONE LETTER', 14, '#52677b', 800);
    label(450, 312, 'CH · GB · GH · GW · KP · KW · NW · NY · SH', 19, '#153c5b', 800);
    add('rect', { x: 28, y: 328, width: 410, height: 56, rx: 10, fill: '#fff0d9', stroke: '#d8c49f' });
    label(233, 350, 'UNDERDOTTED VOWELS: Ị · Ọ · Ụ', 15, '#153c5b', 800);
    label(233, 372, 'Ṅ has a DOT ABOVE the N', 14, '#6b4c91', 700);
    add('rect', { x: 462, y: 328, width: 410, height: 56, rx: 10, fill: '#e7f1f8', stroke: '#c5d9e7' });
    label(667, 350, 'I ≈ “ee” in see · Ị ≈ “i” in sit', 15, '#153c5b', 800);
    label(667, 372, 'English sound guides are approximate', 13, '#52677b', 600);
    label(450, 411, 'EVERYDAY GREETINGS · USAGE VARIES BY CONTEXT AND DIALECT', 14, '#52677b', 800);
    const cards = [
      { x: 22, title: 'Ndewo', detail: 'Hello', fill: '#e5f2fb' },
      { x: 244, title: 'Ụtụtụ ọma', detail: 'Good morning', fill: '#fff0d9' },
      { x: 466, title: 'Kedu?', detail: 'How are you? / What?', fill: '#e7f4e9' },
      { x: 688, title: 'Daalụ · Biko', detail: 'Thank you · Please', fill: '#f0eafb' }
    ];
    cards.forEach(card => {
      add('rect', { x: card.x, y: 425, width: 190, height: 76, rx: 11, fill: card.fill, stroke: '#c5d9e7', 'stroke-width': 1.5 });
      label(card.x + 95, 454, card.title, 18, '#153c5b', 800);
      label(card.x + 95, 480, card.detail, 13, '#52677b', 600);
    });
    label(450, 530, 'Tone marks and vowel quality can change meaning.', 13, '#52677b', 600);
    return svg;
  }

  function createWaterCycleDiagram() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 760 430');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Labelled water cycle diagram showing evaporation, transpiration, condensation, precipitation, infiltration, runoff and collection.');
    svg.classList.add('water-cycle-diagram');
    const add = (tag, attrs, value) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs || {}).forEach(([key, val]) => node.setAttribute(key, val));
      if (value) node.textContent = value;
      svg.appendChild(node); return node;
    };
    const label = (x,y,value,size=17,weight=700,fill='#153c5b') => add('text',{x,y,'text-anchor':'middle','font-size':size,'font-weight':weight,fill},value);
    const arrow = (d,color='#168b91') => add('path',{d,fill:'none',stroke:color,'stroke-width':4,'stroke-linecap':'round','stroke-linejoin':'round','marker-end':'url(#water-arrow)'});
    const defs=document.createElementNS(ns,'defs'), marker=document.createElementNS(ns,'marker');
    marker.setAttribute('id','water-arrow'); marker.setAttribute('viewBox','0 0 10 10'); marker.setAttribute('refX','8'); marker.setAttribute('refY','5'); marker.setAttribute('markerWidth','7'); marker.setAttribute('markerHeight','7'); marker.setAttribute('orient','auto-start-reverse');
    const tip=document.createElementNS(ns,'path'); tip.setAttribute('d','M 0 0 L 10 5 L 0 10 z'); tip.setAttribute('fill','#168b91'); marker.appendChild(tip); defs.appendChild(marker); svg.appendChild(defs);
    add('rect',{x:0,y:0,width:760,height:430,rx:18,fill:'#f3f9fc'});
    add('circle',{cx:95,cy:78,r:34,fill:'#f5bd45'});
    for(let a=0;a<8;a+=1){const angle=a*Math.PI/4;add('line',{x1:95+Math.cos(angle)*43,y1:78+Math.sin(angle)*43,x2:95+Math.cos(angle)*56,y2:78+Math.sin(angle)*56,stroke:'#e7a72e','stroke-width':4,'stroke-linecap':'round'});}
    label(95,137,'Sun heats water',16);
    add('circle',{cx:340,cy:102,r:34,fill:'#dceaf2'}); add('circle',{cx:378,cy:83,r:43,fill:'#dceaf2'}); add('circle',{cx:420,cy:104,r:31,fill:'#dceaf2'}); add('rect',{x:326,y:101,width:109,height:33,rx:16,fill:'#dceaf2'});
    label(380,158,'Condensation',18); label(380,180,'Clouds form',14,500,'#52677b');
    add('path',{d:'M0 300 Q120 250 235 293 T470 285 L470 430 L0 430Z',fill:'#b9d99a'});
    add('path',{d:'M430 300 Q535 250 620 292 L760 280 L760 430 L430 430Z',fill:'#b9d99a'});
    add('path',{d:'M0 348 Q130 322 260 350 T520 345 Q650 318 760 345 L760 430 L0 430Z',fill:'#75c7df'});
    add('path',{d:'M0 348 Q130 322 260 350 T520 345 Q650 318 760 345',fill:'none',stroke:'#2489b3','stroke-width':4});
    add('path',{d:'M520 293 L585 190 L650 293Z',fill:'#9bb6a1'}); add('path',{d:'M585 190 L603 218 L570 218Z',fill:'#fff'});
    add('rect',{x:165,y:255,width:15,height:55,rx:5,fill:'#8b603d'}); add('circle',{cx:172,cy:242,r:30,fill:'#4c9b68'}); label(172,205,'Plant',15);
    label(140,390,'Ocean / lake',17); label(575,390,'Collection',17);
    arrow('M115 310 Q90 230 135 170 Q165 125 205 115'); label(135,235,'Evaporation',17);
    arrow('M190 242 Q220 180 260 150 Q292 127 315 121'); label(238,202,'Transpiration',15);
    arrow('M450 150 Q500 190 530 255'); label(548,210,'Precipitation',17); label(548,231,'Rain / snow / hail',13,500,'#52677b');
    arrow('M520 300 Q430 365 300 350'); label(407,327,'Surface runoff',15);
    arrow('M655 302 Q690 335 690 365','#8a6bb3'); label(680,280,'Infiltration',15,700,'#684c91'); label(680,300,'Into the soil',13,500,'#684c91');
    label(380,415,'Water returns to water bodies and the cycle continues',14,600,'#153c5b');
    return svg;
  }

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
    card.appendChild(heading);
    if (diagram.title === 'The Good Samaritan · showing mercy in action') card.appendChild(createGoodSamaritanDiagram());
    if (diagram.title.startsWith('Salah:')) card.appendChild(createSalahDiagram());
    if (diagram.title === 'Literary devices and their effects') card.appendChild(createLiteraryDevicesDiagram());
    if (diagram.title === 'Home trade and foreign trade') card.appendChild(createTradeDiagram());
    if (diagram.title.startsWith('French greetings:')) card.appendChild(createFrenchGreetingsDiagram());
    if (diagram.title.startsWith('Arabic alphabet and short vowels')) card.appendChild(createArabicAlphabetDiagram());
    if (diagram.title.startsWith('Hausa sentence structure:')) card.appendChild(createHausaSentenceDiagram());
    if (diagram.title.startsWith('Yoruba alphabet, tones and everyday greetings')) card.appendChild(createYorubaAlphabetDiagram());
    if (diagram.title.startsWith('Igbo alphabet and everyday greetings')) card.appendChild(createIgboAlphabetDiagram());
    if (diagram.title === 'The water cycle') card.appendChild(createWaterCycleDiagram());
    if (diagram.title.startsWith('Double-entry bookkeeping')) card.appendChild(createDoubleEntryDiagram());
    if (diagram.title === 'The five principles of democracy') card.appendChild(createDemocracyDiagram());
    if (diagram.title.startsWith('Orthographic projection')) card.appendChild(createOrthographicDiagram());
    if (diagram.title.startsWith('Demand and supply')) card.appendChild(createDemandSupplyDiagram());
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
    card.append(flow, note);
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
          if (response.status === 429) { setAssistantConnection('unavailable', 'BUSY', 'Please wait before trying again'); throw new Error('Too many questions were sent in a short time. Please wait a moment and try again.'); }
          if (response.status >= 500) { setAssistantConnection('unavailable', 'RETRY', 'AI service is temporarily unavailable'); throw new Error(message || 'The AI service is temporarily unavailable. Please try again shortly.'); }
          throw new Error(message || 'Your question could not be processed. Please check it and try again.');
        }
        if (typeof data.answer !== 'string' || !data.answer.trim()) {
          throw new Error('The assistant returned an empty answer. Please try again.');
        }
        setAssistantConnection('live', 'LIVE AI', 'Connected · response received');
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
          setAssistantConnection('unavailable', 'OFFLINE', 'Unable to reach the AI service');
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
      if (!response.ok) { if (response.status >= 500) setAssistantConnection('unavailable', 'RETRY', 'AI service is temporarily unavailable'); throw new Error(data.detail || 'The file could not be processed. Please try another file.'); }
      if (typeof data.answer !== 'string' || !data.answer.trim()) throw new Error('The assistant returned an empty answer. Please try again.');
      setAssistantConnection('live', 'LIVE AI', 'Connected · response received');
      return data.answer;
    } catch (error) {
      if (error.name === 'AbortError') { setAssistantConnection('unavailable', 'RETRY', 'AI service did not respond in time'); throw new Error('File processing took too long. Please try again.'); }
      if (error instanceof TypeError) { setAssistantConnection('unavailable', 'OFFLINE', 'Unable to reach the AI service'); throw new Error('We could not reach the learning service. Check your connection and try again.'); }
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
      appendVisualAid(responseBubble, question + ' ' + answer);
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
    if (!aiProcessingConsent || !aiProcessingConsent.checked) {
      addMessage('Before sending a question or file to the AI provider, please read the Privacy Notice and actively confirm the AI-processing disclosure.', 'bot');
      aiProcessingConsent?.focus();
      return;
    }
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
