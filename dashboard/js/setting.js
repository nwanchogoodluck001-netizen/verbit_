
    const USD_TO_NGN_RATE = 1000;

    // Live-ready state container (no hardcoded demo bank details or figures)
    window.VERBIT_SETTINGS_STATE = {
        user: {name: 'Guzy', username: 'guzy', legalName: '', remoteJobAccess: true, synced: false },
    payoutAccount: {bankName: '', accountNumber: '', accountName: '', verified: 'unverified' },
    preferences: {alertsEnabled: true, reviewAlerts: true, vaultReminders: true },
    livePayoutFeed: [],
        };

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

function renderSettingsPage(nextState = {}) {
    const state = window.VERBIT_SETTINGS_STATE;
    if (nextState.user) Object.assign(state.user, nextState.user);
    if (nextState.payoutAccount) Object.assign(state.payoutAccount, nextState.payoutAccount);
    if (nextState.preferences) Object.assign(state.preferences, nextState.preferences);

    const displayName = (state.user.name || 'Guzy').trim();
    document.getElementById('headerUsername').textContent = displayName;
    document.getElementById('userAvatarInitials').textContent = displayName.charAt(0).toUpperCase() || 'V';
    document.getElementById('greetingHeading').textContent = `${getGreeting()}, ${displayName}`;
    document.getElementById('syncStatusText').textContent = state.user.synced ? 'Live account synced' : 'Awaiting live sync';

    // Payout account inputs
    document.getElementById('bankNameInput').value = state.payoutAccount.bankName || '';
    document.getElementById('accountNumberInput').value = state.payoutAccount.accountNumber || '';
    document.getElementById('accountNameInput').value = state.payoutAccount.accountName || '';

    const badge = document.getElementById('payoutVerifiedBadge');
    const vStatus = (state.payoutAccount.verified || 'unverified').toLowerCase();
    if (vStatus === 'verified') {
        badge.textContent = 'Verified';
        badge.className = 'px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-xs font-extrabold self-start sm:self-auto';
    } else if (vStatus === 'pending') {
        badge.textContent = 'Pending';
        badge.className = 'px-3.5 py-1.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-xs font-extrabold self-start sm:self-auto';
    } else {
        badge.textContent = 'Unverified';
        badge.className = 'px-3.5 py-1.5 rounded-full bg-verbit-tint dark:bg-verbit-darkBorder text-verbit-primary text-xs font-extrabold self-start sm:self-auto';
    }

    // Profile inputs
    document.getElementById('legalNameInput').value = state.user.legalName || '';
    document.getElementById('usernameInput').value = state.user.username ? `@${state.user.username}` : '';
    document.getElementById('remoteAccessToggle').checked = Boolean(state.user.remoteJobAccess);

    // Preferences
    document.getElementById('prefAlertsToggle').checked = Boolean(state.preferences.alertsEnabled);
    document.getElementById('prefReviewToggle').checked = Boolean(state.preferences.reviewAlerts);
    document.getElementById('prefVaultToggle').checked = Boolean(state.preferences.vaultReminders);
    document.getElementById('feedStatusLabel').textContent = state.preferences.alertsEnabled ? 'Alerts On' : 'Alerts Off';

    syncModeButtons();
}

window.renderSettingsPage = renderSettingsPage;

// Payout Account Form Validation & Submit
const acctNumInput = document.getElementById('accountNumberInput');
acctNumInput.addEventListener('input', () => {
    acctNumInput.value = acctNumInput.value.replace(/\D/g, '').slice(0, 10);
});

