
    const USD_TO_NGN_RATE = 1000;
    const DAILY_VAULT_REWARD_USD = 5;

    // Live-ready state container (no hardcoded demo figures or claim rows)
    window.VERBIT_VAULT_STATE = {
        user: {name: 'Guzy', synced: false },
    summary: {totalClaimedUsd: 0, boxesOpened: 0 },
    vault: {
        claimedToday: false,
    nextClaimAt: null,
    revealLabel: 'Daily Vault Drop',
    rewardUsd: DAILY_VAULT_REWARD_USD,
    selectedCrate: 'A',
            },
    history: [],         // {id, crate, theme, rewardUsd, status, claimedAt}
    livePayoutFeed: [],  // {user, amountUsd, wallet}
    alertsEnabled: true,
        };

    let isClaiming = false;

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

function formatCountdown(nextClaimAt) {
    if (!nextClaimAt) return null;
    const targetMs = typeof nextClaimAt === 'number' ? nextClaimAt : Date.parse(nextClaimAt);
    if (Number.isNaN(targetMs)) return null;
    const diffSec = Math.floor((targetMs - Date.now()) / 1000);
    if (diffSec <= 0) return null;
    const hrs = String(Math.floor(diffSec / 3600)).padStart(2, '0');
    const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
    const secs = String(diffSec % 60).padStart(2, '0');
    return `${hrs}:${mins}:${secs}`;
}

function syncCrateSelection() {
    const selected = window.VERBIT_VAULT_STATE.vault.selectedCrate || 'A';
    document.getElementById('selectedCrateLabel').textContent = `Crate ${selected}`;
    document.querySelectorAll('.crate-card').forEach((card) => {
        const active = card.dataset.crate === selected;
        card.setAttribute('aria-checked', String(active));
        card.className = active
            ? 'crate-card text-left rounded-3xl p-5 bg-white/20 border-2 border-white transition-all flex flex-col justify-between min-h-[156px]'
            : 'crate-card text-left rounded-3xl p-5 bg-white/10 border border-white/25 hover:bg-white/15 transition-all flex flex-col justify-between min-h-[156px]';
    });
}

document.querySelectorAll('.crate-card').forEach((card) => {
    card.addEventListener('click', () => {
        window.VERBIT_VAULT_STATE.vault.selectedCrate = card.dataset.crate;
        syncCrateSelection();
    });
});

