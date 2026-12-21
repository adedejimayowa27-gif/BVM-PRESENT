module.exports = (req, res) => {
  const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: anonKey } = process.env;
  if (!url || !anonKey) return res.status(500).json({ error: 'Not configured' });
  res.status(200).json({ url, anonKey });
};
