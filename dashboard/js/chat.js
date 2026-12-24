
    const USD_TO_NGN_RATE = 1000;
    const MIN_REPLY_CHARS = 25;

    // Live-ready state container (no hardcoded demo figures, threads, or logs)
    window.VERBIT_CHAT_STATE = {
        user: {name: 'Guzy', synced: false },
    summary: {earningsUsd: 0, pendingCount: 0, qualifiedCount: 0, streakDays: 0 },
    threads: [],        // {id, partner, initials, tag, tone, sla, rewardUsd, status: 'open'|'in_review'|'completed', guideline, messages: [{sender: 'partner'|'user', text, time }] }
    activeThreadId: null,
    logs: [],           // {threadId, partner, rewardUsd, status, updatedAt}
    livePayoutFeed: [], // {user, amountUsd, wallet}
    alertsEnabled: true,
        };

    let activeStatusFilter = 'all';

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

function formatStageLabel(status) {
    if (status === 'in_review') return 'Submitted (Pending Review)';
    if (status === 'completed') return 'Approved';
    return 'Draft';
}

function renderChatWorkspace(nextState = {}) {
    const state = window.VERBIT_CHAT_STATE;
    if (nextState.user) Object.assign(state.user, nextState.user);
    if (nextState.summary) Object.assign(state.summary, nextState.summary);
    if (Array.isArray(nextState.threads)) state.threads = nextState.threads;
    if (nextState.activeThreadId !== undefined) state.activeThreadId = nextState.activeThreadId;
    if (Array.isArray(nextState.logs)) state.logs = nextState.logs;

    const displayName = (state.user.name || 'Guzy').trim();
    document.getElementById('headerUsername').textContent = displayName;
    document.getElementById('userAvatarInitials').textContent = displayName.charAt(0).toUpperCase() || 'V';
    document.getElementById('greetingHeading').textContent = `${getGreeting()}, ${displayName}`;
    document.getElementById('syncStatusText').textContent = state.user.synced ? 'Live account synced' : 'Awaiting live sync';

    const pendingCount = state.summary.pendingCount ?? state.threads.filter((t) => t.status === 'in_review').length;
    document.getElementById('metricEarningsUsd').textContent = formatUSD(state.summary.earningsUsd);
    document.getElementById('metricEarningsNgn').textContent = usdToNgn(state.summary.earningsUsd);
    document.getElementById('metricPendingCount').textContent = String(pendingCount);
    document.getElementById('pendingBadge').textContent = `${pendingCount} In Review`;
    document.getElementById('metricQualifiedCount').textContent = String(state.summary.qualifiedCount || 0);
    document.getElementById('streakBadge').textContent = `${state.summary.streakDays || 0}d Streak`;

    // Queue rendering
    const filteredThreads = state.threads.filter((t) => activeStatusFilter === 'all' || t.status === activeStatusFilter);
    const listEl = document.getElementById('threadList');
    const queueEmpty = document.getElementById('queueEmptyState');
    document.getElementById('queueCountLabel').textContent = `${filteredThreads.length} Threads`;

    if (!filteredThreads.length) {
        listEl.innerHTML = '';
        queueEmpty.classList.remove('hidden');
    } else {
        queueEmpty.classList.add('hidden');
        listEl.innerHTML = filteredThreads.map((t) => {
            const isSelected = t.id === state.activeThreadId;
            return `
            <button
              type="button"
              onclick="selectThread('${escapeHtml(t.id)}')"
              class="w-full text-left p-4 transition-colors flex items-start gap-3 ${isSelected ? 'bg-verbit-tint dark:bg-verbit-darkBorder/60' : 'hover:bg-verbit-tint/40 dark:hover:bg-verbit-darkBorder/25'
                }"
            >
              <div class="w-10 h-10 rounded-2xl bg-verbit-primary text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                ${escapeHtml(t.initials || (t.partner || 'P').slice(0, 2).toUpperCase())}
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-sm font-extrabold truncate">${escapeHtml(t.partner || 'Partner')}</span>
                  <span class="text-xs font-extrabold text-verbit-primary tabular-nums">${formatUSD(t.rewardUsd)}</span>
                </div>
                <div class="flex items-center justify-between gap-2 mt-1">
                  <span class="text-[11px] font-bold text-verbit-deep/65 dark:text-verbit-soft/75 truncate">${escapeHtml(t.tag || 'Reply Task')}</span>
                  <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-verbit-white dark:bg-verbit-darkCard border border-verbit-soft/60 dark:border-verbit-darkBorder">
                    ${escapeHtml(t.sla || 'Open')}
                  </span>
                </div>
              </div>
            </button>
          `;
        }).join('');
    }

    // Active thread panel
    const activeThread = state.threads.find((t) => t.id === state.activeThreadId) || null;
    const threadPanel = document.getElementById('threadPanel');
    const threadEmptyState = document.getElementById('threadEmptyState');

    if (!activeThread) {
        threadPanel.classList.add('hidden');
        threadPanel.classList.remove('flex');
        threadEmptyState.classList.remove('hidden');
    } else {
        threadEmptyState.classList.add('hidden');
        threadPanel.classList.remove('hidden');
        threadPanel.classList.add('flex');

        document.getElementById('activeAvatar').textContent = activeThread.initials || (activeThread.partner || 'P').slice(0, 2).toUpperCase();
        document.getElementById('activePartnerName').textContent = activeThread.partner || 'Partner';
        document.getElementById('activeStageBadge').textContent = formatStageLabel(activeThread.status);
        document.getElementById('activeBriefMeta').textContent = `${activeThread.tag || 'Partner Thread'} • Tone: ${activeThread.tone || 'Helpful'}`;
        document.getElementById('activeRewardUsd').textContent = formatUSD(activeThread.rewardUsd);
        document.getElementById('activeRewardNgn').textContent = usdToNgn(activeThread.rewardUsd);
        document.getElementById('activeGuidelines').textContent = activeThread.guideline || 'Min 25 characters • Clear & helpful';

        const msgs = Array.isArray(activeThread.messages) ? activeThread.messages : [];
        document.getElementById('messageFeed').innerHTML = msgs.map((m) => {
            const isUser = m.sender === 'user';
            return `
            <div class="flex ${isUser ? 'justify-end' : 'justify-start'}">
              <div class="max-w-[82%] rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold leading-relaxed ${isUser
                    ? 'bg-verbit-primary text-white rounded-br-sm shadow-sm'
                    : 'bg-verbit-white dark:bg-verbit-darkCard border border-verbit-soft/60 dark:border-verbit-darkBorder rounded-bl-sm'
                }">
                <p>${escapeHtml(m.text)}</p>
                <span class="block text-[10px] font-bold mt-1 opacity-75">${escapeHtml(m.time || '')}</span>
              </div>
            </div>
          `;
        }).join('');
    }

    // Reply log table
    const logBody = document.getElementById('replyLogBody');
    const logEmpty = document.getElementById('replyLogEmpty');
    if (!state.logs.length) {
        logBody.innerHTML = '';
        logEmpty.classList.remove('hidden');
    } else {
        logEmpty.classList.add('hidden');
        logBody.innerHTML = state.logs.map((row) => `
          <tr class="hover:bg-verbit-tint/40 dark:hover:bg-verbit-darkBorder/25 transition-colors">
            <td class="py-4 px-6 font-extrabold tabular-nums">${escapeHtml(row.threadId || '')}</td>
            <td class="py-4 px-4">${escapeHtml(row.partner || '')}</td>
            <td class="py-4 px-4 tabular-nums font-extrabold">${formatUSD(row.rewardUsd)}</td>
            <td class="py-4 px-4 tabular-nums text-verbit-primary font-extrabold">${usdToNgn(row.rewardUsd)}</td>
            <td class="py-4 px-4">
              <span class="inline-flex px-3 py-1 rounded-full text-xs font-extrabold bg-verbit-tint dark:bg-verbit-darkBorder text-verbit-primary">
                ${escapeHtml(row.status || 'Submitted (Pending Review)')}
              </span>
            </td>
            <td class="py-4 px-6 text-right text-xs font-bold text-verbit-deep/70 dark:text-verbit-soft/75">${escapeHtml(row.updatedAt || '')}</td>
          </tr>
        `).join('');
    }

    lucide.createIcons();
}

