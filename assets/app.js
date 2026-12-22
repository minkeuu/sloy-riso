'use strict';
// Деморасчёт «СЛОЙ». Демо-цены, не оферта. Все расчёты локальные, ничего не отправляется.
const FORMATS = {
  a2: { n: 'А2 · 420×594', per: 22 },
  a3: { n: 'А3 · 297×420', per: 12 },
  a4: { n: 'А4 · 210×297', per: 7 },
  a5: { n: 'А5 · 148×210', per: 4.5 },
  pc: { n: 'открытка 105×148', per: 3 },
};
const PREPRESS = 350; // мастер-слой за цвет, раз на заказ
const DOUBLE = 1.7;   // коэффициент печати двустороннего тиража
const MIN_RUN = 10, MAX_RUN = 500;

const state = { format: 'a3', run: 50, colors: 2, double: false };
const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(n).toLocaleString('ru-RU');
const tier = (run) => (run < 30 ? 1 : run < 100 ? 0.92 : run < 300 ? 0.85 : 0.8);

function calc() {
  const f = FORMATS[state.format];
  const pre = PREPRESS * state.colors;
  const tierF = tier(state.run);
  const print = Math.round(f.per * state.run * state.colors * (state.double ? DOUBLE : 1) * tierF);
  const total = pre + print;
  return { f, pre, tierF, print, total, perCopy: total / state.run };
}

function render() {
  const r = calc();
  $('resTotal').textContent = fmt(r.total) + ' ₽';
  $('resPer').textContent = '≈ ' + fmt(r.perCopy) + ' ₽ за экземпляр при тираже ' + fmt(state.run);
  const doubleNote = state.double ? ' × 1,7 (двусторонняя)' : '';
  const tierNote = r.tierF < 1 ? ' × ' + String(r.tierF).replace('.', ',') + ' (коэф. тиража)' : '';
  $('resBreak').innerHTML =
    '<div class="r"><span>Мастер-слой, ' + state.colors + ' цв. × ' + PREPRESS + ' ₽</span><span>' + fmt(r.pre) + ' ₽</span></div>' +
    '<div class="r"><span>Печать: ' + fmt(state.run) + ' × ' + String(r.f.per).replace('.', ',') + ' ₽ × ' + state.colors + ' цв.' + doubleNote + tierNote + '</span><span>' + fmt(r.print) + ' ₽</span></div>' +
    '<div class="r sum"><span>Итого ориентировочно</span><span>' + fmt(r.total) + ' ₽</span></div>';
  renderSummary();
  markStale();
}

function renderSummary() {
  const r = calc();
  $('sumBox').textContent = 'Параметры из деморасчёта: ' + r.f.n + ' · ' + fmt(state.run) + ' экз. · ' +
    state.colors + ' цвета' + (state.double ? ' · двусторонняя' : ' · односторонняя') +
    ' — ориентировочно ' + fmt(r.total) + ' ₽ (демо-цена, не оферта).';
}

let checked = false;
function markStale() {
  const panel = $('checkPanel');
  if (!checked || panel.hidden) return;
  panel.classList.add('stale');
  $('cpBody').innerHTML = panel.dataset.base + '<br><b>Параметры или поля изменились после проверки — проверьте заявку заново.</b>';
}

function clearStale() {
  const panel = $('checkPanel');
  panel.classList.remove('stale');
  if (checked && !panel.hidden) $('cpBody').innerHTML = panel.dataset.base;
}

// --- контролы расчёта ---
const range = $('runRange'), num = $('runNum');
range.addEventListener('input', () => { state.run = +range.value; num.value = range.value; clearStale(); render(); });
num.addEventListener('input', () => {
  let v = +num.value;
  if (Number.isNaN(v)) return;
  v = Math.min(MAX_RUN, Math.max(MIN_RUN, Math.round(v)));
  state.run = v; range.value = v; clearStale(); render();
});
num.addEventListener('change', () => {
  let v = +num.value;
  if (Number.isNaN(v)) { v = state.run; }
  v = Math.min(MAX_RUN, Math.max(MIN_RUN, Math.round(v)));
  num.value = v; state.run = v; range.value = v; clearStale(); render();
});
document.querySelectorAll('input[name="format"]').forEach((el) =>
  el.addEventListener('change', () => { state.format = el.value; clearStale(); render(); }));
document.querySelectorAll('input[name="colors"]').forEach((el) =>
  el.addEventListener('change', () => { state.colors = +el.value; clearStale(); render(); }));
$('doubleSide').addEventListener('change', (e) => { state.double = e.target.checked; clearStale(); render(); });

$('toForm').addEventListener('click', () => {
  renderSummary();
  document.getElementById('zayavka').scrollIntoView({ behavior: 'smooth' });
  $('fName').focus({ preventScroll: true });
});
$('backToCalc').addEventListener('click', () => {
  document.getElementById('calc').scrollIntoView({ behavior: 'smooth' });
});

// --- форма: локальная проверка, без отправки ---
const form = $('orderForm');
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const phoneRe = /^\+?[\d\s\-()]{8,}$/;
const tgRe = /^@[A-Za-z0-9_]{4,}$/;

function setErr(fieldId, errId, msg) {
  const field = $(fieldId).closest('.field');
  $(errId).textContent = msg || '';
  field.classList.toggle('invalid', !!msg);
  return !msg;
}

function validate() {
  const okName = setErr('fName', 'errName', $('fName').value.trim().length >= 2 ? '' : 'Укажите имя — минимум 2 символа.');
  const c = $('fContact').value.trim();
  const okContact = setErr('fContact', 'errContact',
    (emailRe.test(c) || phoneRe.test(c) || tgRe.test(c)) ? '' : 'Почта, телефон или @телеграм — в одном из форматов.');
  return okName && okContact;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validate()) {
    const bad = form.querySelector('.field.invalid input');
    if (bad) bad.focus();
    return;
  }
  checked = true;
  clearStale();
  const panel = $('checkPanel');
  const r = calc();
  const base = 'Сводка: ' + r.f.n + ' · ' + fmt(state.run) + ' экз. · ' + state.colors + ' цвета' +
    (state.double ? ' · двусторонняя' : ' · односторонняя') + ' · ориентировочно ' + fmt(r.total) +
    ' ₽.<br>Имя: ' + escapeHtml($('fName').value.trim()) + '. Контакт: ' + escapeHtml($('fContact').value.trim()) + '.';
  panel.dataset.base = base;
  $('cpBody').innerHTML = base;
  panel.hidden = false;
});

['fName', 'fContact', 'fComment'].forEach((id) =>
  $(id).addEventListener('input', () => { clearStale(); if ($(id).closest('.field').classList.contains('invalid')) validate(); }));

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

render();