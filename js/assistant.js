    const messages = document.getElementById('messages');
    const form = document.getElementById('chatForm');
    const input = document.getElementById('question');
    const API_URL = 'https://ai-educonnect-africa.onrender.com/api/v1/assistant/respond';
    const submitButton = form.querySelector('button[type="submit"]');

    function addMessage(text, who) {
      const bubble = document.createElement('div');
      bubble.className = 'msg ' + who;
      bubble.textContent = text;
      messages.appendChild(bubble);
      messages.scrollTop = messages.scrollHeight;
    }

    function demoAnswer(question) {
      const q = question.toLowerCase();
      if (q.includes('timetable') || q.includes('study plan') || q.includes('organise') || q.includes('organize')) {
        return 'Here is a simple way to make a study timetable:\n\n1. List the subjects or skills you need to study.\n2. Set a realistic goal for each one.\n3. Choose short study sessions and include breaks.\n4. Put difficult topics when you feel most alert.\n5. Review your progress at the end of each week.\n\nTip: Start with a timetable you can maintain, then improve it gradually.';
      }
      if (q.includes('digital skill') || q.includes('computer') || q.includes('digital literacy')) {
        return 'Digital skills are abilities that help you use technology confidently and responsibly. Useful foundations include:\n\n• Using a computer or smartphone\n• Searching for and checking information online\n• Creating documents and presentations\n• Communicating and collaborating online\n• Protecting accounts and personal information\n\nChoose one skill, practise it with a small task, and build from there.';
      }
      if (q.includes('safe online') || q.includes('cyber') || q.includes('password') || q.includes('scam')) {
        return 'Good online safety habits include:\n\n1. Use a unique, strong password for each important account.\n2. Turn on two-step verification where available.\n3. Do not share passwords or one-time codes.\n4. Check links and sender addresses before opening them.\n5. Keep your apps and devices updated.\n6. Ask a trusted person if a message or offer feels suspicious.';
      }
      if (q.includes('career') || q.includes('job') || q.includes('future')) {
        return 'A practical way to explore a career is to connect your interests with skills people use at work:\n\n1. Write down subjects and activities you enjoy.\n2. Research two or three related career areas.\n3. Note the skills and qualifications they commonly require.\n4. Choose one beginner course or project to try.\n5. Speak with a teacher, mentor or professional for guidance.\n\nCareer paths can change, so treat this as exploration rather than a fixed decision.';
      }
      if (q.includes('math') || q.includes('mathematics')) {
        return 'For a difficult mathematics topic, try this learning routine:\n\n1. Identify the exact step you do not understand.\n2. Review the definition and one worked example.\n3. Solve a similar problem slowly, showing each step.\n4. Check your answer and correct mistakes.\n5. Try a new problem without looking at the example.\n\nIf you share the topic (not private information), I can help break it into smaller steps in a future connected version.';
      }
      return 'Thanks for your question! This early prototype currently has prepared guidance for study planning, digital skills, online safety and career exploration. Try one of the sample questions above, or make your question more specific. A future version is planned to connect to an AI learning model and verified learning resources.';
    }

    form.addEventListener('submit', function(event) {
      event.preventDefault();
      const question = input.value.trim();
      if (!question) return;
      addMessage(question, 'user');
      input.value = '';
      input.disabled = true;
      submitButton.disabled = true;
      submitButton.textContent = 'Thinking...';
      addMessage('Thinking…', 'bot');
      const pending = messages.lastElementChild;
      fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question })
      })
        .then(async function(response) {
          const data = await response.json().catch(function() { return {}; });
          if (!response.ok) throw new Error(data.detail || 'The learning assistant is temporarily unavailable. Please try again.');
          if (typeof data.answer !== 'string' || !data.answer.trim()) throw new Error('The assistant returned an empty answer. Please try again.');
          return data.answer;
        })
        .then(function(answer) { pending.textContent = answer; })
        .catch(function(error) {
          pending.textContent = error.message || 'Unable to reach the learning assistant. Please try again.';
        })
        .finally(function() {
          input.disabled = false;
          submitButton.disabled = false;
          submitButton.textContent = 'Ask';
          input.focus();
          messages.scrollTop = messages.scrollHeight;
        });
    });

    document.querySelectorAll('[data-question]').forEach(function(button) {
      button.addEventListener('click', function() {
        input.value = button.dataset.question;
        form.requestSubmit();
      });
    });
    document.getElementById('year').textContent = new Date().getFullYear();