window.renderChatWorkspace = renderChatWorkspace;

function selectThread(threadId) {
    window.VERBIT_CHAT_STATE.activeThreadId = threadId;
    document.getElementById('queuePanel').classList.add('hidden');
    document.getElementById('queuePanel').classList.remove('flex');
    renderChatWorkspace();
}

document.getElementById('backToQueueBtn').addEventListener('click', () => {
    document.getElementById('queuePanel').classList.remove('hidden');
    document.getElementById('queuePanel').classList.add('flex');
    document.getElementById('threadPanel').classList.add('hidden');
    document.getElementById('threadPanel').classList.remove('flex');
});

// Status filter tabs
document.querySelectorAll('.status-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
        activeStatusFilter = tab.dataset.status;
        document.querySelectorAll('.status-tab').forEach((el) => {
            const active = el.dataset.status === activeStatusFilter;
            el.className = active
                ? 'status-tab px-3 py-1.5 rounded-full text-xs font-extrabold bg-verbit-primary text-white whitespace-nowrap'
                : 'status-tab px-3 py-1.5 rounded-full text-xs font-extrabold bg-verbit-tint dark:bg-verbit-darkCanvas text-verbit-deep dark:text-verbit-soft whitespace-nowrap';
        });
        renderChatWorkspace();
    });
});

