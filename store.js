// Lapisan data: Supabase bila config.js terisi, selain itu localStorage (mode demo).
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const isDemo = !SUPABASE_URL || !SUPABASE_ANON_KEY;

const check = ({ data, error }) => { if (error) throw error; return data; };

function demoStore() {
  const KEY = 'finhab-demo';
  const empty = () => ({ profile: { name: '', currency: null, lang: 'id' }, transactions: [], budgets: [], goals: [] });
  const read = () => JSON.parse(localStorage.getItem(KEY)) || empty();
  const write = db => localStorage.setItem(KEY, JSON.stringify(db));
  const change = fn => { const db = read(); fn(db); write(db); };
  return {
    onAuth(cb) { cb({ id: 'demo', email: 'demo' }); },
    async load() { return read(); },
    async saveProfile(p) { change(db => Object.assign(db.profile, p)); },
    async save(table, row) {
      change(db => {
        const i = db[table].findIndex(r => r.id === row.id);
        if (i >= 0) db[table][i] = { ...db[table][i], ...row };
        else db[table].push({ ...row, id: crypto.randomUUID?.() ?? String(Date.now() + Math.random()) });
      });
    },
    async remove(table, id) { change(db => { db[table] = db[table].filter(r => r.id !== id); }); },
    async setBudget(category, amount) {
      change(db => {
        db.budgets = db.budgets.filter(b => b.category !== category);
        if (amount > 0) db.budgets.push({ category, amount });
      });
    },
    async deleteAccount() { localStorage.removeItem(KEY); },
  };
}

async function supabaseStore() {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  let uid = null;

  // Supabase membatasi 1000 baris per permintaan, jadi diambil per halaman.
  async function all(table, order) {
    const rows = [];
    for (let from = 0; ; from += 1000) {
      const page = check(await sb.from(table).select('*').order(order).range(from, from + 999));
      rows.push(...page);
      if (page.length < 1000) return rows;
    }
  }

  return {
    onAuth(cb) {
      sb.auth.onAuthStateChange((event, session) => {
        uid = session?.user.id ?? null;
        // setTimeout: memanggil Supabase langsung di dalam callback ini bisa macet.
        setTimeout(() => cb(session?.user ?? null, event), 0);
      });
    },
    async signIn(email, password) { check(await sb.auth.signInWithPassword({ email, password })); },
    async signUp(email, password) {
      return check(await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.href.split('#')[0] } }));
    },
    async resetPassword(email) { check(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] })); },
    async updatePassword(password) { check(await sb.auth.updateUser({ password })); },
    async signOut() { check(await sb.auth.signOut()); },
    async load() {
      const [profile, transactions, budgets, goals] = await Promise.all([
        sb.from('profiles').select('*').eq('id', uid).single().then(check),
        all('transactions', 'id'), all('budgets', 'category'), all('goals', 'created_at'),
      ]);
      return { profile, transactions, budgets, goals };
    },
    async saveProfile(p) { check(await sb.from('profiles').update(p).eq('id', uid)); },
    async save(table, { id, ...row }) {
      check(id ? await sb.from(table).update(row).eq('id', id) : await sb.from(table).insert(row));
    },
    async remove(table, id) { check(await sb.from(table).delete().eq('id', id)); },
    async setBudget(category, amount) {
      check(amount > 0
        ? await sb.from('budgets').upsert({ user_id: uid, category, amount })
        : await sb.from('budgets').delete().eq('user_id', uid).eq('category', category));
    },
    async deleteAccount() {
      check(await sb.rpc('delete_my_account'));
      await sb.auth.signOut({ scope: 'local' });
    },
  };
}

export const createStore = async () => (isDemo ? demoStore() : supabaseStore());
