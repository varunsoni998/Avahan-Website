/* What the committee has put on the website, for the first moment of a visit. Vercel keeps it close to the visitors for
   a few seconds, so it arrives long before the live connection, and it also works where that connection is blocked. */
module.exports = async (req, res) => {
    try {
        const r = await fetch('https://firestore.googleapis.com/v1/projects/avahan-vcet/databases/(default)/documents/site/main');
        if (!r.ok) throw new Error('db ' + r.status);
        const json = (await r.json()).fields.json.stringValue;
        JSON.parse(json);
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=15, stale-while-revalidate=45');
        res.end(json);
    } catch (e) { res.statusCode = 502; res.setHeader('Cache-Control', 'no-store'); res.end('Try again'); }
};
