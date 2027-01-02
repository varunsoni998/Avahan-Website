/**
 * AVAHAN · live data through Firebase
 * -----------------------------------
 * Everything the committee changes in the admin area (standings, bulletins,
 * winners, sport forms, media, trivia) is saved to Firebase and shows up
 * on every open copy of the website within a second or two.
 *
 * Firebase project: avahan-vcet (console.firebase.google.com)
 * These keys are meant to be public. Access is controlled by the
 * Firestore security rules, which only let committee Google accounts write.
 */
const FIREBASE_CONFIG = {
    apiKey: "AIzaSyCQbKKkIvXPXEd4ECFoqcmPRMCvKJDW0wA",
    // On the live site, sign-in runs through the site's own address (see vercel.json),
    // so it also works in browsers that block pop-ups or third-party cookies.
    authDomain: (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === 'file:') ? "avahan-vcet.firebaseapp.com" : location.host,
    projectId: "avahan-vcet",
    storageBucket: "avahan-vcet.firebasestorage.app",
    messagingSenderId: "602528987119",
    appId: "1:602528987119:web:5b048f706055820239a81a"
};

/* The account that set the site up. It can always get in, and can add other committee members. */
const OWNER_EMAIL = "vcet.sports@vcet.edu.in";

const FIREBASE_SDK = "https://www.gstatic.com/firebasejs/10.12.2/";

const Cloud = {
    loaded: false,        // true once the page has something newer than its built-in copy
    synced: false,        // true once the first copy of the live data has arrived
    exists: false,        // true when the live data document exists
    user: null,
    isAdmin: false,
    admins: [],
    _fs: null, _db: null, _app: null, _authMod: null, _auth: null,
    _waiters: [],
    _lastJson: null,
    _pushTimer: null,
    _pushing: false
};

function cloudLoadCore() {
    if (Cloud._coreLoading) return Cloud._coreLoading;
    Cloud._coreLoading = Promise.all([
        import(FIREBASE_SDK + 'firebase-app.js'),
        import(FIREBASE_SDK + 'firebase-firestore.js')
    ]).then(([appMod, fs]) => {
        Cloud._app = appMod.initializeApp(FIREBASE_CONFIG);
        Cloud._fs = fs;
        Cloud._db = fs.getFirestore(Cloud._app);
    });
    return Cloud._coreLoading;
}

function cloudWhenSynced() {
    if (Cloud.synced) return Promise.resolve();
    return new Promise(res => Cloud._waiters.push(res));
}

/* Keep only what the public site needs; drawn court art is rebuilt in the browser. */
function cloudPublicCopy(store) {
    const copy = JSON.parse(JSON.stringify(store));
    delete copy.registrations;
    const strip = (o) => {
        if (Array.isArray(o)) { o.forEach(strip); return; }
        if (o && typeof o === 'object') {
            Object.keys(o).forEach(k => {
                const v = o[k];
                if (typeof v === 'string' && v.startsWith('data:image/svg+xml')) o[k] = '';
                else strip(v);
            });
        }
    };
    strip(copy);
    return copy;
}

/* Two committee members can edit at the same time. Only what changed here (compared with the
   live copy the edits started from) is applied on top of the newest live copy. */
function cloudMerge(base, mine, live) {
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (same(mine, base) || same(mine, live)) return live;
    if (same(live, base)) return mine;
    const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
    const isList = v => Array.isArray(v) && v.length > 0 && v.every(x => isObj(x) && x.id !== undefined);
    if (isObj(mine) && isObj(live)) {
        const b = isObj(base) ? base : {}, out = {};
        new Set([...Object.keys(live), ...Object.keys(mine)]).forEach(k => {
            const v = cloudMerge(b[k], mine[k], live[k]);
            if (v !== undefined) out[k] = v;
        });
        return out;
    }
    if (isList(mine) && isList(live)) {
        const by = list => new Map((Array.isArray(list) ? list : []).map(x => [String(x.id), x]));
        const b = by(base), m = by(mine), l = by(live), out = [];
        live.forEach(x => {
            const id = String(x.id);
            if (!m.has(id) && b.has(id)) return;                      // deleted here
            out.push(m.has(id) ? cloudMerge(b.get(id), m.get(id), x) : x);
        });
        const added = mine.filter(x => !l.has(String(x.id)) && !b.has(String(x.id)));
        const atTop = added.length && mine[0] === added[0];
        return atTop ? added.concat(out) : out.concat(added);
    }
    return mine;
}

