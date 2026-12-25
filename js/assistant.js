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