document.getElementById('payoutAccountForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const bankName = document.getElementById('bankNameInput').value.trim();
    const accountNumber = acctNumInput.value.trim();
    const accountName = document.getElementById('accountNameInput').value.trim();

    const errBank = document.getElementById('bankNameError');
    const errNum = document.getElementById('accountNumberError');
    const errName = document.getElementById('accountNameError');
    const feedback = document.getElementById('payoutFeedback');

    [errBank, errNum, errName, feedback].forEach((el) => el.classList.add('hidden'));

    let ok = true;
    if (!bankName) { errBank.textContent = 'Bank name is required.'; errBank.classList.remove('hidden'); ok = false; }
    if (!/^\d{10}$/.test(accountNumber)) { errNum.textContent = 'Account number must be 10 digits.'; errNum.classList.remove('hidden'); ok = false; }
    if (accountName.length < 3) { errName.textContent = 'Enter the full legal account name.'; errName.classList.remove('hidden'); ok = false; }
    if (!ok) return;

    const btn = document.getElementById('savePayoutBtn');
    const label = document.getElementById('savePayoutLabel');
    btn.disabled = true;
    label.textContent = 'Saving...';

    try {
        const payload = { bankName, accountNumber, accountName };
        if (typeof window.onSavePayoutAccount === 'function') {
            await window.onSavePayoutAccount(payload);
        }
        window.VERBIT_SETTINGS_STATE.payoutAccount = { ...window.VERBIT_SETTINGS_STATE.payoutAccount, ...payload };
        feedback.textContent = 'Withdrawal account details saved.';
        feedback.className = 'rounded-2xl px-4 py-3 text-xs font-extrabold bg-verbit-tint text-verbit-deep dark:bg-verbit-darkBorder dark:text-verbit-soft';
        feedback.classList.remove('hidden');
    } catch (err) {
        feedback.textContent = err?.message || 'Unable to save payout details.';
        feedback.className = 'rounded-2xl px-4 py-3 text-xs font-extrabold bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300';
        feedback.classList.remove('hidden');
    } finally {
        btn.disabled = false;
        label.textContent = 'Save Payout Account';
    }
});

// Profile Form Submit
document.getElementById('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const legalName = document.getElementById('legalNameInput').value.trim();
    const remoteJobAccess = document.getElementById('remoteAccessToggle').checked;
    const feedback = document.getElementById('profileFeedback');

    try {
        const payload = { legalName, remoteJobAccess };
        if (typeof window.onSaveProfileSettings === 'function') {
            await window.onSaveProfileSettings(payload);
        }
        window.VERBIT_SETTINGS_STATE.user.legalName = legalName;
        window.VERBIT_SETTINGS_STATE.user.remoteJobAccess = remoteJobAccess;
        feedback.textContent = 'Profile and access preferences updated.';
        feedback.className = 'rounded-2xl px-4 py-3 text-xs font-extrabold bg-verbit-tint text-verbit-deep dark:bg-verbit-darkBorder dark:text-verbit-soft';
        feedback.classList.remove('hidden');
    } catch (err) {
        feedback.textContent = err?.message || 'Unable to save profile settings.';
        feedback.className = 'rounded-2xl px-4 py-3 text-xs font-extrabold bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300';
        feedback.classList.remove('hidden');
    }
});

// Preferences toggles
document.getElementById('prefAlertsToggle').addEventListener('change', (e) => {
    window.VERBIT_SETTINGS_STATE.preferences.alertsEnabled = e.target.checked;
    document.getElementById('feedStatusLabel').textContent = e.target.checked ? 'Alerts On' : 'Alerts Off';
});
document.getElementById('prefReviewToggle').addEventListener('change', (e) => {
    window.VERBIT_SETTINGS_STATE.preferences.reviewAlerts = e.target.checked;
});
document.getElementById('prefVaultToggle').addEventListener('change', (e) => {
    window.VERBIT_SETTINGS_STATE.preferences.vaultReminders = e.target.checked;
});

