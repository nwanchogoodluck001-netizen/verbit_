
    const USD_TO_NGN_RATE = 1000;

    // Live-ready state container (intentionally empty of demo rankings or fake winners)
    window.VERBIT_LEADERBOARD_STATE = {
        user: {name: 'Guzy', username: 'guzy', synced: false },
    period: 'weekly', // 'weekly' | 'monthly' | 'all_time'
    prizeGoalUsd: 200000,
    currentUserRank: null,
    currentUserEarningsUsd: 0,
    milestones: {
        fiftyK: {status: 'open', holder: null },
    hundredK: {status: 'open', holder: null },
            },
    entries: [],        // {rank, name, username, channel, earningsUsd, prizeStatus, isCurrentUser}
    livePayoutFeed: [], // {user, amountUsd, wallet}
    alertsEnabled: true,
        };

    let searchQuery = '';

    function formatUSD(v) {
            return new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(Number(v) || 0);
        }

    function usdToNgn(v) {
            return '₦' + new Intl.NumberFormat('en-NG', {maximumFractionDigits: 0 }).format((Number(v) || 0) * USD_TO_NGN_RATE);
        }

    function getGreeting() {
            const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
        }

    function escapeHtml(str) {
            return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
        }

function renderMilestone(badgeId, noteId, milestone) {
    const badge = document.getElementById(badgeId);
    const note = document.getElementById(noteId);
    const isClaimed = milestone && milestone.status === 'claimed';

    if (isClaimed) {
        badge.textContent = 'Claimed';
        badge.className = 'px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-xs font-extrabold shrink-0';
        note.textContent = milestone.holder
            ? `Claimed by ${milestone.holder}`
            : '2× dashboard double • Claimed';
    } else {
        badge.textContent = 'Open';
        badge.className = 'px-3.5 py-1.5 rounded-full bg-verbit-tint dark:bg-verbit-darkBorder text-verbit-primary text-xs font-extrabold shrink-0';
        note.textContent = '2× dashboard double • Status: Open';
    }
}

function renderPodium(entries) {
    const podiumGrid = document.getElementById('podiumGrid');
    const sorted = [...entries].sort((a, b) => (a.rank || 999) - (b.rank || 999));

    const slots = [
        { rank: 1, icon: 'trophy', style: 'bg-gradient-to-br from-verbit-deep via-verbit-primary to-[#6738F5] text-white shadow-xl shadow-verbit-primary/20' },
        { rank: 2, icon: 'medal', style: 'bg-verbit-white dark:bg-verbit-darkCard border border-verbit-soft/70 dark:border-verbit-darkBorder text-verbit-deep dark:text-white shadow-sm' },
        { rank: 3, icon: 'award', style: 'bg-verbit-white dark:bg-verbit-darkCard border border-verbit-soft/70 dark:border-verbit-darkBorder text-verbit-deep dark:text-white shadow-sm' },
    ];

    podiumGrid.innerHTML = slots.map((slot) => {
        const entry = sorted.find((e) => e.rank === slot.rank) || sorted[slot.rank - 1];
        const isFirst = slot.rank === 1;
        const subText = isFirst ? 'text-verbit-tint/85' : 'text-verbit-deep/65 dark:text-verbit-soft/75';
        const pillStyle = isFirst
            ? 'bg-white/15 border border-white/20 text-white'
            : 'bg-verbit-tint dark:bg-verbit-darkBorder text-verbit-primary';

        if (!entry) {
            return `
            <article class="rounded-[28px] p-6 ${slot.style} flex flex-col justify-between min-h-[168px]">
              <div class="flex items-center justify-between">
                <span class="px-3 py-1 rounded-full text-xs font-extrabold ${pillStyle}">#${slot.rank}</span>
                <i data-lucide="${slot.icon}" class="w-5 h-5 ${isFirst ? 'text-verbit-soft' : 'text-verbit-primary'}"></i>
              </div>
              <div class="mt-6">
                <p class="text-sm font-extrabold opacity-80">Position Open</p>
                <p class="text-xs font-semibold ${subText} mt-1">Awaiting live ranking sync</p>
              </div>
            </article>
          `;
        }

        const initials = (entry.name || entry.username || '?').slice(0, 2).toUpperCase();
        return `
          <article class="rounded-[28px] p-6 ${slot.style} flex flex-col justify-between min-h-[168px]">
            <div class="flex items-center justify-between">
              <span class="px-3 py-1 rounded-full text-xs font-extrabold ${pillStyle}">#${slot.rank}</span>
              <i data-lucide="${slot.icon}" class="w-5 h-5 ${isFirst ? 'text-verbit-soft' : 'text-verbit-primary'}"></i>
            </div>
            <div class="flex items-center gap-3 mt-5">
              <div class="w-11 h-11 rounded-2xl ${isFirst ? 'bg-white/20 text-white' : 'bg-verbit-tint dark:bg-verbit-darkBorder text-verbit-primary'} font-extrabold text-sm flex items-center justify-center shrink-0">
                ${escapeHtml(initials)}
              </div>
              <div class="min-w-0">
                <p class="text-base font-extrabold truncate">${escapeHtml(entry.name || entry.username)}</p>
                <p class="text-xs font-bold ${subText} truncate">@${escapeHtml(entry.username || 'member')}</p>
              </div>
            </div>
            <div class="mt-4 pt-3 border-t ${isFirst ? 'border-white/15' : 'border-verbit-soft/40 dark:border-verbit-darkBorder'}">
              <p class="text-xl font-extrabold tabular-nums">${formatUSD(entry.earningsUsd)}</p>
              <p class="text-[11px] font-bold ${subText} tabular-nums">${usdToNgn(entry.earningsUsd)}</p>
            </div>
          </article>
        `;
    }).join('');
}