/* The live copy that the data in this browser came from, or null when that is not known */
function cloudBase() {
    try { return JSON.parse(localStorage.getItem('avahan_base_2027')); } catch (e) { return null; }
}

function cloudApplyRemote(remote) {
    const first = !Cloud.loaded; Cloud.loaded = true;
    const local = getStore();
    const live = remote;
    // Something typed here is still waiting to be saved: keep it on top of the new live copy.
    // Never on the first load: what this browser kept from an earlier visit may be old.
    const base = cloudBase();
    if (Cloud.synced && base && Cloud.isAdmin && (Cloud._pushTimer || Cloud._pushing)) remote = cloudMerge(base, cloudPublicCopy(local), remote);
    const merged = Object.assign({}, AVAHAN_DEFAULT_DATA, remote, { registrations: [] });
    const json = JSON.stringify(merged);
    const shown = json === Cloud._lastJson && json === localStorage.getItem('avahan_data_2027');
    // The data and the live copy it came from are kept side by side, so a second open tab can never mix them up
    localStorage.removeItem('avahan_base_2027');
    localStorage.setItem('avahan_data_2027', json);
    localStorage.setItem('avahan_base_2027', JSON.stringify(live));
    if (shown && !first) return;
    Cloud._lastJson = json;
    window.dispatchEvent(new CustomEvent('avahan:data'));
}

/* A first copy from the site's own address (api/site.js). It arrives long before the live connection, and when that
   connection does not work on someone's network it is asked for again every minute. */
function cloudEarly() {
    if (!/^http/.test(location.protocol)) return;
    fetch('/api/site').then(r => r.ok ? r.json() : Promise.reject(new Error(r.status))).then(d => {
        if (Cloud.synced && !Cloud.failed) return;          // the live connection was faster
        if (Cloud.isAdmin) return;                            // never under someone who is editing
        cloudApplyRemote(d);
    }).catch(() => { if (Cloud.failed && !Cloud.loaded) { Cloud.loaded = true; window.dispatchEvent(new CustomEvent('avahan:data')); } });
}
cloudEarly();
setInterval(() => { if (!document.hidden && (Cloud.failed || !Cloud.synced)) cloudEarly(); }, 60000);

/* Listen for changes. Called once on every page. */
function cloudStartLive() {
    cloudLoadCore().then(() => {
        const { onSnapshot, doc } = Cloud._fs;
        onSnapshot(doc(Cloud._db, 'site', 'main'), snap => {
            Cloud.exists = snap.exists();
            Cloud.failed = false;
            if (snap.exists()) {
                try { cloudApplyRemote(JSON.parse(snap.data().json || '{}')); } catch (e) { console.warn('Live data could not be read', e); Cloud.failed = true; }   // nothing may be saved on top of it
            }
            if (!Cloud.synced) {
                Cloud.synced = true;
                Cloud._waiters.splice(0).forEach(fn => fn());
            }
        }, err => {
            console.warn('Live data unavailable', err);
            Cloud.failed = true;
            Cloud.synced = true;
            cloudEarly();
            Cloud._waiters.splice(0).forEach(fn => fn());
        });
    }).catch(err => {
        console.warn('Firebase did not load', err);
        Cloud.failed = true; Cloud._coreLoading = null;
        Cloud.synced = true;
        cloudEarly();
        Cloud._waiters.splice(0).forEach(fn => fn());
    });
}