// Password Change Form
document.getElementById('passwordForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmNewPassword = document.getElementById('confirmNewPassword').value;
    const errEl = document.getElementById('passwordError');
    const fbEl = document.getElementById('passwordFeedback');

    errEl.classList.add('hidden');
    fbEl.classList.add('hidden');

    const strongEnough = newPassword.length >= 8 && /[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword) && /\d/.test(newPassword);
    if (!currentPassword) {
        errEl.textContent = 'Enter your current password.';
        errEl.classList.remove('hidden');
        return;
    }
    if (!strongEnough) {
        errEl.textContent = 'New password must be 8+ chars with uppercase, lowercase, and a number.';
        errEl.classList.remove('hidden');
        return;
    }
    if (newPassword !== confirmNewPassword) {
        errEl.textContent = 'New passwords do not match.';
        errEl.classList.remove('hidden');
        return;
    }

    try {
        if (typeof window.onChangePassword === 'function') {
            await window.onChangePassword({ currentPassword, newPassword });
        }
        fbEl.textContent = 'Password update request submitted.';
        fbEl.className = 'rounded-2xl px-4 py-3 text-xs font-extrabold bg-verbit-tint text-verbit-deep dark:bg-verbit-darkBorder dark:text-verbit-soft';
        fbEl.classList.remove('hidden');
        e.target.reset();
    } catch (err) {
        errEl.textContent = err?.message || 'Password update failed.';
        errEl.classList.remove('hidden');
    }
});

document.getElementById('signOutAllBtn').addEventListener('click', async () => {
    if (typeof window.onSignOutAllDevices === 'function') {
        await window.onSignOutAllDevices();
    }
    window.location.href = '../auth/login.html';
});

// Payout Pop-Up Toast Feed
function pushPayoutToast({ user, amountUsd, wallet }) {
    if (!window.VERBIT_SETTINGS_STATE.preferences.alertsEnabled || !user || !amountUsd) return;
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
    const queue = window.VERBIT_SETTINGS_STATE.livePayoutFeed;
    if (!Array.isArray(queue) || !queue.length) return;
    while (queue.length) pushPayoutToast(queue.shift());
}

// Theme controls
const root = document.documentElement;
const themeIcon = document.getElementById('themeIcon');
const modeLightBtn = document.getElementById('modeLightBtn');
const modeDarkBtn = document.getElementById('modeDarkBtn');

function syncModeButtons() {
    const isDark = root.classList.contains('dark');
    modeLightBtn.className = !isDark
        ? 'px-4 py-1.5 rounded-full text-xs font-extrabold bg-verbit-primary text-white transition-colors'
        : 'px-4 py-1.5 rounded-full text-xs font-extrabold text-verbit-deep dark:text-verbit-soft transition-colors';
    modeDarkBtn.className = isDark
        ? 'px-4 py-1.5 rounded-full text-xs font-extrabold bg-verbit-primary text-white transition-colors'
        : 'px-4 py-1.5 rounded-full text-xs font-extrabold text-verbit-deep dark:text-verbit-soft transition-colors';
}

function applyTheme(mode) {
    const isDark = mode === 'dark';
    root.classList.toggle('dark', isDark);
    localStorage.setItem('verbit_theme', isDark ? 'dark' : 'light');
    themeIcon.setAttribute('data-lucide', isDark ? 'sun' : 'moon');
    lucide.createIcons();
    syncModeButtons();
}

applyTheme(localStorage.getItem('verbit_theme') || 'light');
document.getElementById('themeToggleBtn').addEventListener('click', () => {
    applyTheme(root.classList.contains('dark') ? 'light' : 'dark');
});
modeLightBtn.addEventListener('click', () => applyTheme('light'));
modeDarkBtn.addEventListener('click', () => applyTheme('dark'));

// Header alerts toggle
document.getElementById('feedToggleBtn').addEventListener('click', () => {
    const next = !window.VERBIT_SETTINGS_STATE.preferences.alertsEnabled;
    window.VERBIT_SETTINGS_STATE.preferences.alertsEnabled = next;
    document.getElementById('prefAlertsToggle').checked = next;
    document.getElementById('feedStatusLabel').textContent = next ? 'Alerts On' : 'Alerts Off';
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
renderSettingsPage();
setInterval(consumePayoutQueue, 1200);