function renderVaultPage(nextState = {}) {
    const state = window.VERBIT_VAULT_STATE;
    if (nextState.user) Object.assign(state.user, nextState.user);
    if (nextState.summary) Object.assign(state.summary, nextState.summary);
    if (nextState.vault) Object.assign(state.vault, nextState.vault);
    if (Array.isArray(nextState.history)) state.history = nextState.history;

    const displayName = (state.user.name || 'Guzy').trim();
    document.getElementById('headerUsername').textContent = displayName;
    document.getElementById('userAvatarInitials').textContent = displayName.charAt(0).toUpperCase() || 'V';
    document.getElementById('greetingHeading').textContent = `${getGreeting()}, ${displayName}`;
    document.getElementById('syncStatusText').textContent = state.user.synced ? 'Live account synced' : 'Awaiting live sync';

    const totalUsd = Number(state.summary.totalClaimedUsd) || 0;
    const boxesOpened = Number(state.summary.boxesOpened ?? state.history.length) || 0;
    const rewardUsd = Number(state.vault.rewardUsd) || DAILY_VAULT_REWARD_USD;

    document.getElementById('metricTotalUsd').textContent = formatUSD(totalUsd);
    document.getElementById('metricTotalNgn').textContent = usdToNgn(totalUsd);
    document.getElementById('metricBoxesOpened').textContent = String(boxesOpened);
    document.getElementById('revealLabel').textContent = state.vault.revealLabel || 'Daily Vault Drop';
    document.getElementById('vaultRewardText').textContent = `${formatUSD(rewardUsd)} (${usdToNgn(rewardUsd)})`;

    syncCrateSelection();

    const countdown = formatCountdown(state.vault.nextClaimAt);
    const isLocked = Boolean(state.vault.claimedToday) || Boolean(countdown);

    const statusBadge = document.getElementById('vaultStatusBadge');
    const countdownEl = document.getElementById('vaultCountdown');
    const claimBtn = document.getElementById('claimVaultBtn');
    const claimLabel = document.getElementById('claimVaultLabel');

    if (countdown) {
        statusBadge.textContent = 'Claimed Today';
        countdownEl.textContent = countdown;
        claimBtn.disabled = true;
        claimLabel.textContent = `Next Drop in ${countdown}`;
    } else if (state.vault.claimedToday) {
        statusBadge.textContent = 'Claimed Today';
        countdownEl.textContent = 'Locked';
        claimBtn.disabled = true;
        claimLabel.textContent = 'Already Claimed Today';
    } else {
        statusBadge.textContent = 'Ready to Claim';
        countdownEl.textContent = 'Available';
        claimBtn.disabled = isClaiming;
        claimLabel.textContent = isClaiming ? 'Unlocking Crate...' : `Unlock Selected Crate (${formatUSD(rewardUsd)})`;
    }

    document.getElementById('vaultCycleNote').textContent = isLocked ? 'Cooldown active' : '1 claim every 24 hours';

    // History table
    const tbody = document.getElementById('vaultHistoryBody');
    const emptyEl = document.getElementById('vaultHistoryEmpty');
    if (!state.history.length) {
        tbody.innerHTML = '';
        emptyEl.classList.remove('hidden');
    } else {
        emptyEl.classList.add('hidden');
        tbody.innerHTML = state.history.map((row) => `
          <tr class="hover:bg-verbit-tint/40 dark:hover:bg-verbit-darkBorder/25 transition-colors">
            <td class="py-4 px-6 font-extrabold tabular-nums">${escapeHtml(row.id || '')}</td>
            <td class="py-4 px-4">${escapeHtml(row.crate ? `Crate ${row.crate}` : (row.theme || 'Daily Vault Drop'))}</td>
            <td class="py-4 px-4 tabular-nums font-extrabold">${formatUSD(row.rewardUsd ?? rewardUsd)}</td>
            <td class="py-4 px-4 tabular-nums text-verbit-primary font-extrabold">${usdToNgn(row.rewardUsd ?? rewardUsd)}</td>
            <td class="py-4 px-4">
              <span class="inline-flex px-3 py-1 rounded-full text-xs font-extrabold bg-verbit-tint dark:bg-verbit-darkBorder text-verbit-primary">
                ${escapeHtml(row.status || 'Claimed')}
              </span>
            </td>
            <td class="py-4 px-6 text-right text-xs font-bold text-verbit-deep/70 dark:text-verbit-soft/75">${escapeHtml(row.claimedAt || '')}</td>
          </tr>
        `).join('');
    }

    lucide.createIcons();
}

window.renderVaultPage = renderVaultPage;

const claimFeedback = document.getElementById('claimFeedback');
document.getElementById('claimVaultBtn').addEventListener('click', async () => {
    const state = window.VERBIT_VAULT_STATE;
    if (isClaiming || state.vault.claimedToday || formatCountdown(state.vault.nextClaimAt)) return;

    const emblem = document.getElementById('vaultEmblem');
    emblem.classList.remove('vault-unlock-anim');
    void emblem.offsetWidth;
    emblem.classList.add('vault-unlock-anim');

    isClaiming = true;
    claimFeedback.classList.add('hidden');
    renderVaultPage();

    try {
        const payload = {
            crate: state.vault.selectedCrate || 'A',
            rewardUsd: Number(state.vault.rewardUsd) || DAILY_VAULT_REWARD_USD,
        };
        if (typeof window.onMysteryBoxClaim === 'function') {
            await window.onMysteryBoxClaim(payload);
            claimFeedback.textContent = `Crate ${payload.crate} claim confirmed by server. Balances will sync shortly.`;
        } else {
            claimFeedback.textContent = `Crate ${payload.crate} selected. Connect window.onMysteryBoxClaim to persist your $5.00 claim.`;
        }
        claimFeedback.classList.remove('hidden');
    } catch (err) {
        claimFeedback.textContent = err?.message || 'Unable to unlock crate right now.';
        claimFeedback.classList.remove('hidden');
    } finally {
        isClaiming = false;
        renderVaultPage();
    }
});

setInterval(() => {
    if (window.VERBIT_VAULT_STATE.vault.nextClaimAt) {
        renderVaultPage();
    }
}, 1000);

// Payout Pop-Up Toast Feed
function pushPayoutToast({ user, amountUsd, wallet }) {
    if (!window.VERBIT_VAULT_STATE.alertsEnabled || !user || !amountUsd) return;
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
    const queue = window.VERBIT_VAULT_STATE.livePayoutFeed;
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
    window.VERBIT_VAULT_STATE.alertsEnabled = !window.VERBIT_VAULT_STATE.alertsEnabled;
    feedStatusLabel.textContent = window.VERBIT_VAULT_STATE.alertsEnabled ? 'Alerts On' : 'Alerts Off';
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
renderVaultPage();
setInterval(consumePayoutQueue, 1200);