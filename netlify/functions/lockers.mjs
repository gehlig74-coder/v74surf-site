// Returns the list of Pudo lockers (online, type "Locker") in a small format for the checkout search.
// Source: The Courier Guy public endpoint (no key needed, confirmed by TCG support 17 Dec 2026, case #03661157).
const SRC = 'https://api-pudo.co.za/api/v1/guest/lockers-data';

export default async () => {
  try {
    const r = await fetch(SRC, { headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error('Pudo list returned ' + r.status);
    const all = await r.json();
    const list = (Array.isArray(all) ? all : [])
      .filter(l => l && l.type && l.type.id === 2 && l.status === 'online')
      .map(l => {
        const d = l.detailed_address || {};
        return {
          c: l.code,
          n: (l.name || '').trim(),
          a: (d.formatted_address || l.address || '').trim(),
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
