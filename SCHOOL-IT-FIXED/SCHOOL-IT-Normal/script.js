(() => {
  const $ = (selector) => document.querySelector(selector);
  const nav = $('#mainNav');
  const menuToggle = $('#menuToggle');
  menuToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open'); menuToggle.setAttribute('aria-expanded', 'false');
  }));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { nav.classList.remove('open'); menuToggle.setAttribute('aria-expanded', 'false'); }
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) nav.querySelectorAll('a').forEach(link => link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id));
    }), { rootMargin: '-35% 0px -55% 0px' });
    document.querySelectorAll('main section[id]').forEach(section => observer.observe(section));
  }

  // Python 3 muhiti (Pyodide) — kod foydalanuvchining brauzerida bajariladi.
  const pythonEditor = $('#pythonEditor');
  const pythonOutput = $('#pythonOutput');
  const pythonRun = $('#pythonRun');
  const pythonStatus = $('#pythonStatus');
  const initialPython = pythonEditor.value;
  let pyodide = null;
  let pythonLoading = false;
  const examples = {
    hello: '# Ekranga matn chiqarish\nprint("Salom, dunyo!")\nprint("Men Python o‘rganyapman.")',
    math: '# Oddiy hisob-kitob\na = 25\nb = 17\nprint("Yig‘indi:", a + b)\nprint("Ko‘paytma:", a * b)',
    loop: '# 1 dan 5 gacha sonlar\nfor son in range(1, 6):\n    print("Son:", son)',
    list: '# Ro‘yxat bilan ishlash\nmevalar = ["Olma", "Banan", "Uzum"]\nfor meva in mevalar:\n    print(meva)'
  };

  function setPythonStatus(message, state = '') {
    pythonStatus.className = 'python-status' + (state ? ' ' + state : '');
    pythonStatus.lastChild.textContent = ' ' + message;
  }
  function updatePythonLines() {
    const count = pythonEditor.value.split('\n').length;
    $('#pythonLines').innerHTML = Array.from({ length: count }, (_, i) => i + 1).join('<br>');
  }
  function appendPythonOutput(text) {
    pythonOutput.textContent += text;
    pythonOutput.scrollTop = pythonOutput.scrollHeight;
  }
  function loadPythonRuntime() {
    if (pyodide || pythonLoading) return;
    pythonLoading = true;
    setPythonStatus('Python muhiti yuklanmoqda…');
    pythonOutput.textContent = 'Python 3 muhiti yuklanmoqda. Birinchi yuklanish biroz vaqt olishi mumkin…\n';
    const loader = document.createElement('script');
    loader.src = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js';
    loader.onload = async () => {
      try {
        pyodide = await loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/' });
        pyodide.setStdout({ batched: text => appendPythonOutput(text + '\n') });
        pyodide.setStderr({ batched: text => appendPythonOutput(text + '\n') });
        setPythonStatus('Python 3 tayyor', 'ready');
        pythonOutput.textContent = 'Python 3 tayyor! Endi kodingizni yozib, “Ishga tushirish” tugmasini bosing.\n';
        pythonRun.disabled = false;
      } catch (error) {
        pythonLoading = false;
        setPythonStatus('Yuklashda xato', 'error');
        pythonOutput.textContent = 'Python muhitini yuklab bo‘lmadi. Internet aloqasini tekshirib, sahifani yangilang.\n' + String(error);
        pythonRun.disabled = true;
      }
    };
    loader.onerror = () => {
      pythonLoading = false;
      setPythonStatus('Internet kerak', 'error');
      pythonOutput.textContent = 'Python muhiti yuklanmadi. Internetni tekshiring yoki sahifani qayta oching.';
      pythonRun.disabled = true;
    };
    document.head.appendChild(loader);
  }

  async function executePython() {
    if (!pyodide) {
      loadPythonRuntime();
      showToast('Python muhiti yuklanishini kuting.');
      return;
    }
    const source = pythonEditor.value;
    // CSS/HTML tasodifan Python oynasiga joylashtirilsa, tushunarli yo‘l-yo‘riq ko‘rsat.
    const looksLikeWebCode = /(^|\n)\s*(?:[.#][\w-]+\s*\{|[\w-]+\s*:\s*[^=]+;|<\/?[a-z][^>]*>)/i.test(source)
      || /min-height\s*:|background(?:-color)?\s*:|font-family\s*:/i.test(source);
    if (looksLikeWebCode) {
      pythonOutput.textContent = 'Bu HTML yoki CSS kodiga o‘xshaydi. Python oynasida faqat Python kodi ishlaydi.\n\nHTML yoki CSS yozish uchun pastdagi “HTML & CSS laboratoriyasi” bo‘limiga o‘ting va kerakli HTML/CSS tabini tanlang.';
      pythonOutput.classList.add('output-error');
      setPythonStatus('Kod turi noto‘g‘ri', 'error');
      return;
    }
    pythonRun.disabled = true;
    pythonOutput.textContent = '';
    pythonOutput.classList.remove('output-error');
    setPythonStatus('Kod bajarilmoqda…');
    try {
      await pyodide.runPythonAsync(source);
      if (!pythonOutput.textContent.trim()) pythonOutput.textContent = 'Dastur bajarildi. Natija chiqarish uchun print() dan foydalaning.';
      setPythonStatus('Muvaffaqiyatli bajarildi', 'ready');
    } catch (error) {
      pythonOutput.classList.add('output-error');
      appendPythonOutput(String(error));
      setPythonStatus('Kodda xato bor', 'error');
    } finally {
      pythonRun.disabled = false;
    }
  }
  pythonEditor.addEventListener('input', updatePythonLines);
  pythonEditor.addEventListener('scroll', () => { $('#pythonLines').scrollTop = pythonEditor.scrollTop; });
  pythonEditor.addEventListener('keydown', event => {
    if (event.key === 'Tab') {
      event.preventDefault();
      const start = pythonEditor.selectionStart, end = pythonEditor.selectionEnd;
      pythonEditor.setRangeText('    ', start, end, 'end');
      updatePythonLines();
    } else if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault(); executePython();
    }
  });
  pythonRun.addEventListener('click', executePython);
  $('#pythonReset').addEventListener('click', () => {
    pythonEditor.value = initialPython;
    updatePythonLines();
    pythonOutput.textContent = 'Kod boshlang‘ich holatga qaytarildi.';
    pythonOutput.classList.remove('output-error');
  });
  $('#clearOutput').addEventListener('click', () => { pythonOutput.textContent = ''; pythonOutput.classList.remove('output-error'); });
  document.querySelectorAll('[data-example]').forEach(button => button.addEventListener('click', () => {
    pythonEditor.value = examples[button.dataset.example];
    updatePythonLines();
    pythonOutput.textContent = 'Misol yuklandi. Ishga tushirish tugmasini bosing.';
  }));
  updatePythonLines();
  pythonRun.disabled = true;
  loadPythonRuntime();


  // HTML va CSS muharriri: alohida tablar, umumiy jonli ko‘rinish.
  const webEditor = $('#webEditor');
  const webPreview = $('#webPreview');
  const webConsole = $('#webConsole');
  const webHtmlDefault = '<h1>Salom, SCHOOL-IT!</h1>\n<p>Men o‘z saytimni yaratyapman.</p>\n<button> Boshlash </button>';
  const webCssDefault = 'body {\n  font-family: Arial, sans-serif;\n  padding: 35px;\n  background: #f1f5f9;\n  color: #172033;\n}\nh1 { color: #e64b2e; }\nbutton {\n  background: #e64b2e;\n  color: white;\n  border: 0;\n  padding: 12px 20px;\n  border-radius: 8px;\n  cursor: pointer;\n}';
  let webMode = 'html';
  let webHtml = webHtmlDefault;
  let webCss = webCssDefault;
  function syncWebEditor() {
    if (webMode === 'html') webHtml = webEditor.value;
    else webCss = webEditor.value;
  }
  function setWebMode(mode) {
    syncWebEditor();
    webMode = mode;
    webEditor.value = mode === 'html' ? webHtml : webCss;
    $('#webFileLabel').textContent = mode === 'html' ? 'index.html' : 'style.css';
    document.querySelectorAll('[data-web-tab]').forEach(tab => {
      const active = tab.dataset.webTab === mode;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    webEditor.focus();
  }
  function runWebCode() {
    syncWebEditor();
    const htmlDoc = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + webCss + '</style></head><body>' + webHtml + '</body></html>';
    webPreview.srcdoc = htmlDoc;
    webConsole.classList.remove('error');
    webConsole.textContent = '✓ HTML va CSS natijasi yangilandi.';
  }
  document.querySelectorAll('[data-web-tab]').forEach(tab => tab.addEventListener('click', () => setWebMode(tab.dataset.webTab)));
  $('#webRun').addEventListener('click', runWebCode);
  $('#webReset').addEventListener('click', () => {
    webHtml = webHtmlDefault; webCss = webCssDefault;
    webEditor.value = webMode === 'html' ? webHtml : webCss;
    runWebCode();
    webConsole.textContent = '↺ Boshlang‘ich HTML va CSS namunasi tiklandi.';
  });
  webEditor.addEventListener('keydown', event => {
    if (event.key === 'Tab') {
      event.preventDefault();
      const start = webEditor.selectionStart, end = webEditor.selectionEnd;
      webEditor.setRangeText('  ', start, end, 'end');
    }
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault(); runWebCode();
    }
  });
  webEditor.addEventListener('input', syncWebEditor);
  runWebCode();

  const questions = [
    { question: 'HTML nima uchun ishlatiladi?', answers: ['Veb-sahifa tuzilmasini yaratish', 'Kompyuter tezligini oshirish', 'Rasm tahrirlash', 'Internetga ulanish'], correct: 0, explanation: 'HTML veb-sahifaning tuzilmasi va mazmunini belgilaydi.' },
    { question: 'CSS qanday vazifani bajaradi?', answers: ['Ma’lumotlarni saqlaydi', 'Sahifaning ko‘rinishini bezaydi', 'Parolni himoya qiladi', 'Video yozadi'], correct: 1, explanation: 'CSS rang, shrift, joylashuv va dizaynni boshqaradi.' },
    { question: 'Qaysi parol xavfsizroq?', answers: ['12345678', 'password', 'Ism2026', 'Uzun, noyob va murakkab parol'], correct: 3, explanation: 'Uzun va har bir hisob uchun alohida parol tanlash xavfsizroq.' }
  ];
  let questionIndex = 0, score = 0, answered = false, completed = false;
  function renderQuestion() {
    const item = questions[questionIndex]; answered = false; completed = false;
    $('#questionCount').textContent = `SAVOL 0${questionIndex + 1} / 0${questions.length}`;
    $('#scoreCount').textContent = `BALL: ${score}`;
    $('#progressBar').style.width = `${(questionIndex + 1) / questions.length * 100}%`;
    $('#questionText').textContent = item.question;
    $('#quizFeedback').textContent = 'Javob variantini tanlang.';
    const list = $('#answerList'); list.replaceChildren();
    item.answers.forEach((answer, index) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'answer-option';
      button.textContent = `${String.fromCharCode(65 + index)}. ${answer}`;
      button.addEventListener('click', () => chooseAnswer(index)); list.appendChild(button);
    });
    $('#nextQuestion').disabled = true;
    $('#nextQuestion').textContent = questionIndex === questions.length - 1 ? 'Natijani ko‘rish →' : 'Keyingi savol →';
  }
  function chooseAnswer(index) {
    if (answered || completed) return;
    answered = true; const item = questions[questionIndex];
    const buttons = [...document.querySelectorAll('.answer-option')];
    buttons.forEach((button, i) => { button.disabled = true; if (i === item.correct) button.classList.add('correct'); });
    if (index === item.correct) { score++; $('#quizFeedback').textContent = 'To‘g‘ri! ' + item.explanation; $('#quizFeedback').style.color = '#8fc69e'; }
    else { buttons[index].classList.add('wrong'); $('#quizFeedback').textContent = 'To‘g‘ri javob: ' + String.fromCharCode(65 + item.correct) + '. ' + item.explanation; $('#quizFeedback').style.color = '#f09582'; }
    $('#scoreCount').textContent = `BALL: ${score}`; $('#nextQuestion').disabled = false;
  }
  $('#nextQuestion').addEventListener('click', () => {
    if (completed) { questionIndex = 0; score = 0; renderQuestion(); return; }
    if (!answered) return;
    if (questionIndex < questions.length - 1) { questionIndex++; renderQuestion(); }
    else {
      completed = true; $('#questionCount').textContent = 'VIKTORINA YAKUNLANDI';
      $('#progressBar').style.width = '100%'; $('#questionText').textContent = `Natijangiz: ${score} / ${questions.length}`;
      $('#answerList').replaceChildren(); $('#quizFeedback').textContent = score === questions.length ? 'Ajoyib! Barcha savollarga to‘g‘ri javob berdingiz.' : 'Yaxshi urinish. Yana mashq qilib, qayta urinib ko‘ring.';
      $('#nextQuestion').textContent = 'Qayta boshlash ↻'; $('#nextQuestion').disabled = false;
    }
  });
  renderQuestion();

  let toastTimer;
  function showToast(message) {
    const toast = $('#toast'); toast.textContent = message; toast.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }
})();