/**
 * Committee admin · Committee tab (people and photos) and Payment & links tab
 * (payment contact, WhatsApp groups). Every change saves by itself and goes live.
 */

/* ---------- Photos kept in their own record ---------- */
async function uploadCloudPhoto(input, side, limit, old, apply) {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    adminToast('Adding the photo…');
    const img = await shrinkImage(file, side, limit);
    if (!img) { adminToast('This photo type is not supported. Use a JPG or PNG.', 'err'); return; }
    let ref;
    try { ref = await cloudSavePhoto(img); }
    catch (e) { console.warn(e); adminToast('The photo was not saved. Check the internet connection and try again.', 'err'); return; }
    const store = getStore();
    if (!apply(store, ref)) { cloudDropPhoto(ref); adminToast('This was deleted by someone else.', 'err'); return; }
    saveStore(store);
    renderAdminCommittee(); renderAdminLinks();
    if (await cloudPushNow()) { cloudDropPhoto(old); adminToast('Photo added. It is live now.'); }
}

async function removeCloudPhoto(title, old, clear) {
    if (!await adminAsk(title, 'The placeholder shows again until you add a new one.', { yes: 'Remove' })) return;
    const store = getStore();
    clear(store); saveStore(store);
    renderAdminCommittee(); renderAdminLinks();
    if (await cloudPushNow()) { cloudDropPhoto(old); adminToast('Removed'); }
}

const uploadBtn = (label, call) => `<label class="btn btn-secondary btn-sm file-btn"><i data-lucide="upload"></i>${label}<input type="file" accept="image/*" onchange="${call}"></label>`;

/* ---------- Committee ---------- */
function renderAdminCommittee() {
    const list = document.getElementById('adminPeopleList'), gp = document.getElementById('adminGroupPhoto');
    if (!list || !gp) return;
    const store = getStore(), photo = store.site.groupPhoto, people = store.people || [];
    gp.innerHTML = `<h4><i data-lucide="users"></i>Group photo</h4>
        <div class="photo-set">
            <div class="photo-box wide">${photo ? photoTag(photo, 'Group photo') : '<span>No photo yet</span>'}</div>
            <div><p class="muted">Shown at the top of the Committee page. A wide photo looks best.</p>
            <div class="btn-row">${uploadBtn(photo ? 'Change photo' : 'Upload photo', 'setGroupPhoto(this)')}${photo ? '<button class="btn btn-ghost btn-sm" onclick="clearGroupPhoto()"><i data-lucide="trash-2"></i>Remove</button>' : ''}</div></div>
        </div>`;
    list.innerHTML = people.map((m, i) => `
        <div class="row">
            <div class="main">
                <span class="person-thumb">${escapeHtml(String(m.name || '?').split(/\s+/).slice(0, 2).map(p => p[0] || '').join('').toUpperCase())}${photoTag(m.photo, '')}</span>
                <div style="min-width:0"><b>${escapeHtml(m.name)}</b><span>${escapeHtml(m.post || (/faculty/i.test(m.level) ? 'Faculty coordinator' : 'Head'))}${m.phone ? ` · ${escapeHtml(m.phone)}` : ''}</span></div>
            </div>
            <div class="tools">
                <label class="icon-btn file-btn" title="${m.photo ? 'Change' : 'Add'} photo"><i data-lucide="camera"></i><input type="file" accept="image/*" aria-label="Photo of ${escapeHtml(m.name)}" onchange="setPersonPhoto('${m.id}', this)"></label>
                ${m.photo ? `<button class="icon-btn" title="Remove photo" aria-label="Remove photo of ${escapeHtml(m.name)}" onclick="clearPersonPhoto('${m.id}')"><i data-lucide="image-off"></i></button>` : ''}
                <button class="icon-btn" title="Move up" aria-label="Move ${escapeHtml(m.name)} up" ${i ? '' : 'disabled'} onclick="movePerson('${m.id}', -1)"><i data-lucide="arrow-up"></i></button>
                <button class="icon-btn" title="Move down" aria-label="Move ${escapeHtml(m.name)} down" ${i < people.length - 1 ? '' : 'disabled'} onclick="movePerson('${m.id}', 1)"><i data-lucide="arrow-down"></i></button>
                ${EDIT_BTN(`editPerson('${m.id}')`, 'member')}
                <button class="icon-btn danger" title="Remove member" aria-label="Remove ${escapeHtml(m.name)}" onclick="deletePerson('${m.id}')"><i data-lucide="trash-2"></i></button>
            </div>
        </div>`).join('');
    fillPhotos(gp); fillPhotos(list);
    refreshIcons();
}