/* ---------- Committee sign-in ---------- */
function cloudLoadAuth() {
    if (Cloud._authLoading) return Cloud._authLoading;
    Cloud._authLoading = cloudLoadCore()
        .then(() => import(FIREBASE_SDK + 'firebase-auth.js'))
        .then(authMod => {
            Cloud._authMod = authMod;
            Cloud._auth = authMod.getAuth(Cloud._app);
            // Coming back from a Google sign-in page (used when pop-ups are blocked)
            authMod.getRedirectResult(Cloud._auth).then(res => {
                try { sessionStorage.removeItem('avahan_auth_pending'); } catch (x) {}
                if (!res) return;
                let want = false;
                try { want = sessionStorage.getItem('avahan_want_gtok') === '1'; sessionStorage.removeItem('avahan_want_gtok'); } catch (x) {}
                const cred = authMod.GoogleAuthProvider.credentialFromResult(res);
                if (want && cred && cred.accessToken) {
                    Cloud._gtok = { token: cred.accessToken, exp: Date.now() + 50 * 60 * 1000, uid: res.user.uid };
                    try { sessionStorage.setItem('avahan_gtok', JSON.stringify(Cloud._gtok)); } catch (x) {}
                }
                // Reopen the committee area where the person left it
                if (typeof openAdminModal === 'function') setTimeout(openAdminModal, 300);
            }).catch(err => console.warn('Sign-in did not finish', err));
            return new Promise(res => {
                let first = true;
                authMod.onAuthStateChanged(Cloud._auth, async user => {
                    // Work out access first, then publish both together (avoids a brief "not allowed")
                    const ok = user ? await cloudCheckAdmin(user) : false;
                    Cloud.user = user;
                    Cloud.isAdmin = ok;
                    if (first) { first = false; res(); }
                    window.dispatchEvent(new CustomEvent('avahan:auth'));
                });
            });
        });
    return Cloud._authLoading;
}

async function cloudReadAdmins() {
    const { getDoc, doc } = Cloud._fs;
    try {
        const snap = await getDoc(doc(Cloud._db, 'config', 'admins'));
        Cloud.admins = snap.exists() ? (snap.data().emails || []) : [];
        Cloud._adminsRead = true;
    } catch (e) { Cloud._adminsRead = false; }   // keep the list we already have
    return Cloud.admins;
}

async function cloudCheckAdmin(user) {
    const email = String(user.email || '').toLowerCase();
    if (!user.emailVerified) return false;
    if (email === OWNER_EMAIL) { await cloudReadAdmins(); return true; }
    const list = await cloudReadAdmins();
    return list.map(e => String(e).toLowerCase()).includes(email);
}

async function cloudSignIn() {
    await cloudLoadAuth();
    const { GoogleAuthProvider, signInWithPopup, signInWithRedirect } = Cloud._authMod;
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
        const result = await signInWithPopup(Cloud._auth, provider);
        // Don't wait for the background listener: check access right here
        const ok = await cloudCheckAdmin(result.user);
        Cloud.user = result.user;
        Cloud.isAdmin = ok;
    } catch (e) {
        if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) {
            try { sessionStorage.setItem('avahan_auth_pending', '1'); } catch (x) {}
            await signInWithRedirect(Cloud._auth, provider);
            return;
        }
        if (e && e.code === 'auth/popup-closed-by-user') return;
        throw e;
    }
}

/* A short-lived Google key that lets the admin area read and edit the registration Google Form.
   Asked for only when a committee member uses a Google Form button. */
const GFORM_SCOPES = [
    'https://www.googleapis.com/auth/forms.body',
    'https://www.googleapis.com/auth/forms.responses.readonly'
];

async function cloudGoogleToken(interactive) {
    const valid = t => t && t.exp > Date.now() && Cloud.user && t.uid === Cloud.user.uid;
    if (valid(Cloud._gtok)) return Cloud._gtok.token;
    try {
        const saved = JSON.parse(sessionStorage.getItem('avahan_gtok') || 'null');
        if (valid(saved)) { Cloud._gtok = saved; return saved.token; }
    } catch (e) {}
    if (!interactive) return null;
    await cloudLoadAuth();
    const { GoogleAuthProvider, reauthenticateWithPopup } = Cloud._authMod;
    const provider = new GoogleAuthProvider();
    GFORM_SCOPES.forEach(sc => provider.addScope(sc));
    provider.setCustomParameters({ login_hint: Cloud.user.email });
    let res;
    try {
        // If the Google window is closed or hidden, don't wait forever
        res = await Promise.race([
            reauthenticateWithPopup(Cloud._auth.currentUser, provider),
            new Promise((_, no) => setTimeout(() => no(Object.assign(new Error('The Google window was closed or took too long. Press the button again and choose your account.'), { code: 'avahan/popup-timeout' })), 90000))
        ]);
    } catch (e) {
        if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) {
            // No pop-ups here: go to Google and come back; the key is picked up on return
            try { sessionStorage.setItem('avahan_want_gtok', '1'); sessionStorage.setItem('avahan_auth_pending', '1'); } catch (x) {}
            await Cloud._authMod.reauthenticateWithRedirect(Cloud._auth.currentUser, provider);
            return null;
        }
        throw e;
    }
    const cred = GoogleAuthProvider.credentialFromResult(res);
    Cloud._gtok = { token: cred.accessToken, exp: Date.now() + 50 * 60 * 1000, uid: Cloud.user.uid };
    try { sessionStorage.setItem('avahan_gtok', JSON.stringify(Cloud._gtok)); } catch (e) {}
    return Cloud._gtok.token;
}

