export const signIn = (db, email, password) => db.auth.signInWithPassword({ email, password });
export const signOut = (db) => db.auth.signOut();
export async function isAdmin(db) {
  const { data } = await db.rpc('is_admin');
  return data === true;
}

// Wires the administrator sign-in page
const $ = (id) => document.getElementById(id);
const say = (text) => { $('status').textContent = text; };
async function show(db) {
  if (!(await isAdmin(db))) { await signOut(db); return say('This account is not an administrator.'); }
  $('login').hidden = true; $('dash').hidden = false; say('');
  const { initDashboard } = await import('./dashboard.js');
  initDashboard(db);
}
async function start() {
  // Hold the form until sign-in is ready, so it is never posted to the static page (HTTP 405).
  $('login').onsubmit = (e) => { e.preventDefault(); say('Still loading. Try again in a moment, or refresh the page.'); };
  try {
    const { getClient } = await import('./supabase.js');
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
}
start();