const findPerson = (store, id) => (store.people || []).find(p => p.id === id);
function setGroupPhoto(input) { uploadCloudPhoto(input, 1600, 420000, getStore().site.groupPhoto, (s, ref) => { s.site.groupPhoto = ref; return true; }); }
function clearGroupPhoto() { removeCloudPhoto('Remove the group photo?', getStore().site.groupPhoto, s => { s.site.groupPhoto = ''; }); }
function setPersonPhoto(id, input) {
    const m = findPerson(getStore(), id);
    uploadCloudPhoto(input, 700, 110000, m && m.photo, (s, ref) => { const p = findPerson(s, id); if (p) p.photo = ref; return !!p; });
}
function clearPersonPhoto(id) {
    const m = findPerson(getStore(), id);
    if (m) removeCloudPhoto(`Remove the photo of ${m.name}?`, m.photo, s => { const p = findPerson(s, id); if (p) p.photo = ''; });
}
function movePerson(id, step) {
    const store = getStore(), list = store.people || [], i = list.findIndex(p => p.id === id), j = i + step;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    saveStore(store); renderAdminCommittee();
}
function editPerson(id) {
    const m = findPerson(getStore(), id);
    if (m) beginEdit('adminPersonForm', { admPerName: m.name, admPerPost: m.post, admPerPhone: m.phone, admPerLevel: m.level }, id, m.name);
}
async function deletePerson(id) {
    const m = findPerson(getStore(), id);
    if (!m || !await adminAsk(`Remove ${m.name}?`, 'They disappear from the Committee page.', { yes: 'Remove' })) return;
    stopEditing('adminPersonForm', id);
    const store = getStore();
    store.people = (store.people || []).filter(p => p.id !== id);
    saveStore(store); renderAdminCommittee(); updateAdminCounters();
    if (await cloudPushNow()) cloudDropPhoto(m.photo);
    adminToast(m.name + ' removed');
}

document.getElementById('adminPersonForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const form = e.currentTarget, val = id => document.getElementById(id).value.trim();
    const store = getStore(), editId = form.dataset.editId;
    const fields = { name: val('admPerName'), post: val('admPerPost'), phone: val('admPerPhone'), level: val('admPerLevel') };
    store.people = store.people || [];
    if (editId) {
        const m = findPerson(store, editId);
        if (!m) { endEdit('adminPersonForm'); adminToast('This member was removed by someone else.', 'err'); return; }
        Object.assign(m, fields); saveStore(store); endEdit('adminPersonForm');
    } else {
        store.people.push(Object.assign({ id: 'm' + Date.now().toString(36), photo: '' }, fields));
        saveStore(store); form.reset();
    }
    renderAdminCommittee(); updateAdminCounters();
    adminToast(editId ? 'Member updated' : fields.name + ' added');
});

/* ---------- Payment contact and WhatsApp groups ---------- */
/* The scanners and group links also go into the Google Forms: a script in the owner's Google account
   (Apps Script, extras_) reads them from here every 5 minutes. Keep the names qr…, pay… and wa… in step with it. */
const PAY_SIDES = [['Intra', 'Intra', 'VCET departments'], ['Inter', 'Inter', 'Other colleges, and the shared HYROX form'], ['Faculty', 'Faculty', 'Faculty forms']];
function setScanner(k, input) { uploadCloudPhoto(input, 1000, 200000, getStore().site['qr' + k], (s, ref) => { s.site['qr' + k] = ref; return true; }); }
function clearScanner(k) { removeCloudPhoto('Remove this payment scanner?', getStore().site['qr' + k], s => { s.site['qr' + k] = ''; }); }

