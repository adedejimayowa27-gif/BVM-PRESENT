import { getClient } from './supabase.js';
import { signIn, signOut, isAdmin } from './auth.js';

const $ = (id) => document.getElementById(id);
const say = (text) => { $('status').textContent = text; };

async function show(db) {
  if (!(await isAdmin(db))) { await signOut(db); return say('This account is not an administrator.'); }
  const { data, error } = await db.from('mentees').select('full_name,is_published').order('full_name');
  if (error) return say('Mentees could not be loaded. Refresh to try again.');
  $('mentees').replaceChildren(...data.map((m) => {
    const li = document.createElement('li');
    li.textContent = `${m.full_name} (${m.is_published ? 'published' : 'draft'})`;
    return li;
  }));
  $('login').hidden = true; $('dash').hidden = false;
  say(data.length ? '' : 'No mentees yet.');
}

try {
  const db = await getClient();
  $('login').onsubmit = async (e) => {
    e.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(e.target));
    const { error } = await signIn(db, email, password);
    if (error) return say('Sign-in failed. Check your email and password.');
    await show(db);
  };
  $('logout').onclick = async () => { await signOut(db); location.reload(); };
  const { data } = await db.auth.getSession();
  if (data.session) await show(db);
} catch { say('Setup incomplete. Check the environment variables.'); }