function renderLeaderboardPage(nextState = {}) {
    const state = window.VERBIT_LEADERBOARD_STATE;
    if (nextState.user) Object.assign(state.user, nextState.user);
    if (nextState.period) state.period = nextState.period;
    if (nextState.prizeGoalUsd !== undefined) state.prizeGoalUsd = Number(nextState.prizeGoalUsd) || 200000;
    if (nextState.currentUserRank !== undefined) state.currentUserRank = nextState.currentUserRank;
    if (nextState.currentUserEarningsUsd !== undefined) state.currentUserEarningsUsd = Number(nextState.currentUserEarningsUsd) || 0;
    if (nextState.milestones) Object.assign(state.milestones, nextState.milestones);
    if (Array.isArray(nextState.entries)) state.entries = nextState.entries;

    const displayName = (state.user.name || 'Guzy').trim();
    document.getElementById('headerUsername').textContent = displayName;
    document.getElementById('userAvatarInitials').textContent = displayName.charAt(0).toUpperCase() || 'V';
    document.getElementById('greetingHeading').textContent = `${getGreeting()}, ${displayName}`;
    document.getElementById('syncStatusText').textContent = state.user.synced ? 'Live standings synced' : 'Awaiting live sync';

    const goal = state.prizeGoalUsd || 200000;
    const myEarnings = Number(state.currentUserEarningsUsd) || 0;
    const rankLabel = state.currentUserRank ? `#${state.currentUserRank}` : '#—';

    document.getElementById('yourRankBadge').textContent = `Rank ${rankLabel}`;
    document.getElementById('yourEarningsUsd').textContent = formatUSD(myEarnings);
    document.getElementById('yourEarningsNgn').textContent = usdToNgn(myEarnings);

    // Leader Gap & Prize Progress
    const sorted = [...state.entries].sort((a, b) => (a.rank || 999) - (b.rank || 999));
    const topEntry = sorted[0] || null;
    const topEarnings = topEntry ? Number(topEntry.earningsUsd) || 0 : 0;

    const gapBadge = document.getElementById('leaderGapBadge');
    const gapUsdEl = document.getElementById('leaderGapUsd');
    const gapNgnEl = document.getElementById('leaderGapNgn');

    if (!topEntry) {
        gapBadge.textContent = 'Pending';
        gapUsdEl.textContent = formatUSD(0);
        gapNgnEl.textContent = 'Awaiting leaderboard sync';
    } else if (state.currentUserRank === 1) {
        gapBadge.textContent = 'Leader';
        gapUsdEl.textContent = formatUSD(0);
        gapNgnEl.textContent = 'You hold #1 position';
    } else {
        const diff = Math.max(0, topEarnings - myEarnings);
        gapBadge.textContent = 'Trailing #1';
        gapUsdEl.textContent = formatUSD(diff);
        gapNgnEl.textContent = `${usdToNgn(diff)} behind #1`;
    }

    const progressBase = Math.max(topEarnings, myEarnings);
    const pct = Math.min(100, Math.round((progressBase / goal) * 100));
    const remaining = Math.max(0, goal - progressBase);

    document.getElementById('prizePercentBadge').textContent = `${pct}%`;
    document.getElementById('prizeProgressBar').style.width = `${pct}%`;
    document.getElementById('prizeRemainingUsd').textContent = `${formatUSD(remaining)} left`;
    document.getElementById('prizeRemainingNgn').textContent = `Goal: ${formatUSD(goal)} (${usdToNgn(goal)})`;

    // Milestones
    renderMilestone('milestone50kBadge', 'milestone50kNote', state.milestones.fiftyK);
    renderMilestone('milestone100kBadge', 'milestone100kNote', state.milestones.hundredK);

    // Podium
    renderPodium(sorted);

    // Period tabs active state
    document.querySelectorAll('.period-tab').forEach((tab) => {
        const active = tab.dataset.period === state.period;
        tab.className = active
            ? 'period-tab px-4 py-1.5 rounded-full text-xs font-extrabold bg-verbit-primary text-white transition-colors'
            : 'period-tab px-4 py-1.5 rounded-full text-xs font-extrabold text-verbit-deep dark:text-verbit-soft hover:text-verbit-primary transition-colors';
    });

    // Sticky Your Standing bar
    document.getElementById('stickyRankPill').textContent = rankLabel;
    document.getElementById('stickyEarnings').textContent = formatUSD(myEarnings);
    if (state.currentUserRank && state.currentUserRank > 1) {
        const nextAhead = sorted.find((e) => e.rank === state.currentUserRank - 1);
        const nextGap = nextAhead ? Math.max(0, (Number(nextAhead.earningsUsd) || 0) - myEarnings) : 0;
        document.getElementById('stickyNextGap').textContent = nextAhead
            ? `${formatUSD(nextGap)} (${usdToNgn(nextGap)}) behind #${nextAhead.rank}`
            : 'Keep earning to climb the board';
    } else if (state.currentUserRank === 1) {
        document.getElementById('stickyNextGap').textContent = 'You are currently #1 on this board';
    } else {
        document.getElementById('stickyNextGap').textContent = 'Syncing gap to next rank ahead';
    }

    // Rankings Table with Search
    const q = searchQuery.trim().toLowerCase();
    const filtered = sorted.filter((entry) => {
        if (!q) return true;
        return String(entry.username || '').toLowerCase().includes(q)
            || String(entry.name || '').toLowerCase().includes(q);
    });

    const tbody = document.getElementById('rankingsTableBody');
    const emptyState = document.getElementById('rankingsEmptyState');
    const emptyTitle = document.getElementById('rankingsEmptyTitle');

    if (!filtered.length) {
        tbody.innerHTML = '';
        emptyTitle.textContent = q ? `No members matching "${searchQuery.trim()}"` : 'No leaderboard entries yet';
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
        tbody.innerHTML = filtered.map((entry) => {
            const isMe = Boolean(entry.isCurrentUser)
                || (state.user.username && String(entry.username || '').toLowerCase() === state.user.username.toLowerCase());
            const rowClass = isMe
                ? 'bg-verbit-tint/80 dark:bg-verbit-darkBorder/50 ring-2 ring-inset ring-verbit-primary'
                : 'hover:bg-verbit-tint/40 dark:hover:bg-verbit-darkBorder/25 transition-colors';

            return `
            <tr data-current-user="${isMe ? 'true' : 'false'}" class="${rowClass}">
              <td class="py-4 px-6 font-extrabold tabular-nums">#${escapeHtml(entry.rank)}</td>
              <td class="py-4 px-4">
                <div class="flex items-center gap-2.5">
                  <span class="font-extrabold">${escapeHtml(entry.name || entry.username)}</span>
                  ${isMe ? '<span class="px-2 py-0.5 rounded-full bg-verbit-primary text-white text-[10px] font-extrabold">You</span>' : ''}
                </div>
                <span class="text-xs font-semibold text-verbit-deep/65 dark:text-verbit-soft/75">@${escapeHtml(entry.username || 'member')}</span>
              </td>
              <td class="py-4 px-4 text-verbit-deep/80 dark:text-verbit-soft">${escapeHtml(entry.channel || 'VERBIT')}</td>
              <td class="py-4 px-4 tabular-nums font-extrabold">${formatUSD(entry.earningsUsd)}</td>
              <td class="py-4 px-4 tabular-nums text-verbit-primary font-extrabold">${usdToNgn(entry.earningsUsd)}</td>
              <td class="py-4 px-6 text-right">
                <span class="inline-flex px-3 py-1 rounded-full text-xs font-extrabold bg-verbit-tint dark:bg-verbit-darkBorder text-verbit-primary">
                  ${escapeHtml(entry.prizeStatus || 'In Race')}
                </span>
              </td>
            </tr>
          `;
        }).join('');
    }

    lucide.createIcons();
}

