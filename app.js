import { createStore, isDemo } from './store.js';
import { t, setLang, CATEGORIES } from './i18n.js';

const view = document.getElementById('view');
const nav = document.getElementById('nav');
const fab = document.getElementById('fab');
const dialog = document.getElementById('dialog');

let store, data = null, user = null, authMode = 'login';
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
let month = today().slice(0, 7);

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => `${data.profile.currency === 'IDR' ? 'Rp' : 'NTD'} ${Math.round(n).toLocaleString('id-ID')}`;
const sum = list => list.reduce((a, r) => a + Number(r.amount), 0);
const shiftMonth = (m, n) => { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const monthName = (m, style = 'long') => new Date(m + '-01T00:00').toLocaleDateString(data.profile.lang === 'en' ? 'en-GB' : 'id-ID', style === 'long' ? { month: 'long', year: 'numeric' } : { month: 'short' });
const inMonth = (m, type) => data.transactions.filter(r => r.date.startsWith(m) && r.type === type);
const spentIn = category => sum(inMonth(month, 'expense').filter(r => r.category === category));
const hasMoneyData = () => data.transactions.length || data.budgets.length || data.goals.length;

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.hidden = true; }, 3500);
}
const fail = e => { console.error(e); toast(`${t('error')}: ${e.message || e}`); };

// Jalankan aksi tulis, muat ulang data, gambar ulang.
async function mutate(action) {
  try { await action(); await refresh(); return true; }
  catch (e) { fail(e); return false; }
}
async function refresh() {
  data = await store.load();
  setLang(data.profile.lang);
  render();
}

const bar = (value, max) => {
  const pct = max ? Math.round(value / max * 100) : 0;
  return `<div class="bar"><i style="width:${Math.min(pct, 100)}%"></i></div>`;
};
const level = (value, max) => (value > max ? 'over' : value >= max * 0.8 ? 'near' : '');
const monthPicker = () => `<div class="month"><button data-month="-1" aria-label="previous">‹</button><b>${monthName(month)}</b><button data-month="1" aria-label="next">›</button></div>`;

