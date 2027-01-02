/* Everything the participants' app shows, in one small answer. Vercel keeps it for 10 seconds,
   so however many phones are open, the database is read only a few times a minute. */
const URL_ = id => `https://firestore.googleapis.com/v1/projects/avahan-vcet/databases/(default)/documents/site/${id}`;
let main = null, mainAt = 0;
const read = async id => {
    const r = await fetch(URL_(id));
    if (r.status === 404) return {};
    if (!r.ok) throw new Error('db ' + r.status);
    return JSON.parse((await r.json()).fields.json.stringValue || '{}');
};
module.exports = async (req, res) => {
    try {
        if (!main || Date.now() - mainAt > 45000) {
            const m = await read('main');
            main = { sports: (m.tournaments || []).map(t => ({ id: t.id, sport: t.sport, who: ['intra', 'inter', 'faculty'].filter(k => k === 'faculty' ? t.faculty === true : t[k] !== false) })), medals: ((m.leaderboard || {}).points || {})['2027'] || {} };
            mainAt = Date.now();
        }
        const s = await read('schedule');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=10, stale-while-revalidate=20');
        res.end(JSON.stringify({ at: Date.now(), draws: s.draws || [], sports: main.sports, medals: main.medals }));
    } catch (e) { res.statusCode = 502; res.setHeader('Cache-Control', 'no-store'); res.end('Try again'); }
};