window.renderLeaderboardPage = renderLeaderboardPage;

// Period switcher
document.querySelectorAll('.period-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
        const period = tab.dataset.period;
        window.VERBIT_LEADERBOARD_STATE.period = period;
        if (typeof window.onLeaderboardPeriodChange === 'function') {
            window.onLeaderboardPeriodChange(period);
        }
        renderLeaderboardPage();
    });
});

// Search input
document.getElementById('rankSearchInput').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderLeaderboardPage();
});

// Payout Pop-Up Toast Feed
function pushPayoutToast({ user, amountUsd, wallet }) {
    if (!window.VERBIT_LEADERBOARD_STATE.alertsEnabled || !user || !amountUsd) return;
    const host = document.getElementById('payoutToastHost');
    const toast = document.createElement('div');
    const walletText = wallet ? ` from ${escapeHtml(wallet)}` : '';

    toast.className = 'toast-enter pointer-events-auto rounded-2xl bg-verbit-deep text-white border border-verbit-soft/40 px-4 py-3.5 shadow-2xl flex items-center gap-3';
    toast.innerHTML = `
        <div class="w-9 h-9 rounded-xl bg-verbit-primary flex items-center justify-center shrink-0">
          <i data-lucide="arrow-up-right" class="w-4 h-4 text-white"></i>
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-extrabold leading-snug truncate">${escapeHtml(user)} withdrew ${formatUSD(amountUsd)}${walletText}</p>
          <p class="text-[11px] font-bold text-verbit-soft tabular-nums">${usdToNgn(amountUsd)} • Live Payout</p>
        </div>
        <button type="button" aria-label="Dismiss notification" class="text-white/70 hover:text-white p-1">
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      `;

    const removeToast = () => toast.remove();
    toast.querySelector('button').addEventListener('click', removeToast);
    host.prepend(toast);
    lucide.createIcons();

    let timer = setTimeout(removeToast, 5000);
    toast.addEventListener('mouseenter', () => clearTimeout(timer));
    toast.addEventListener('mouseleave', () => { timer = setTimeout(removeToast, 2500); });
    while (host.children.length > 3) host.lastElementChild.remove();
}

