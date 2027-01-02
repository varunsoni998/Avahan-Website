/**
 * AVAHAN Admin, the phone app
 * ---------------------------
 * /admin-app/ shows only the committee area. The area itself is taken from index.html, so the
 * website and the app can never differ. The phone is offered the app (manifest and icon) only
 * after a committee member has signed in.
 */
(function () {
    const html = document.documentElement;
    const $ = id => document.getElementById(id);
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isPhone = isIOS || /Android/i.test(navigator.userAgent);
    const SCRIPTS = ['data', 'committee', 'sport-art', 'cloud', 'forms', 'rules', 'winners', 'app', 'rulebooks', 'admin', 'admin-winners', 'admin-forms', 'admin-site', 'admin-rulebooks', 'schedule', 'admin-schedule'];
    if (standalone) html.classList.add('standalone');
    if (location.pathname === '/admin-app') history.replaceState(null, '', '/admin-app/' + location.search);   // the installed app lives at this address

    /* ---------- Start ---------- */
    const load = name => new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = `js/${name}.js`; s.async = false; s.onload = ok; s.onerror = () => no(new Error(name));
        document.body.appendChild(s);
    });
    async function start() {
        const res = await fetch('index.html', { cache: 'no-cache' });
        if (!res.ok) throw new Error('page ' + res.status);
        const area = new DOMParser().parseFromString(await res.text(), 'text/html').getElementById('adminModal');
        area.className = '';   // here it is the page itself, not a pop-up over the website
        document.body.appendChild(document.importNode(area, true));
        if (!window.lucide) window.lucide = { createIcons() {} };
        await Promise.all(SCRIPTS.map(load));
        document.dispatchEvent(new Event('DOMContentLoaded'));   // the scripts arrived after the real one
        build();
        $('appStart').remove();
        openAdminModal();
    }
    start().catch(err => {
        console.warn(err);
        const box = $('appStart');
        if (box) box.innerHTML = '<p role="status">The app could not open. Check the internet connection.</p><button class="btn btn-primary" onclick="location.reload()">Try again</button>';
    });

    /* ---------- Home screen and sections ---------- */
    function build() {
        const panel = $('adminDashboardPanel'), nav = $('adminTabsNav');
        const bar = document.createElement('div');
        bar.className = 'app-bar';
        bar.innerHTML = '<button type="button" class="icon-btn" aria-label="Back to all sections"><i data-lucide="arrow-left"></i></button><b></b>';
        bar.querySelector('button').onclick = () => typeof Sched !== 'undefined' && Sched.sport && document.querySelector('.admin-tab.active[data-tab=schedule]') ? schedAll() : history.state && history.state.section ? history.back() : goHome();
        panel.prepend(bar);
        bar.append($('cloudStatus'));
        // The top of the home screen: the crest, and what is going on in the fest right now
        const head = panel.querySelector('.admin-head');
        head.insertAdjacentHTML('afterbegin', '<img src="assets/vcet_logo_white.png" alt="" width="52" height="52">');
        nav.querySelector('[data-tab="schedule"]').insertAdjacentHTML('beforeend', '<em id="appNow"></em>');
        const now = () => {
            const el = $('appNow');
            if (!el || typeof Sched === 'undefined' || !Sched.ready) return;
            const rows = timeline(Sched.draws, Date.now()), live = rows.filter(x => x.m.s === 'live'), next = rows.find(x => !x.m.s && (x.d.solo || (x.m.a && x.m.b)));
            const say = x => x.d.solo ? drawName(x.d) : `${x.m.a} v ${x.m.b}`;
            el.className = live.length ? 'live' : '';
            el.textContent = live.length > 1 ? `${live.length} matches on now` : live.length ? `On now: ${say(live[0])}` : next ? `Next: ${say(next)}, ${sayDay(next.w.day)}` : rows.length ? 'Every match is played' : 'Make the first draw';
        };
        window.addEventListener('avahan:schedule', now);

        const pill = cloudStatus;   // there is little room beside the title
        window.cloudStatus = (state, msg) => { pill(state, msg); if (state === 'saved') $('cloudStatus').textContent = 'Saved'; };
        $('cloudStatus').textContent = 'Saved';
        const openSection = switchAdminTab;
        window.switchAdminTab = name => {
            openSection(name);
            const tab = document.querySelector(`.admin-tab[data-tab="${name}"] span`);
            bar.querySelector('b').textContent = tab ? tab.textContent : 'Admin';
            const already = html.classList.contains('in-section');
            html.classList.add('in-section');
            history[already ? 'replaceState' : 'pushState']({ section: name }, '', location.href);
            scrollTo(0, 0);
        };
        // A quick brick wall passes by when a section opens. Nothing moves while scores are being typed
        let pass = false;
        nav.addEventListener('click', e => {
            const tab = e.target.closest('.admin-tab');
            if (!tab || pass || !window.BrickFX || BrickFX.off || html.classList.contains('in-section')) return;
            e.preventDefault(); e.stopPropagation();
            BrickFX.change(() => { pass = true; try { tab.click(); } finally { pass = false; } }, tab.dataset.tab === 'schedule' ? 'blue' : 'red', null, 210);
        }, true);
        if (history.state) history.replaceState(null, '', location.href);

        window.addEventListener('popstate', () => {
            const ask = document.querySelector('.admin-ask [data-no]');
            if (ask) { ask.click(); history.pushState({ section: 'open' }, '', location.href); return; }   // back closes a question first
            if (html.classList.contains('in-section') && typeof schedBack === 'function' && document.querySelector('.admin-tab.active[data-tab=schedule]') && schedBack()) return;   // from one sport to the list of sports
            goHome();
        });

        // Sign-in screen: a retry button, and a second way in for phones where the Google window does not open
        const form = document.querySelector('#adminAuthScreen .form');
        form.insertAdjacentHTML('beforeend', '<button type="button" id="appRetry" class="btn btn-primary btn-block hidden">Try again</button><button type="button" id="appOtherWay" class="app-other hidden">Google window not opening? Sign in another way</button>');
        $('appRetry').onclick = () => location.reload();
        $('appOtherWay').onclick = async () => {
            try {
                await cloudLoadAuth();
                const g = new Cloud._authMod.GoogleAuthProvider();
                g.setCustomParameters({ prompt: 'select_account' });
                sessionStorage.setItem('avahan_auth_pending', '1');
                await Cloud._authMod.signInWithRedirect(Cloud._auth, g);
            } catch (e) { console.warn(e); adminToast('Sign-in did not open. Please try again.', 'err'); }
        };
        const auth = showAuthScreen;
        window.showAuthScreen = state => {
            auth(state);
            goHome();
            $('appRetry').classList.toggle('hidden', state !== 'offline');
            $('appOtherWay').classList.toggle('hidden', state !== 'signin');
            if (state === 'offline') { $('adminGoogleBtn').classList.add('hidden'); $('adminAuthMsg').textContent = 'The admin area could not load. Check the internet connection and try again.'; }
            if (state === 'signin' || state === 'denied') withdrawApp();
        };
        const show = showAdminPanel;
        window.showAdminPanel = () => { show(); offerApp(); };

        // A phone can close an app at any moment, so save straight away when it goes to the background
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && Cloud.isAdmin && Cloud._pushTimer) cloudPushNow();
        });
        nav.insertAdjacentHTML('beforebegin', '<div id="appInstall" class="app-install hidden"></div>');
        refreshIcons();
    }
    function goHome() {
        html.classList.remove('in-section');
        if (history.state) history.replaceState(null, '', location.href);
        scrollTo(0, 0);
    }

    /* ---------- Putting the app on the phone: committee members only ---------- */
    let prompt = null;
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; drawInstall(); });
    window.addEventListener('appinstalled', () => { prompt = null; const b = $('appInstall'); if (b) { b.innerHTML = '<b>The app is on your phone</b><p>Open it from the AVAHAN Admin icon.</p>'; } });
    const HEAD = [['link', { rel: 'manifest', href: '/admin-app/manifest.webmanifest' }], ['link', { rel: 'apple-touch-icon', href: '/admin-app/icon-180.png' }],
        ['meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }], ['meta', { name: 'apple-mobile-web-app-title', content: 'AVAHAN Admin' }]];
    function offerApp() {
        if (!Cloud.isAdmin || standalone || !isPhone) return;
        if (!document.querySelector('link[rel=manifest]')) HEAD.forEach(([tag, attrs]) => {
            const el = document.createElement(tag);
            Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
            el.dataset.app = ''; document.head.appendChild(el);
        });
        drawInstall();
    }
    function withdrawApp() {
        document.querySelectorAll('head [data-app]').forEach(el => el.remove());
        prompt = null;
        const b = $('appInstall'); if (b) b.classList.add('hidden');
    }
    function drawInstall() {
        const b = $('appInstall');
        if (!b || standalone || !isPhone || typeof Cloud === 'undefined' || !Cloud.isAdmin) return;
        b.classList.remove('hidden');
        b.innerHTML = '<b>Put AVAHAN Admin on your phone</b>' + (typeof IN_OTHER_APP !== 'undefined' && IN_OTHER_APP && !prompt ? `<p>You are inside another app. Open www.avahan.site/admin-app/ in ${isIOS ? 'Safari' : 'Chrome'} to install it.</p>` : isIOS
            ? '<ol><li>Tap the <strong>Share</strong> button <i data-lucide="share"></i>. If you do not see it, tap the three dots first</li><li>Choose <strong>Add to Home Screen</strong></li><li>Tap <strong>Add</strong>, then open the new icon and sign in once</li></ol>'
            : prompt ? '<p>It gets its own icon and opens straight here.</p><button type="button" class="btn btn-primary btn-block"><i data-lucide="smartphone"></i>Install the app</button>'
            : '<ol><li>Open this page in <strong>Chrome</strong></li><li>Tap the <strong>three dots</strong> at the top right</li><li>Choose <strong>Add to Home screen</strong>, then <strong>Install</strong></li></ol>');
        const go = b.querySelector('button');
        if (go) go.onclick = async () => { const p = prompt; prompt = null; p.prompt(); await p.userChoice; drawInstall(); };
        refreshIcons();
    }
})();
