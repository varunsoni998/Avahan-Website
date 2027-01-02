/**
 * Committee admin · Rulebooks tab: upload, download and delete the PDF of each rulebook.
 * A PDF is cut into pieces, because one database record holds at most 1 MB.
 */
const RB_MAX_MB = 15, RB_PIECE = 720000;   // bytes in a piece, a multiple of 3
let rbBusy = '';

const rbSize = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';

function renderAdminRulebooks() {
    const box = document.getElementById('adminRulebooks');
    if (!box) return;
    const row = (mode, shape) => {
        const f = rulebookOf(mode, shape), key = rbKey(mode, shape), raw = getStore().site[key] || '', busy = rbBusy.startsWith(key + '|');
        const about = busy ? rbBusy.split('|')[1]
            : !f ? 'No file. It is not offered on the website'
            : f.own ? `${f.name} · ${rbSize(f.size)} · uploaded ${new Date(f.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
            : f.same ? 'Same file as Intra' : 'The file that came with the website';
        const off = rbBusy ? 'disabled' : '';
        return `<div class="row rb-row">
            <div class="main"><div style="min-width:0"><b>${RB_SHAPES[shape]}</b><span>${escapeHtml(about)}</span></div></div>
            <div class="tools">
                <label class="btn btn-secondary btn-sm file-btn ${off}"><i data-lucide="upload"></i>${f ? 'Replace' : 'Upload'}<input type="file" accept="application/pdf,.pdf" ${off} aria-label="Upload the ${RB_MODES[mode]} ${RB_SHAPES[shape].toLowerCase()} rulebook" onchange="uploadRulebook('${mode}', '${shape}', this)"></label>
                ${f ? `<button class="icon-btn" ${off} title="Download" aria-label="Download the ${RB_MODES[mode]} ${RB_SHAPES[shape].toLowerCase()} rulebook" onclick="adminGetRulebook('${mode}', '${shape}')"><i data-lucide="download"></i></button>` : ''}
                ${raw ? `<button class="icon-btn" ${off} title="Put the first file back" aria-label="Put the first ${RB_MODES[mode]} ${RB_SHAPES[shape].toLowerCase()} file back" onclick="resetRulebook('${mode}', '${shape}')"><i data-lucide="rotate-ccw"></i></button>` : ''}
                ${f ? `<button class="icon-btn danger" ${off} title="Delete" aria-label="Delete the ${RB_MODES[mode]} ${RB_SHAPES[shape].toLowerCase()} rulebook" onclick="deleteRulebook('${mode}', '${shape}')"><i data-lucide="trash-2"></i></button>` : ''}
            </div></div>`;
    };
    const where = { intra: 'Intra page and its sport cards', inter: 'Inter page and its sport cards', faculty: 'Faculty page and its sport cards' };
    box.innerHTML = `<h4><i data-lucide="file-text"></i>Rulebooks</h4>
        <p class="muted" style="margin:0 0 14px">Upload a PDF of up to ${RB_MAX_MB} MB. It goes live as soon as it is saved. People get the portrait and the landscape one with a single click.</p>
        ${Object.keys(RB_MODES).map(mode => `<p class="list-title">${RB_MODES[mode]} <span class="muted">· ${where[mode]}</span></p>
        <div class="rows rb-rows">${row(mode, 'tall')}${row(mode, 'wide')}</div>`).join('')}`;
    refreshIcons();
}
function rbProgress(key, text) { rbBusy = key ? key + '|' + text : ''; renderAdminRulebooks(); }

function rbDropParts(raw) {
    let parts = [];
    try { parts = JSON.parse(raw).parts || []; } catch (e) { return; }
    parts.forEach(id => cloudDropPhoto('cloud:' + id));
}
/* Change one rulebook and, once that is live, clear away the old pieces */
async function rbSet(mode, shape, value) {
    const store = getStore(), key = rbKey(mode, shape), old = store.site[key] || '';
    store.site[key] = value;
    saveStore(store); renderAdminRulebooks(); renderRulebookLinks();
    const ok = await cloudPushNow();
    if (ok && old !== value) rbDropParts(old);
    return ok;
}

async function uploadRulebook(mode, shape, input) {
    const file = input.files[0], key = rbKey(mode, shape);
    input.value = '';
    if (!file || rbBusy) return;
    if (!Cloud.isAdmin || !Cloud._fs || Cloud.failed || !Cloud.synced) { adminToast('The live data has not loaded. Reload the page and try again.', 'err'); return; }
    const head = new TextDecoder('latin1').decode(await file.slice(0, 1024).arrayBuffer());
    if (!head.includes('%PDF-')) { adminToast('That is not a PDF. Save it as a PDF first.', 'err'); return; }
    if (file.size > RB_MAX_MB * 1048576) { adminToast(`That PDF is ${rbSize(file.size)}. The limit is ${RB_MAX_MB} MB, so make it smaller first.`, 'err'); return; }
    const { setDoc, doc, serverTimestamp } = Cloud._fs, count = Math.ceil(file.size / RB_PIECE), made = [];
    const tag = 'rb-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8).padEnd(6, '0');
    const leave = e => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', leave);
    try {
        for (let i = 0; i < count; i++) {
            rbProgress(key, `Uploading: ${Math.round(i / count * 100)}%. Keep this page open`);
            const img = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(',')[1]); r.onerror = rej; r.readAsDataURL(file.slice(i * RB_PIECE, (i + 1) * RB_PIECE)); });
            const id = tag + i.toString(36).padStart(2, '0');
            made.push(id);
            await setDoc(doc(Cloud._db, 'site', id), { img, addedAt: serverTimestamp(), addedBy: (Cloud.user && Cloud.user.email) || '' });
        }
        rbBusy = '';
        const ok = await rbSet(mode, shape, JSON.stringify({ name: file.name.slice(0, 80), size: file.size, at: Date.now(), parts: made }));
        if (ok) adminToast(`${RB_MODES[mode]} ${RB_SHAPES[shape].toLowerCase()} rulebook uploaded. It is live now.`);
    } catch (e) {
        console.warn(e);
        made.forEach(id => cloudDropPhoto('cloud:' + id));
        adminToast('The rulebook was not uploaded. Check the internet connection and try again.', 'err');
    } finally { rbBusy = ''; window.removeEventListener('beforeunload', leave); renderAdminRulebooks(); }
}

async function adminGetRulebook(mode, shape) {
    const f = rulebookOf(mode, shape);
    if (!f) return;
    if (f.parts) adminToast('Getting the file…');
    try { rbSave(await rulebookUrl(f), rulebookFileName(mode, shape)); }
    catch (e) { console.warn(e); adminToast('The file did not download. Try again.', 'err'); }
}
async function deleteRulebook(mode, shape) {
    if (!await adminAsk(`Delete the ${RB_MODES[mode]} ${RB_SHAPES[shape].toLowerCase()} rulebook?`, 'People can no longer download it. You can upload another one at any time.', { yes: 'Delete' })) return;
    if (await rbSet(mode, shape, 'none')) adminToast('Rulebook deleted');
}
async function resetRulebook(mode, shape) {
    const text = mode === 'faculty' ? 'Faculty will get the same file as Intra.' : 'The file that came with the website is used again, and the uploaded one is deleted.';
    if (!await adminAsk('Put the first file back?', text, { yes: 'Put it back' })) return;
    if (await rbSet(mode, shape, '')) adminToast('The first file is back');
}