// Quick-reply helper chips
const replyInput = document.getElementById('replyInput');
const replyCharCount = document.getElementById('replyCharCount');
const replyError = document.getElementById('replyError');

function updateCounter() {
    const len = replyInput.value.trim().length;
    replyCharCount.textContent = `${len} / ${MIN_REPLY_CHARS} min`;
    replyCharCount.className = len >= MIN_REPLY_CHARS
        ? 'text-xs font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums'
        : 'text-xs font-bold text-verbit-deep/65 dark:text-verbit-soft/75 tabular-nums';
}

replyInput.addEventListener('input', () => {
    replyError.classList.add('hidden');
    updateCounter();
});

document.querySelectorAll('.helper-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
        replyInput.value = (replyInput.value ? replyInput.value + ' ' : '') + chip.dataset.chip;
        replyInput.focus();
        updateCounter();
    });
});

// Composer submit hook (no client-side balance spoofing)
const submitReplyBtn = document.getElementById('submitReplyBtn');
const submitReplyLabel = document.getElementById('submitReplyLabel');

document.getElementById('replyComposerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = replyInput.value.trim();
    const activeThread = window.VERBIT_CHAT_STATE.threads.find(
        (t) => t.id === window.VERBIT_CHAT_STATE.activeThreadId
    );

    if (!activeThread) {
        replyError.textContent = 'Select a partner thread first.';
        replyError.classList.remove('hidden');
        return;
    }
    if (text.length < MIN_REPLY_CHARS) {
        replyError.textContent = `Reply must be at least ${MIN_REPLY_CHARS} characters to qualify for review.`;
        replyError.classList.remove('hidden');
        return;
    }

    submitReplyBtn.disabled = true;
    submitReplyLabel.textContent = 'Submitting...';

    try {
        if (typeof window.onReplySubmit === 'function') {
            await window.onReplySubmit({ threadId: activeThread.id, text });
        }
        activeThread.messages = activeThread.messages || [];
        activeThread.messages.push({ sender: 'user', text, time: 'Just now' });
        activeThread.status = 'in_review';
        replyInput.value = '';
        updateCounter();
        renderChatWorkspace();
    } catch (err) {
        replyError.textContent = err?.message || 'Could not submit reply.';
        replyError.classList.remove('hidden');
    } finally {
        submitReplyBtn.disabled = false;
        submitReplyLabel.textContent = 'Submit Reply';
    }
});

// Payout Pop-Up Toast Feed
function pushPayoutToast({ user, amountUsd, wallet }) {
    if (!window.VERBIT_CHAT_STATE.alertsEnabled || !user || !amountUsd) return;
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
    const queue = window.VERBIT_CHAT_STATE.livePayoutFeed;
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
    window.VERBIT_CHAT_STATE.alertsEnabled = !window.VERBIT_CHAT_STATE.alertsEnabled;
    feedStatusLabel.textContent = window.VERBIT_CHAT_STATE.alertsEnabled ? 'Alerts On' : 'Alerts Off';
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
renderChatWorkspace();
setInterval(consumePayoutQueue, 1200);