function cloudForgetGoogleToken() {
    Cloud._gtok = null;
    try { sessionStorage.removeItem('avahan_gtok'); } catch (e) {}
}

async function cloudSignOut() {
    cloudForgetGoogleToken();
    await cloudLoadAuth();
    await Cloud._authMod.signOut(Cloud._auth);
}

/* change: a function that gets the current list and returns the new one.
   The list is read again first, so nobody already on it can be lost by accident. */
async function cloudSaveAdmins(change) {
    const { setDoc, doc } = Cloud._fs;
    const now = await cloudReadAdmins();
    if (!Cloud._adminsRead) throw new Error('The committee list could not be loaded.');
    const emails = change(now.slice());
    const clean = [...new Set(emails.map(e => String(e).trim().toLowerCase()).filter(e => /.+@.+\..+/.test(e)))];
    await setDoc(doc(Cloud._db, 'config', 'admins'), { emails: clean });
    Cloud.admins = clean;
    cloudShareEntries();
    return clean;
}

/* Everyone on the Committee access list can also open the registration forms, the entries and the payment screenshots.
   This tells the script in the VCET Google account that the list may have changed. It reads the list itself and shares
   (or stops sharing) the two Drive folders within a minute or so. */
const ACCESS_SYNC = { url: 'https://docs.google.com/forms/d/e/1FAIpQLSeLYoSXsqQ9Cqqcp0H3yVlEKkKOJtaJBNHQNQRO4dZ-egxoew/formResponse', field: 'entry.2124408065' };
async function cloudShareEntries() {
    try {
        const pass = await Cloud._auth.currentUser.getIdToken();
        await fetch(ACCESS_SYNC.url, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ [ACCESS_SYNC.field]: pass }) });
        return true;
    } catch (e) { return false; }
}

/* ---------- Photos ----------
   Committee photos, the group photo and the payment scanners each get a small record of their own
   ("cloud:p-…"), so there is room for everyone and the pages stay quick. */
const CLOUD_PHOTO_URL = id => `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents/site/${encodeURIComponent(id)}`;
const cloudPhotos = {};

function cloudPhoto(ref) {
    ref = String(ref || '');
    if (!ref.startsWith('cloud:')) return Promise.resolve(ref);
    const id = ref.slice(6);
    if (!cloudPhotos[id]) cloudPhotos[id] = (async () => {
        const url = CLOUD_PHOTO_URL(id);
        let box = null, res = null;
        try { box = await caches.open('avahan-photos'); res = await box.match(url); } catch (e) {}   // a photo never changes, so it is only fetched once
        if (!res) {
            res = await fetch(url);
            if (!res.ok) throw new Error('photo ' + res.status);
            try { if (box) await box.put(url, res.clone()); } catch (e) {}
        }
        const img = (await res.json()).fields.img.stringValue;
        return /^data:image\//.test(img) ? img : '';
    })().catch(() => { delete cloudPhotos[id]; return ''; });
    return cloudPhotos[id];
}

async function cloudSavePhoto(dataUrl) {
    if (!Cloud.isAdmin || !Cloud._fs) throw new Error('not signed in');
    const { setDoc, doc, serverTimestamp } = Cloud._fs;
    const id = 'p-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await setDoc(doc(Cloud._db, 'site', id), { img: dataUrl, addedAt: serverTimestamp(), addedBy: (Cloud.user && Cloud.user.email) || '' });
    cloudPhotos[id] = Promise.resolve(dataUrl);
    return 'cloud:' + id;
}

function cloudDropPhoto(ref) {
    if (!String(ref || '').startsWith('cloud:') || !Cloud._fs) return;
    const { deleteDoc, doc } = Cloud._fs;
    deleteDoc(doc(Cloud._db, 'site', ref.slice(6))).catch(e => console.warn(e));
}

