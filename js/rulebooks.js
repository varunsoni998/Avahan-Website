/**
 * Rulebooks: Intra, Inter and Faculty, each in portrait and landscape.
 * The committee changes them in Admin > Rulebooks. Each one is kept as site.rulebook_<mode>_<shape>:
 *   ''      the PDF that came with the website (Faculty: whatever Intra has)
 *   'none'  deleted, so it is not offered
 *   JSON    an uploaded PDF: { name, size, at, parts: [ids of its pieces] }
 */
const RB_MODES = { intra: 'Intra', inter: 'Inter', faculty: 'Faculty' };
const RB_SHAPES = { tall: 'Portrait', wide: 'Landscape' };
const RB_FILES = {
    intra: { tall: 'assets/AVAHAN_2027_Intra_Rulebook.pdf', wide: 'assets/AVAHAN_2027_Intra_Rulebook_Landscape.pdf' },
    inter: { tall: 'assets/AVAHAN_2027_Rulebook.pdf', wide: 'assets/AVAHAN_2027_Rulebook_Landscape.pdf' }
};
const rbKey = (mode, shape) => `rulebook_${mode}_${shape}`;

/* What is on offer now: { own, url } or { own, parts, name, size, at }, or null when deleted */
function rulebookOf(mode, shape) {
    const v = ((getStore().site || {})[rbKey(mode, shape)]) || '';
    if (v === 'none') return null;
    if (v) { try { const f = JSON.parse(v); if (Array.isArray(f.parts) && f.parts.length) return Object.assign({ own: true }, f); } catch (e) {} }
    if (mode === 'faculty') { const f = rulebookOf('intra', shape); return f && Object.assign({}, f, { own: false, same: true }); }
    return { own: false, url: RB_FILES[mode][shape] };
}
const rulebookFileName = (mode, shape) => `AVAHAN 2027 ${RB_MODES[mode]} Rulebook ${RB_SHAPES[shape]}.pdf`;

/* An uploaded PDF is put back together from its pieces */
const rbReady = {};
function rulebookUrl(f, onPart) {
    if (f.url) return Promise.resolve(f.url);
    const key = f.parts.join();
    if (!rbReady[key]) rbReady[key] = (async () => {
        let done = 0;
        const bufs = await Promise.all(f.parts.map(async id => { const b = await rulebookPart(id); done++; if (onPart) onPart(done / f.parts.length); return b; }));
        const blob = new Blob(bufs, { type: 'application/pdf' });
        if (f.size && blob.size !== f.size) throw new Error('incomplete');
        return URL.createObjectURL(blob);
    })().catch(e => { delete rbReady[key]; throw e; });
    return rbReady[key];
}
async function rulebookPart(id) {
    try {
        const r = await fetch('/api/rulebook?id=' + encodeURIComponent(id));
        if (r.ok && /octet-stream/.test(r.headers.get('content-type') || '')) return await r.arrayBuffer();
    } catch (e) {}
    const r = await fetch(CLOUD_PHOTO_URL(id));   // straight from the database when the quick copy is not there
    if (!r.ok) throw new Error('piece ' + r.status);
    const bin = atob((await r.json()).fields.img.stringValue), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
}
function rbSave(url, name) {
    const a = document.createElement('a');
    a.href = url; a.download = name; a.hidden = true;
    document.body.appendChild(a); a.click(); a.remove();
}

/* One click downloads every version of that rulebook */
async function downloadRulebook(mode) {
    const files = Object.keys(RB_SHAPES).map(shape => ({ shape, f: rulebookOf(mode, shape) })).filter(x => x.f);
    if (!files.length) return;
    document.querySelectorAll('.rb-note').forEach(n => n.remove());
    const note = document.createElement('div');
    note.className = 'rb-note'; note.setAttribute('role', 'status');
    note.innerHTML = `<b>Downloading the ${RB_MODES[mode].toLowerCase()} rulebook${files.length > 1 ? ', portrait and landscape' : ''}</b><span class="rb-say">${files.some(x => x.f.parts) ? 'Getting it ready…' : ''}</span>
        <span class="rb-links"></span><button type="button" aria-label="Close">&times;</button>`;
    note.querySelector('button').onclick = () => note.remove();
    document.body.appendChild(note);
    const say = note.querySelector('.rb-say'), links = note.querySelector('.rb-links');
    let failed = 0;
    for (let i = 0; i < files.length; i++) {
        const { shape, f } = files[i], name = rulebookFileName(mode, shape);
        try {
            const url = f.url || await rulebookUrl(f, p => { say.textContent = `Getting the ${RB_SHAPES[shape].toLowerCase()} one: ${Math.round(p * 100)}%`; });
            rbSave(url, name);
            const a = document.createElement('a');
            a.href = url; a.download = name; a.textContent = RB_SHAPES[shape];
            links.appendChild(a);
        } catch (e) { console.warn(e); failed++; }
        if (i < files.length - 1) await new Promise(r => setTimeout(r, 600));
    }
    say.textContent = failed ? 'Something did not download. Check the internet connection and try again.' : files.length > 1 ? 'If one is missing, tap it here:' : 'If it does not start, tap it here:';
    setTimeout(() => note.remove(), 15000);
}
document.addEventListener('click', e => {
    const link = e.target.closest && e.target.closest('[data-rulebook]');
    if (!link) return;
    e.preventDefault();
    downloadRulebook(link.dataset.rulebook);
});

/* Hide the links of a rulebook that has no file. The Faculty link shows on shared pages only when it has its own file. */
function renderRulebookLinks() {
    document.querySelectorAll('[data-rulebook]').forEach(a => {
        const both = Object.keys(RB_SHAPES).map(s => rulebookOf(a.dataset.rulebook, s));
        a.hidden = !both.some(f => f && (a.dataset.own === undefined || f.own));
    });
}
document.addEventListener('DOMContentLoaded', renderRulebookLinks);
window.addEventListener('avahan:data', renderRulebookLinks);
