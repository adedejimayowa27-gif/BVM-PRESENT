const { createHash } = require('crypto');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const token = req.body?.token;
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{32,128}$/.test(token)) return res.status(404).end();

  const hash = createHash('sha256').update(token).digest('hex');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const select = 'expires_at,mentees(full_name,is_published,christmas_messages(body,remarks),recognition_awards(title,citation))';
  const r = await fetch(`${process.env.SUPABASE_URL}/rest/v1/access_tokens?token_hash=eq.${hash}&revoked_at=is.null&select=${select}`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!r.ok) return res.status(502).end();

  const [row] = await r.json();
  const m = row?.mentees;
  const msg = m?.christmas_messages, award = m?.recognition_awards;
  const expired = row?.expires_at && new Date(row.expires_at) < new Date();
  if (!m?.is_published || expired || !msg || !award) return res.status(404).end();
  res.status(200).json({ name: m.full_name, message: msg.body, remarks: msg.remarks, award: award.title, citation: award.citation });
};
