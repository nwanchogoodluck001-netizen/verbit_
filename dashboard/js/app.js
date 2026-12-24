
    (function () {
        const RATE = typeof USD_TO_NGN_RATE === 'number' ? USD_TO_NGN_RATE : 1000;
    const INTERVAL_MS = 3200;
    const FIRE_TOAST_TOO = false; // set true to also pop the corner toast

    const NAMES = [
    'Chemeri', 'Smart', 'Chidera', 'Ema', 'Goodluck', 'Adaeze', 'Tobi', 'Zainab',
    'Kelechi', 'Favour', 'Daniel', 'Amaka', 'Ifeanyi', 'Peace', 'Andrew', 'Ngozi',
    'Samuel', 'Blessing', 'Victor', 'Precious', 'David', 'Chioma', 'Emmanuel', 'Halima',
    'Obinna', 'Ruth', 'Kingsley', 'Joy', 'Somto', 'Miriam', 'Uche', 'Esther',
    'Chinedu', 'Faith', 'Ebuka', 'Deborah', 'Jude', 'mary', 'Samson', 'Oluchi',
    'Henry', 'Grace', 'Lotanna', 'Hanna', 'Collins', 'Victoria', 'Bright', 'Naomi',
    'Ebenezer', 'Chinonso'
        ].map((n) => n[0].toUpperCase() + n.slice(1));

    const AMOUNTS_USD = [10, 15, 20, 25, 30, 40, 50, 75, 100, 150];
    const WALLETS = ['Snap wallet', 'Remote wallet', 'Reply Partner'];
    const TIME_LABELS = ['Just now', '1m ago', '2m ago', '4m ago', '6m ago', '9m ago'];

        // Build 50 varied activity items deterministically
        const FEED_50 = NAMES.map((user, i) => {
            const mod = i % 5;
    const time = TIME_LABELS[i % TIME_LABELS.length];
    if (mod === 3) {
                return {type: 'activation', user, time };
            }
    if (mod === 4) {
                const amountUsd = AMOUNTS_USD[i % AMOUNTS_USD.length];
    const jobType = i % 2 === 0 ? 'Remote job' : 'Reply Partner';
    return {type: 'job_earned', user, amountUsd, jobType, time };
            }
    const amountUsd = AMOUNTS_USD[i % AMOUNTS_USD.length];
    const wallet = WALLETS[i % WALLETS.length];
    return {type: 'withdrawal', user, amountUsd, wallet, time };
        });

    let index = 0;
    let paused = false;

    function escapeHtml(v) {
            return String(v ?? '').replace(/[&<>"']/g, (m) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
            }[m]));
        }

        function formatUsd(n) {
            return '$' + new Intl.NumberFormat('en-US', {
            minimumFractionDigits: n % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
            }).format(n);
        }

        function formatNgn(usd) {
            return '₦' + new Intl.NumberFormat('en-NG', {maximumFractionDigits: 0 }).format(usd * RATE);
        }

        function describe(ev) {
            if (ev.type === 'activation') {
                return {
            icon: 'user-check',
        headline: `${ev.user} just activated account`,
        sub: 'Workspace unlocked',
        time: ev.time,
                };
            }
        if (ev.type === 'job_earned') {
                return {
            icon: 'briefcase',
        headline: `${ev.user} earned ${formatUsd(ev.amountUsd)} from ${ev.jobType}`,
        sub: `${formatNgn(ev.amountUsd)} equiv.`,
        time: ev.time,
                };
            }
        return {
            icon: 'arrow-up-right',
        headline: `${ev.user} just withdrew ${formatUsd(ev.amountUsd)} from ${ev.wallet}`,
        sub: `${formatNgn(ev.amountUsd)} equiv.`,
        time: ev.time,
            };
        }

        function renderAt(i) {
            const ev = FEED_50[i % FEED_50.length];
        const view = describe(ev);

        const textEl = document.getElementById('liveActivityText');
        const subEl = document.getElementById('liveActivitySub');
        const timeEl = document.getElementById('liveActivityTime');
        const iconEl = document.getElementById('liveActivityIcon');
        const chipsEl = document.getElementById('liveActivityChips');

        if (!textEl) return;

        textEl.textContent = view.headline;
        subEl.textContent = view.sub;
        timeEl.textContent = `${view.time} • ${(i % FEED_50.length) + 1}/50`;

        if (iconEl) {
            iconEl.setAttribute('data-lucide', view.icon);
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
                }
            }

        if (chipsEl) {
                const preview = [];
        for (let k = 0; k < 6; k++) {
            preview.push(describe(FEED_50[(i + k) % FEED_50.length]));
                }
                chipsEl.innerHTML = preview.map((p) => (
        `<span class="px-3 py-1 rounded-full bg-verbit-tint dark:bg-verbit-darkBorder text-[11px] font-bold text-verbit-deep dark:text-verbit-soft whitespace-nowrap">${escapeHtml(p.headline)}</span>`
        )).join('');
            }

        if (FIRE_TOAST_TOO && typeof window.pushPayoutToast === 'function' && ev.type === 'withdrawal') {
            window.pushPayoutToast({ user: ev.user, amountUsd: ev.amountUsd, wallet: ev.wallet });
            }
        }

        const pauseBtn = document.getElementById('liveActivityPauseBtn');
        if (pauseBtn) {
            pauseBtn.addEventListener('click', () => {
                paused = !paused;
                pauseBtn.textContent = paused ? 'Resume' : 'Pause';
                const meta = document.getElementById('liveActivityMeta');
                if (meta) meta.textContent = paused ? 'Paused' : '50-Item Loop';
            });
        }

        const meta = document.getElementById('liveActivityMeta');
        if (meta) meta.textContent = '50-Item Loop';

        renderAt(0);
        const timer = setInterval(() => {
            if (paused) return;
        index = (index + 1) % FEED_50.length;
        renderAt(index);
        }, INTERVAL_MS);

        window.addEventListener('beforeunload', () => clearInterval(timer));
    })();