const screens = {
  home() {
    const income = sum(inMonth(month, 'income'));
    const expenses = inMonth(month, 'expense');
    const expense = sum(expenses);
    const cats = CATEGORIES.expense.map(c => [c, spentIn(c)]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
    const alerts = data.budgets.map(b => ({ ...b, spent: spentIn(b.category) })).filter(b => level(b.spent, b.amount));
    const months = [-5, -4, -3, -2, -1, 0].map(n => shiftMonth(month, n))
      .map(m => ({ m, i: sum(inMonth(m, 'income')), e: sum(inMonth(m, 'expense')) }));
    const peak = Math.max(1, ...months.flatMap(x => [x.i, x.e]));
    return `${monthPicker()}
      <section class="card hero"><small>${t('balance')}</small><h1>${money(income - expense)}</h1>
        <div class="two"><div><small>${t('income')}</small><b>${money(income)}</b></div><div><small>${t('expense')}</small><b>${money(expense)}</b></div></div></section>
      ${alerts.length ? `<section class="card"><h2>${t('alerts')}</h2>${alerts.map(b => `<p class="alert ${level(b.spent, b.amount)}">${t(b.category)} ${b.spent > b.amount ? t('over') : `${t('near')} ${Math.round(b.spent / b.amount * 100)}%`}</p>`).join('')}</section>` : ''}
      <section class="card"><h2>${t('byCategory')}</h2>${cats.length ? cats.map(([c, v]) => `<div class="row"><span>${t(c)} · ${Math.round(v / expense * 100)}%</span><b>${money(v)}</b></div>${bar(v, expense)}`).join('') : `<p class="muted">${t('empty')}</p>`}</section>
      <section class="card"><h2>${t('trend')}</h2><div class="chart">${months.map(x => `<div><span><i class="in" style="height:${x.i / peak * 100}%" title="${money(x.i)}"></i><i class="out" style="height:${x.e / peak * 100}%" title="${money(x.e)}"></i></span><small>${monthName(x.m, 'short')}</small></div>`).join('')}</div>
        <p class="legend"><i class="in"></i>${t('income')} <i class="out"></i>${t('expense')}</p></section>`;
  },
  tx() {
    const list = data.transactions.filter(r => r.date.startsWith(month))
      .sort((a, b) => b.date.localeCompare(a.date) || String(b.created_at ?? '').localeCompare(String(a.created_at ?? '')));
    return `${monthPicker()}<section class="card">${list.length ? list.map(r => `<button class="item" data-tx="${esc(r.id)}">
      <span><b>${t(r.category)}</b><small>${esc(r.date)}${r.note ? ' · ' + esc(r.note) : ''}</small></span>
      <b class="${r.type}">${r.type === 'income' ? '+' : '−'}${money(r.amount)}</b></button>`).join('') : `<p class="muted">${t('empty')}</p>`}</section>`;
  },
  budget() {
    return `${monthPicker()}<p class="muted">${t('budgetHint')}</p><section class="card">${CATEGORIES.expense.map(c => {
      const limit = Number(data.budgets.find(b => b.category === c)?.amount ?? 0);
      const spent = spentIn(c);
      return `<button class="item stack ${limit ? level(spent, limit) : ''}" data-budget="${c}">
        <div class="row"><b>${t(c)}</b><span>${limit ? `${money(spent)} / ${money(limit)}` : t('noBudget')}</span></div>
        ${limit ? `${bar(spent, limit)}<small>${spent > limit ? `${t('overBy')} ${money(spent - limit)}` : `${t('left')} ${money(limit - spent)}`}</small>` : ''}</button>`;
    }).join('')}</section>`;
  },
  goals() {
    return data.goals.length ? data.goals.map(g => `<button class="card item stack" data-goal="${esc(g.id)}">
      <div class="row"><b>${esc(g.name)}</b><span>${Math.floor(g.saved / g.target * 100)}%</span></div>${bar(g.saved, g.target)}
      <small>${money(g.saved)} / ${money(g.target)}${g.deadline ? ' · ' + esc(g.deadline) : ''}${Number(g.saved) >= Number(g.target) ? ' · ' + t('reached') : ''}</small></button>`).join('')
      : `<section class="card"><p class="muted">${t('empty')}</p></section>`;
  },
  profile() {
    return `${profileForm(t('save'))}
      <section class="card actions"><button data-act="export">${t('exportCsv')}</button>
      <a href="privacy.html">${t('privacy')}</a>
      ${isDemo ? '' : `<button data-act="logout">${t('logout')}</button>`}
      <button class="danger" data-act="delete-account">${t('deleteAccount')}</button></section>`;
  },
};

function profileForm(label) {
  const p = data.profile;
  const locked = p.currency && hasMoneyData();
  const opt = (v, text, cur) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${text}</option>`;
  return `<form class="card" id="profile-form">
    <label>${t('name')}<input name="name" maxlength="60" required value="${esc(p.name)}"></label>
    <label>${t('currency')}<select name="currency" ${locked ? 'disabled' : ''}>${opt('NTD', 'NTD (New Taiwan Dollar)', p.currency)}${opt('IDR', 'IDR (Rupiah)', p.currency)}</select></label>
    <small class="muted">${t('currencyNote')}</small>
    <label>${t('language')}<select name="lang">${opt('id', 'Bahasa Indonesia', p.lang)}${opt('en', 'English', p.lang)}</select></label>
    <button class="primary">${label}</button></form>`;
}

function authScreen() {
  const recovery = authMode === 'recovery';
  const signup = authMode === 'signup';
  return `<div class="brand"><img src="icon.svg" alt=""><h1>Finhab</h1><p>${t('tagline')}</p></div>
    <form class="card" id="auth-form">
      ${recovery ? '' : `<label>${t('email')}<input name="email" type="email" autocomplete="email" required></label>`}
      <label>${t(recovery ? 'newPassword' : 'password')}<input name="password" type="password" minlength="${recovery || signup ? 8 : 1}" autocomplete="${recovery || signup ? 'new-password' : 'current-password'}" required></label>
      <button class="primary">${t(recovery ? 'save' : authMode)}</button>
      ${signup ? `<small class="muted">${t('agree')} <a href="privacy.html">${t('privacy')}</a>.</small>` : ''}
      ${recovery ? '' : `<button type="button" class="link" data-act="switch-auth">${t(signup ? 'hasAccount' : 'noAccount')}</button>
      <button type="button" class="link" data-act="forgot">${t('forgot')}</button>`}
    </form>`;
}

function render() {
  const signedIn = user && data && authMode !== 'recovery';
  const ready = signedIn && data.profile.currency;
  const tab = screens[location.hash.slice(1)] ? location.hash.slice(1) : 'home';
  nav.hidden = !ready;
  fab.hidden = !ready || tab === 'profile';
  document.getElementById('demo').hidden = !isDemo;
  document.getElementById('demo').textContent = t('demo');
  if (!signedIn) view.innerHTML = authScreen();
  else if (!ready) view.innerHTML = `<h2>${t('welcome')}</h2>${profileForm(t('start'))}`;
  else view.innerHTML = screens[tab]();
  nav.innerHTML = ['home', 'tx', 'budget', 'goals', 'profile'].map(k => `<a href="#${k}" class="${k === tab ? 'on' : ''}">${t(k)}</a>`).join('');
  fab.setAttribute('aria-label', t(tab === 'goals' ? 'addGoal' : 'add'));
}

// Dialog formulir. onSave menerima nilai formulir; onDelete opsional.
function openForm(title, fields, onSave, onDelete) {
  dialog.innerHTML = `<form><h2>${title}</h2>${fields}<div class="buttons">
    ${onDelete ? `<button type="button" class="danger" data-del>${t('delete')}</button>` : ''}
    <button type="button" data-cancel>${t('cancel')}</button><button class="primary">${t('save')}</button></div></form>`;
  const form = dialog.querySelector('form');
  const run = async action => {
    const buttons = form.querySelectorAll('button');
    buttons.forEach(b => { b.disabled = true; });
    if (await mutate(action)) dialog.close();
    else buttons.forEach(b => { b.disabled = false; });
  };
  form.onsubmit = e => { e.preventDefault(); run(() => onSave(Object.fromEntries(new FormData(form)))); };
  form.querySelector('[data-cancel]').onclick = () => dialog.close();
  if (onDelete) form.querySelector('[data-del]').onclick = () => { if (confirm(t('confirmDelete'))) run(onDelete); };
  dialog.showModal();
}

// Nominal selalu bilangan bulat (NTD dan IDR).
const numberField = (name, label, value, min = 1) =>
  `<label>${label}<input name="${name}" type="number" inputmode="numeric" step="1" min="${min}" max="999999999999" required value="${value ?? ''}"></label>`;

function txForm(row) {
  const r = row ?? { type: 'expense', category: 'food', date: month === today().slice(0, 7) ? today() : month + '-01', note: '' };
  const options = (type, selected) => CATEGORIES[type].map(c => `<option value="${c}" ${c === selected ? 'selected' : ''}>${t(c)}</option>`).join('');
  openForm(t(row ? 'edit' : 'add'), `
    <div class="seg">${['expense', 'income'].map(v => `<label><input type="radio" name="type" value="${v}" ${r.type === v ? 'checked' : ''}><span>${t(v)}</span></label>`).join('')}</div>
    ${numberField('amount', t('amount'), r.amount)}
    <label>${t('category')}<select name="category">${options(r.type, r.category)}</select></label>
    <label>${t('date')}<input name="date" type="date" required value="${esc(r.date)}"></label>
    <label>${t('note')}<input name="note" maxlength="200" value="${esc(r.note)}"></label>`,
    async v => {
      await store.save('transactions', { ...(row && { id: row.id }), type: v.type, amount: Number(v.amount), category: v.category, date: v.date, note: v.note.trim() });
      month = v.date.slice(0, 7);
    },
    row && (() => store.remove('transactions', row.id)));
  dialog.querySelectorAll('[name=type]').forEach(radio => {
    radio.onchange = () => { dialog.querySelector('[name=category]').innerHTML = options(radio.value); };
  });
}

function goalForm(goal) {
  openForm(t(goal ? 'editGoal' : 'addGoal'), `
    <label>${t('goalName')}<input name="name" maxlength="60" required value="${esc(goal?.name)}"></label>
    ${numberField('target', t('target'), goal?.target)}
    ${numberField('saved', t('savedAmount'), goal?.saved ?? 0, 0)}
    <label>${t('deadline')}<input name="deadline" type="date" value="${esc(goal?.deadline)}"></label>`,
    v => store.save('goals', { ...(goal && { id: goal.id }), name: v.name.trim(), target: Number(v.target), saved: Number(v.saved), deadline: v.deadline || null }),
    goal && (() => store.remove('goals', goal.id)));
}

function budgetForm(category) {
  const current = data.budgets.find(b => b.category === category)?.amount ?? '';
  openForm(t(category), numberField('amount', t('monthlyLimit'), current, 0), v => store.setBudget(category, Number(v.amount)));
}

function exportCsv() {
  // Awalan ' mencegah teks dibaca sebagai rumus oleh aplikasi spreadsheet.
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const rows = [['date', 'type', 'category', 'amount', 'currency', 'note'],
    ...data.transactions.map(r => [r.date, r.type, r.category, r.amount, data.profile.currency, r.note])];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.map(cell).join(',')).join('\n')], { type: 'text/csv' }));
  a.download = 'finhab-transactions.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

view.addEventListener('click', async e => {
  const el = e.target.closest('[data-month],[data-tx],[data-goal],[data-budget],[data-act]');
  if (!el) return;
  const d = el.dataset;
  if (d.month) { month = shiftMonth(month, Number(d.month)); render(); }
  else if (d.tx) txForm(data.transactions.find(r => String(r.id) === d.tx));
  else if (d.goal) goalForm(data.goals.find(r => String(r.id) === d.goal));
  else if (d.budget) budgetForm(d.budget);
  else if (d.act === 'switch-auth') { authMode = authMode === 'login' ? 'signup' : 'login'; render(); }
  else if (d.act === 'export') exportCsv();
  else if (d.act === 'logout') store.signOut().catch(fail);
  else if (d.act === 'delete-account' && confirm(t('confirmAccount'))) {
    try { await store.deleteAccount(); location.hash = ''; if (isDemo) await refresh(); }
    catch (err) { fail(err); }
  } else if (d.act === 'forgot') {
    const email = view.querySelector('[name=email]').value.trim();
    if (!email) return toast(t('needEmail'));
    store.resetPassword(email).then(() => toast(t('resetSent'))).catch(fail);
  }
});

view.addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  const v = Object.fromEntries(new FormData(form));
  const button = form.querySelector('.primary');
  button.disabled = true;
  try {
    if (form.id === 'profile-form') {
      const patch = { name: v.name.trim(), lang: v.lang, ...(v.currency && { currency: v.currency }) };
      if (await mutate(() => store.saveProfile(patch))) toast(t('saved'));
    } else if (authMode === 'recovery') {
      await store.updatePassword(v.password);
      authMode = 'login';
      await refresh();
    } else if (authMode === 'signup') {
      const result = await store.signUp(v.email, v.password);
      if (!result.session) { authMode = 'login'; render(); toast(t('confirmEmail')); }
    } else {
      await store.signIn(v.email, v.password);
    }
  } catch (err) { fail(err); }
  finally { button.disabled = false; }
});

fab.onclick = () => (location.hash === '#goals' ? goalForm() : txForm());
addEventListener('hashchange', () => { if (data) render(); });

try {
  store = await createStore();
  setLang(navigator.language.startsWith('id') ? 'id' : 'en');
  let loadedFor = null;
  store.onAuth(async (next, event) => {
    user = next;
    if (event === 'PASSWORD_RECOVERY') authMode = 'recovery';
    if (!user) { data = null; loadedFor = null; dialog.close(); return render(); }
    // Pembaruan token tidak perlu memuat ulang (agar isian formulir tidak hilang).
    if (loadedFor === user.id && event !== 'PASSWORD_RECOVERY') return;
    loadedFor = user.id;
    try { await refresh(); } catch (e) { loadedFor = null; fail(e); }
  });
} catch (e) {
  view.textContent = 'Tidak bisa memuat aplikasi. Periksa koneksi internet. / Could not load the app.';
  console.error(e);
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.error);
