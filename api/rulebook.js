/* One piece of an uploaded rulebook. The pieces live in Firestore; Vercel keeps a copy of each
   one close to the visitors, so a busy day does not use up the free Firestore allowance.
   A piece never changes: a new upload gets new ids. */
module.exports = async (req, res) => {
    const id = String((req.query && req.query.id) || '');
    if (!/^rb-[a-z0-9]{8,40}$/.test(id)) { res.statusCode = 400; return res.end('Bad id'); }
    try {
        const r = await fetch(`https://firestore.googleapis.com/v1/projects/avahan-vcet/databases/(default)/documents/site/${id}`);
        if (!r.ok) { res.statusCode = r.status === 404 ? 404 : 502; res.setHeader('Cache-Control', 'no-store'); return res.end('Not found'); }
        const body = Buffer.from((await r.json()).fields.img.stringValue, 'base64');
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=31536000, immutable');
        res.end(body);
    } catch (e) { res.statusCode = 502; res.setHeader('Cache-Control', 'no-store'); res.end('Try again'); }
};
