// Returns the list of Pudo lockers (type "Locker", online or offline: Pudo's status flips often, so offline ones are kept) in a small format for the checkout search.
// Source: The Courier Guy public endpoint (no key needed, confirmed by TCG support 17 Dec 2026, case #03661157).
const SRC = 'https://api-pudo.co.za/api/v1/guest/lockers-data';

// Pudo's formatted_address is often a Google plus code ("W225+7R, Randburg"), so build a readable street address instead.
const PLUS = /^[A-Z0-9]{4,8}\+[A-Z0-9]{2,3}\b/;
function niceAddress(l, d) {
  const num = String(d.street_number || '').trim();
  const street = String(d.street_name || '').trim();
  let a = street ? ((/[1-9a-z]/i.test(num) ? num + ' ' : '') + street) : '';
  if (!a) a = String(d.formatted_address || '').trim();
  if (!a || PLUS.test(a)) a = String(l.address || '').trim();
  if (PLUS.test(a)) a = '';
  const seen = new Set(), parts = [];
  for (const part of a.replace(/^[\s.,]+/, '').split(',')) {
    const t = part.trim(); const k = t.toLowerCase();
    if (t && !seen.has(k) && k !== 'south africa') { seen.add(k); parts.push(t); }
  }
  const loc = String(d.locality || (l.place && l.place.town) || '').trim();
  if (loc && !seen.has(loc.toLowerCase())) parts.push(loc);
  return parts.join(', ');
}

export default async () => {
  try {
    const r = await fetch(SRC, { headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error('Pudo list returned ' + r.status);
    const all = await r.json();
    const list = (Array.isArray(all) ? all : [])
      .filter(l => l && l.type && l.type.id === 2)
      .map(l => {
        const d = l.detailed_address || {};
        return {
          c: l.code,
          n: (l.name || '').trim(),
          a: niceAddress(l, d),
          t: (d.sublocality || d.locality || (l.place && l.place.town) || '').trim(),
          p: (d.province || '').trim()
        };
      })
      .filter(l => l.c && l.n)
      .sort((x, y) => x.n.localeCompare(y.n));
    return new Response(JSON.stringify(list), {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'public, max-age=3600',
        'netlify-cdn-cache-control': 'public, durable, s-maxage=86400, stale-while-revalidate=604800'
      }
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'lockers unavailable' }), {
      status: 502,
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
    });
  }
};

export const config = { path: '/api/lockers' };