function renderAdminLinks() {
    const scan = document.getElementById('adminScanners'), pay = document.getElementById('adminPayContact'), wa = document.getElementById('adminWaLinks');
    if (!scan || !pay || !wa) return;
    const typing = document.activeElement;
    if (typing && typing.tagName === 'INPUT' && typing.type !== 'file' && typing.closest('#adminTab-links')) return;
    const store = getStore(), site = store.site;
    const box = (key, label, hint) => `<div class="field"><label for="${key}">${label}</label>
        <input id="${key}" class="input" maxlength="60" value="${escapeHtml(site[key] || '')}" placeholder="${hint}" onchange="setSiteText('${key}', this)" onkeydown="if(event.key==='Enter')this.blur()"></div>`;
    scan.innerHTML = `<h4><i data-lucide="qr-code"></i>Payment scanners</h4>
        <p class="muted" style="margin:0 0 14px">Shown inside the Google Forms, not on the website. A new scanner reaches every form in about 5 minutes. Until then the forms say “Coming soon”.</p>
        <div class="scan-grid">${PAY_SIDES.map(([k, name, note]) => { const qr = site['qr' + k]; return `<div>
            <b>${name}</b><span class="muted">${note}</span>
            <div class="photo-box">${qr ? photoTag(qr, name + ' payment scanner') : '<span>No scanner yet</span>'}</div>
            <div class="btn-row">${uploadBtn(qr ? 'Change' : 'Upload', `setScanner('${k}', this)`)}${qr ? `<button class="btn btn-ghost btn-sm" onclick="clearScanner('${k}')"><i data-lucide="trash-2"></i>Remove</button>` : ''}</div>
            ${box('pay' + k, 'UPI ID (optional)', 'name@bank')}
        </div>`; }).join('')}</div>`;
    pay.innerHTML = `<h4><i data-lucide="phone"></i>Contact for payment issues</h4>
        <p class="muted" style="margin:0 0 14px">Shown on the Intra and Inter pages and in the forms. It saves by itself. Empty the name to hide the card.</p>
        <div class="pay-fields">${box('payName', 'Name', 'Full name')}${box('payRole', 'Post', 'Treasurer')}${box('payPhone', 'Phone', '+91 00000 00000')}</div>`;
    const row = (label, sub, value, call, aria) => `<div class="row link-row"><div class="main"><div style="min-width:0"><b>${escapeHtml(label)}</b><span>${sub}</span></div></div>
        <input class="input" type="url" value="${escapeHtml(value || '')}" placeholder="https://chat.whatsapp.com/" aria-label="WhatsApp link: ${escapeHtml(aria || label)}" onchange="${call}" onkeydown="if(event.key==='Enter')this.blur()"></div>`;
    const st = v => v ? 'On the website' : 'No link yet';
    const sports = (mode, k) => (store.tournaments || []).filter(t => sportOpenFor(t, mode))
        .map(t => row(t.sport, t['wa' + k] ? 'On the website' : 'Shows “Link soon”', t['wa' + k], `setSportWa('${t.id}', 'wa${k}', this)`, `${t.sport}, ${mode}`)).join('');
    wa.innerHTML = `<h4><i data-lucide="message-circle"></i>WhatsApp groups</h4>
        <p class="muted" style="margin:0 0 14px">Paste a link and it saves by itself. It shows on the website at once and in that sport’s form in about 5 minutes. Empty a box to remove it.</p>
        <p class="list-title">Intra: one group for each sport</p>
        <div class="rows tall" id="waIntraRows">${sports('intra', 'Intra')}</div>
        <p class="list-title" style="margin-top:22px">Inter: one group for each sport</p>
        <div class="rows tall" id="waInterRows">${sports('inter', 'Inter')}</div>
        <p class="list-title" style="margin-top:22px">Main groups</p>
        <div class="rows tall" id="waMainRows">
            ${row('Community', 'Used in the footer and contact section', site.waCommunity, "setWaLink('waCommunity', this)")}
            ${row('All VCET squads (optional)', st(site.waIntra), site.waIntra, "setWaLink('waIntra', this)")}
            ${row('All visiting squads (optional)', st(site.waInter), site.waInter, "setWaLink('waInter', this)")}
            ${row('Faculty group', st(site.waFaculty), site.waFaculty, "setWaLink('waFaculty', this)")}
        </div>`;
    fillPhotos(scan);
    refreshIcons();
}

function setSiteText(key, input) {
    let v = input.value.trim();
    if (key === 'payPhone' && v) {
        const d = v.replace(/\D/g, '').replace(/^(0|91)(?=\d{10}$)/, '');
        if (d.length !== 10) { adminToast('Type a 10-digit phone number', 'err'); return; }
        v = input.value = `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
    }
    const store = getStore(); store.site[key] = v; saveStore(store); renderSiteLinks(); adminToast('Saved');
}
function waLinkOk(input) {
    const v = input.value.trim();
    if (!v || /^https:\/\/(chat\.whatsapp\.com|(www\.)?whatsapp\.com|wa\.me)\/[^\s"'<>]+$/i.test(v)) return true;
    adminToast('That is not a WhatsApp link. It should start with https://chat.whatsapp.com/', 'err');
    return false;
}
function afterLink(store, input) {
    saveStore(store); input.blur(); renderAdminLinks(); renderSiteLinks();
    adminToast(input.value.trim() ? 'Link saved. It is live now.' : 'Link removed');
}
function setWaLink(key, input) {
    if (!waLinkOk(input)) return;
    const store = getStore(); store.site[key] = input.value.trim(); afterLink(store, input);
}
function setSportWa(id, key, input) {
    if (!waLinkOk(input)) return;
    const store = getStore(), t = (store.tournaments || []).find(x => x.id === id);
    if (!t) return;
    t[key] = input.value.trim(); afterLink(store, input);
}
