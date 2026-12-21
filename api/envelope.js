const { createHash } = require('crypto');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const token = req.body?.token;
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{32,128}$/.test(token)) return res.status(404).end();

  const hash = createHash('sha256').update(token).digest('hex');
  const key = process.env.SUPABASE_SECRET_KEY;
  const select = 'expires_at,mentees(full_name,status,christmas_messages(body,remarks),recognition_awards(title,citation))';
  const r = await fetch(`${process.env.SUPABASE_URL}/rest/v1/access_tokens?token_hash=eq.${hash}&revoked_at=is.null&select=${select}`,
    { headers: { apikey: key } });
  if (!r.ok) return res.status(502).end();

  const [row] = await r.json();
  const m = row?.mentees;
  const expired = row?.expires_at && new Date(row.expires_at) < new Date();
  if (!['published', 'sent'].includes(m?.status) || expired) return res.status(404).end();
  res.status(200).json({ name: m.full_name, published: true,
    message: m.christmas_messages?.body ?? null, remarks: m.christmas_messages?.remarks ?? null,
    award: m.recognition_awards?.title ?? null, citation: m.recognition_awards?.citation ?? null });
};