/* ---------- Saving ---------- */
function cloudQueuePush() {
    if (!Cloud.isAdmin || !Cloud._fs) return;
    clearTimeout(Cloud._pushTimer);
    if (Cloud.failed || !Cloud.synced) { Cloud._pushTimer = null; cloudStatus('error', 'Not saved. The live data has not loaded yet, please reload the page.'); return; }
    cloudStatus('saving');
    Cloud._pushTimer = setTimeout(cloudPushNow, 400);
}

/* Returns true when the change is live. replaceAll is used when a backup is restored. */
async function cloudPushNow(replaceAll) {
    clearTimeout(Cloud._pushTimer);
    Cloud._pushTimer = null;
    if (!Cloud.isAdmin || !Cloud._fs) return false;
    if (Cloud.failed || !Cloud.synced) {   // never save on top of live data we have not seen
        cloudStatus('error', 'Not saved. The live data did not load, please reload the page.');
        return false;
    }
    if (Cloud._pushing) { Cloud._pushAgain = true; return Cloud._pushing; }
    const run = async () => {
        const { runTransaction, doc, serverTimestamp } = Cloud._fs;
        const ref = doc(Cloud._db, 'site', 'main');
        const mine = cloudPublicCopy(getStore()), base = cloudBase();
        if (!base && Cloud.exists && replaceAll !== true) {
            cloudStatus('error', 'Not saved. Please reload the page and try again.');
            return false;
        }
        let sent = null;
        try {
            await runTransaction(Cloud._db, async tx => {
                const snap = await tx.get(ref);
                let live = {};
                try { live = snap.exists() ? JSON.parse(snap.data().json || '{}') : {}; } catch (e) { live = {}; }
                sent = (replaceAll === true || !snap.exists()) ? mine : cloudMerge(base, mine, live);
                const json = JSON.stringify(sent);
                if (new Blob([json]).size > 950000) throw Object.assign(new Error('too big'), { code: 'avahan/too-big' });
                tx.set(ref, { json, updatedAt: serverTimestamp(), updatedBy: (Cloud.user && Cloud.user.email) || '' });
            });
            Cloud.exists = true;
            cloudStatus('saved');
            const t = document.getElementById('adminToast');
            if (t && t.classList.contains('err')) t.classList.remove('show');
            return true;
        } catch (e) {
            console.warn(e);
            cloudStatus('error', e && e.code === 'avahan/too-big' ? 'Not saved: too many photos. Remove a few and try again.'
                : e && e.code === 'permission-denied' ? 'Not saved: this account is not allowed to make changes.'
                : 'Not saved. Check the internet connection.');
            if (typeof adminToast === 'function') adminToast(e && e.code === 'avahan/too-big'
                ? 'There are too many photos on the site. Delete a few old ones, then save again.'
                : 'That change is not live yet. Check the internet connection and save again.', 'err');
            return false;
        }
    };
    Cloud._pushing = run();
    const ok = await Cloud._pushing;
    Cloud._pushing = false;
    if (Cloud._pushAgain) { Cloud._pushAgain = false; return cloudPushNow(); }
    return ok;
}

/* Closing the page while a change is still being sent */
window.addEventListener('beforeunload', e => {
    if (Cloud.isAdmin && (Cloud._pushTimer || Cloud._pushing)) { cloudPushNow(); e.preventDefault(); e.returnValue = ''; }
});

/* Small status pill in the admin header: Saving… / Live for everyone / error */
function cloudStatus(state, msg) {
    const el = document.getElementById('cloudStatus');
    if (!el) return;
    el.className = 'cloud-status ' + state;
    el.textContent = state === 'saving' ? 'Saving…'
        : state === 'saved' ? 'Saved · live for everyone'
        : (msg || 'Not saved');
}

/* Start listening as soon as the browser is free, so the page itself loads first */
(function () {
    const start = () => {
        cloudStartLive();
        // Finish a Google sign-in that went to Google's page and came back
        let pending = false;
        try { pending = sessionStorage.getItem('avahan_auth_pending') === '1'; } catch (x) {}
        if (pending) cloudLoadAuth();
    };
    if (document.readyState === 'complete') setTimeout(start, 50);
    else window.addEventListener('load', () => ('requestIdleCallback' in window) ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 300));
})();
