/* СЛОЙ — деморасчёт тиража. Всё считается в браузере, никуда не отправляется. */
(function () {
  'use strict';

  var FORMS = {
    a3: { label: 'Постер A3', sheets: 1, sheetCost: 7.5, ratio: '600 / 848' },
    a2: { label: 'Постер A2', sheets: 1, sheetCost: 12, ratio: '600 / 848' },
    a5: { label: 'Зин A5 · 16 стр.', sheets: 4, sheetCost: 3.2, ratio: '600 / 848' },
    a6: { label: 'Открытка A6', sheets: 1, sheetCost: 2.2, ratio: '600 / 400' },
  };
  var SETUP_PER_COLOR = 300; // демо: мастер и настройка на цвет
  var PALETTE = ['var(--pink)', 'var(--blue)', 'var(--yellow)', 'var(--green)'];

  var state = { format: 'a3', run: 100, colors: 2 };

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    form: $('calcForm'),
    range: $('runRange'),
    num: $('runNum'),
    preview: $('preview'),
    previewCap: $('previewCap'),
    breakdown: $('breakdown'),
    total: $('total'),
    perCopy: $('perCopy'),
    sticky: $('stickyTotal'),
    stickyVal: $('stickyTotalVal'),
    reqForm: $('requestForm'),
    reqErr: $('reqErr'),
    reqSummary: $('reqSummary'),
    reqId: $('reqId'),
    reqRows: $('reqRows'),
    copyBtn: $('copyBtn'),
    resetBtn: $('resetBtn'),
  };

  function rub(n) {
    return Math.round(n).toLocaleString('ru-RU') + ' ₽';
  }

  function discount(run) {
    if (run < 25) return 1;
    if (run < 50) return 0.95;
    if (run < 100) return 0.9;
    if (run < 300) return 0.82;
    if (run < 500) return 0.75;
    return 0.7;
  }

  function calc() {
    var f = FORMS[state.format];
    var coef = discount(state.run);
    var setup = SETUP_PER_COLOR * state.colors;
    var print = f.sheets * f.sheetCost * state.run * state.colors * coef;
    var total = setup + print;
    return {
      f: f,
      coef: coef,
      setup: setup,
      print: print,
      total: total,
      per: total / state.run,
    };
  }

  function row(label, value) {
    return '<div class="row-b"><dt>' + label + '</dt><dd>' + value + '</dd></div>';
  }

  function render() {
    var r = calc();
    var f = r.f;

    // превью: скрываем лишние слои, формат задаёт пропорции
    var layers = els.preview.querySelectorAll('.pv-layer');
    layers.forEach(function (l, i) {
      l.style.display = i < state.colors ? '' : 'none';
      l.style.background = PALETTE[i];
    });
    els.preview.style.aspectRatio = f.ratio;
    els.previewCap.textContent = f.label.toUpperCase() + ' · ' + state.run + ' ЭКЗ. · ' + state.colors + ' КР.';

    var rows = row('Прогоны: ' + state.colors + ' × 300 ₽', rub(r.setup));
    rows += row(
      'Печать: ' + f.sheets + ' л. × ' + state.run + ' × ' + state.colors + ' кр.',
      rub(r.print)
    );
    if (r.coef < 1) rows += row('Скидка за тираж', '× ' + String(r.coef).replace('.', ','));
    els.breakdown.innerHTML = rows;

    els.total.textContent = '≈ ' + rub(r.total);
    els.perCopy.textContent = '≈ ' + rub(r.per) + ' / экземпляр';
    els.stickyVal.textContent = '≈ ' + rub(r.total) + ' · ' + rub(r.per) + '/экз.';
    var heroEst = $('heroEstVal');
    if (heroEst) {
      heroEst.textContent = state.format.toUpperCase() + ' · ' + state.run + ' ЭКЗ. · ' +
        state.colors + ' КР. ≈ ' + rub(r.total);
    }

    // чипы тиража
    els.form.querySelectorAll('[data-run]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(Number(b.dataset.run) === state.run));
    });
    els.form.querySelectorAll('[data-colors]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(Number(b.dataset.colors) === state.colors));
    });
  }

  function setRun(v, from) {
    v = Math.max(10, Math.min(500, Math.round(Number(v) || 10)));
    state.run = v;
    if (from !== 'range') els.range.value = String(v);
    if (from !== 'num') els.num.value = String(v);
    render();
  }

  els.form.addEventListener('change', function (e) {
    if (e.target.name === 'format' && FORMS[e.target.value]) {
      state.format = e.target.value;
      render();
    }
  });
  els.range.addEventListener('input', function () { setRun(els.range.value, 'range'); });
  els.num.addEventListener('change', function () { setRun(els.num.value, 'num'); });
  els.form.querySelectorAll('[data-run]').forEach(function (b) {
    b.addEventListener('click', function () { setRun(b.dataset.run, 'chip'); });
  });
  els.form.querySelectorAll('[data-colors]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.colors = Number(b.dataset.colors);
      render();
    });
  });

  // липкий итог на мобильном: показываем, когда калькулятор в зоне видимости
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          els.sticky.classList.toggle('show', en.isIntersecting);
        });
      },
      { rootMargin: '-40% 0px -40% 0px' }
    );
    io.observe($('calc'));
  }

  // Заявка: проверка и локальная сборка
  var lastRequest = '';
  els.reqForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('reqName').value.trim();
    var contact = $('reqContact').value.trim();
    var comment = $('reqComment').value.trim();

    if (name.length < 2) {
      els.reqErr.hidden = false;
      els.reqErr.textContent = 'Укажите имя — хотя бы два символа.';
      $('reqName').focus();
      return;
    }
    if (contact.length < 3) {
      els.reqErr.hidden = false;
      els.reqErr.textContent = 'Укажите контакт: @telegram или e-mail.';
      $('reqContact').focus();
      return;
    }
    els.reqErr.hidden = true;

    var r = calc();
    var id = 'СЛОЙ-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    els.reqId.textContent = 'ЗАЯВКА ' + id;

    var lines = [
      ['Формат', r.f.label],
      ['Тираж', state.run + ' экз.'],
      ['Краски', state.colors + ' прогон(а)'],
      ['Прогоны', rub(r.setup)],
      ['Печать', rub(r.print)],
      ['Итого ориентировочно', rub(r.total)],
      ['За экземпляр', rub(r.per)],
    ];
    if (comment) lines.push(['Комментарий', comment]);
    els.reqRows.innerHTML = lines
      .map(function (l) { return row(l[0], l[1]); })
      .join('');

    lastRequest =
      'Заявка ' + id + ' (демо, не отправлена)\n' +
      lines.map(function (l) { return l[0] + ': ' + l[1]; }).join('\n') +
      '\nКонтакт: ' + contact;

    els.reqSummary.hidden = false;
    els.reqSummary.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  els.copyBtn.addEventListener('click', function () {
    var done = function () {
      els.copyBtn.textContent = 'Скопировано';
      setTimeout(function () { els.copyBtn.textContent = 'Скопировать текст заявки'; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastRequest).then(done, function () { fallbackCopy(done); });
    } else {
      fallbackCopy(done);
    }
  });

  function fallbackCopy(done) {
    var ta = document.createElement('textarea');
    ta.value = lastRequest;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* демо */ }
    document.body.removeChild(ta);
  }

  els.resetBtn.addEventListener('click', function () {
    els.reqSummary.hidden = true;
    els.reqErr.hidden = true;
    $('reqName').value = '';
    $('reqContact').value = '';
    $('reqComment').value = '';
    $('reqName').focus();
  });

  render();
})();