window.pushPayoutToast = pushPayoutToast;

function consumePayoutQueue() {
    const queue = window.VERBIT_LEADERBOARD_STATE.livePayoutFeed;
    if (!Array.isArray(queue) || !queue.length) return;
    while (queue.length) pushPayoutToast(queue.shift());
}

// Theme & alerts toggles
const root = document.documentElement;
const themeIcon = document.getElementById('themeIcon');
function applyTheme(mode) {
    const isDark = mode === 'dark';
    root.classList.toggle('dark', isDark);
    localStorage.setItem('verbit_theme', isDark ? 'dark' : 'light');
    themeIcon.setAttribute('data-lucide', isDark ? 'sun' : 'moon');
    lucide.createIcons();
}
applyTheme(localStorage.getItem('verbit_theme') || 'light');
document.getElementById('themeToggleBtn').addEventListener('click', () => {
    applyTheme(root.classList.contains('dark') ? 'light' : 'dark');
});

const feedStatusLabel = document.getElementById('feedStatusLabel');
document.getElementById('feedToggleBtn').addEventListener('click', () => {
    window.VERBIT_LEADERBOARD_STATE.alertsEnabled = !window.VERBIT_LEADERBOARD_STATE.alertsEnabled;
    feedStatusLabel.textContent = window.VERBIT_LEADERBOARD_STATE.alertsEnabled ? 'Alerts On' : 'Alerts Off';
});

// Mobile drawer
const sideNavbar = document.getElementById('sideNavbar');
const sidebarBackdrop = document.getElementById('sidebarBackdrop');
document.getElementById('openDrawerBtn').addEventListener('click', () => {
    sideNavbar.classList.remove('-translate-x-full');
    sidebarBackdrop.classList.remove('hidden');
});
const closeDrawer = () => {
    sideNavbar.classList.add('-translate-x-full');
    sidebarBackdrop.classList.add('hidden');
};
document.getElementById('closeDrawerBtn').addEventListener('click', closeDrawer);
sidebarBackdrop.addEventListener('click', closeDrawer);

document.getElementById('logoutBtn').addEventListener('click', () => {
    window.location.href = '../auth/login.html';
});

lucide.createIcons();
renderLeaderboardPage();
setInterval(consumePayoutQueue, 1200);
