export const signIn = (db, email, password) => db.auth.signInWithPassword({ email, password });
export const signOut = (db) => db.auth.signOut();
export async function isAdmin(db) {
  const { data } = await db.rpc('is_admin');
  return data === true;
}
