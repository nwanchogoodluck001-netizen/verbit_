
    const USD_TO_NGN_RATE = 1000;
    const SNAP_REWARD_USD = 2;
    const MAX_FILE_BYTES = 5 * 1024 * 1024;
    const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

    // Live-ready state container (no hardcoded demo numbers or sample rows)
    window.VERBIT_SNAPS_STATE = {
        user: {
        name: 'Guzy',
    synced: false,
            },
    summary: {
        totalEarnedUsd: 0,
    pendingCount: 0,
    totalUploaded: 0,
            },
    snaps: [],          // {id, thumbUrl, caption, status: 'approved'|'pending', rewardUsd, date }
    livePayoutFeed: [], // {user, amountUsd, wallet}
    alertsEnabled: true,
        };

    let activeFilter = 'all';
    let selectedFile = null;
    let previewObjectUrl = null;

    function formatUSD(value) {
            return new Intl.NumberFormat('en-US', {
        style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
            }).format(Number(value) || 0);
        }

    function usdToNgn(usdValue) {
            return '₦' + new Intl.NumberFormat('en-NG', {
        maximumFractionDigits: 0,
            }).format((Number(usdValue) || 0) * USD_TO_NGN_RATE);
        }

    function getTimeGreeting() {
            const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
        }

    function escapeHtml(str) {
            return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
        }

function renderSnapsPage(nextState = {}) {
    if (nextState.user) Object.assign(window.VERBIT_SNAPS_STATE.user, nextState.user);
    if (nextState.summary) Object.assign(window.VERBIT_SNAPS_STATE.summary, nextState.summary);
    if (Array.isArray(nextState.snaps)) window.VERBIT_SNAPS_STATE.snaps = nextState.snaps;

    const { user, summary, snaps } = window.VERBIT_SNAPS_STATE;
    const displayName = (user.name || 'Guzy').trim();

    document.getElementById('headerUsername').textContent = displayName;
    document.getElementById('userAvatarInitials').textContent = displayName.charAt(0).toUpperCase() || 'V';
    document.getElementById('greetingHeading').textContent = `${getTimeGreeting()}, ${displayName}`;
    document.getElementById('syncStatusText').textContent = user.synced ? 'Live account synced' : 'Awaiting live sync';

    const derivedApproved = snaps.filter((s) => s.status === 'approved').length;
    const derivedPending = snaps.filter((s) => s.status === 'pending').length;

    const totalEarnedUsd = summary.totalEarnedUsd ?? (derivedApproved * SNAP_REWARD_USD);
    const pendingCount = summary.pendingCount ?? derivedPending;
    const totalUploaded = summary.totalUploaded ?? snaps.length;
    const pendingEstUsd = pendingCount * SNAP_REWARD_USD;

    document.getElementById('totalSnapEarningUsd').textContent = formatUSD(totalEarnedUsd);
    document.getElementById('totalSnapEarningNgn').textContent = usdToNgn(totalEarnedUsd);
    document.getElementById('pendingSnapCount').textContent = String(pendingCount);
    document.getElementById('pendingSnapBadge').textContent = `${pendingCount} Pending`;
    document.getElementById('pendingSnapValue').textContent = `${formatUSD(pendingEstUsd)} • ${usdToNgn(pendingEstUsd)} est.`;
    document.getElementById('totalUploadedSnap').textContent = String(totalUploaded);

    const filtered = snaps.filter((item) => activeFilter === 'all' || item.status === activeFilter);
    const tbody = document.getElementById('snapsTableBody');
    const emptyState = document.getElementById('snapsEmptyState');
    const emptyTitle = document.getElementById('snapsEmptyTitle');

    if (!filtered.length) {
        tbody.innerHTML = '';
        emptyTitle.textContent = activeFilter === 'all'
            ? 'No snap submissions yet'
            : `No ${activeFilter} snaps found`;
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    tbody.innerHTML = filtered.map((snap) => {
        const isApproved = snap.status === 'approved';
        const reward = snap.rewardUsd ?? (isApproved ? SNAP_REWARD_USD : 0);
        const pillClass = isApproved
            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
            : 'bg-verbit-tint text-verbit-primary dark:bg-verbit-darkBorder dark:text-verbit-soft';
        const statusLabel = isApproved ? 'Approved' : 'Pending';
        const thumb = snap.thumbUrl
            ? `<img src="${escapeHtml(snap.thumbUrl)}" alt="Snap thumbnail" class="w-10 h-10 rounded-xl object-cover border border-verbit-soft/60 shrink-0" />`
            : `<div class="w-10 h-10 rounded-xl bg-verbit-tint dark:bg-verbit-darkBorder text-verbit-primary flex items-center justify-center shrink-0"><i data-lucide="image" class="w-4 h-4"></i></div>`;

        return `
          <tr class="hover:bg-verbit-tint/50 dark:hover:bg-verbit-darkBorder/30 transition-colors">
            <td class="py-4 px-6">
              <div class="flex items-center gap-3">
                ${thumb}
                <span class="font-extrabold tabular-nums">${escapeHtml(snap.id || 'SNAP')}</span>
              </div>
            </td>
            <td class="py-4 px-4 text-verbit-deep/80 dark:text-verbit-soft max-w-xs truncate">${escapeHtml(snap.caption || '—')}</td>
            <td class="py-4 px-4 tabular-nums font-extrabold">${formatUSD(reward)}</td>
            <td class="py-4 px-4 tabular-nums text-verbit-primary font-extrabold">${usdToNgn(reward)}</td>
            <td class="py-4 px-4">
              <span class="inline-flex px-3 py-1 rounded-full text-xs font-extrabold ${pillClass}">${statusLabel}</span>
            </td>
            <td class="py-4 px-6 text-right text-xs font-bold text-verbit-deep/70 dark:text-verbit-soft/75">${escapeHtml(snap.date || '')}</td>
          </tr>
        `;
    }).join('');

    lucide.createIcons();
}

window.renderSnapsPage = renderSnapsPage;

// Filter tabs
document.querySelectorAll('.filter-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter;
        document.querySelectorAll('.filter-tab').forEach((tab) => {
            const isActive = tab.dataset.filter === activeFilter;
            tab.className = isActive
                ? 'filter-tab px-4 py-1.5 rounded-full text-xs font-extrabold bg-verbit-primary text-white transition-colors'
                : 'filter-tab px-4 py-1.5 rounded-full text-xs font-extrabold text-verbit-deep dark:text-verbit-soft hover:text-verbit-primary transition-colors';
        });
        renderSnapsPage();
    });
});

// File selection & validation
const snapFileInput = document.getElementById('snapFileInput');
const dropzoneLabel = document.getElementById('dropzoneLabel');
const dropzoneEmpty = document.getElementById('dropzoneEmpty');
const dropzonePreview = document.getElementById('dropzonePreview');
const previewImg = document.getElementById('previewImg');
const previewMeta = document.getElementById('previewMeta');
const snapFileError = document.getElementById('snapFileError');
const uploadFeedback = document.getElementById('uploadFeedback');

function showFileError(msg) {
    snapFileError.textContent = msg;
    snapFileError.classList.remove('hidden');
}

function clearFileError() {
    snapFileError.textContent = '';
    snapFileError.classList.add('hidden');
}

function setFeedback(message, isError = false) {
    uploadFeedback.textContent = message;
    uploadFeedback.className = `rounded-2xl px-4 py-3 text-xs font-extrabold ${isError
        ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300'
        : 'bg-verbit-tint text-verbit-deep dark:bg-verbit-darkBorder dark:text-verbit-soft'
        }`;
    uploadFeedback.classList.remove('hidden');
}

function handleFile(file) {
    clearFileError();
    uploadFeedback.classList.add('hidden');

    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
        selectedFile = null;
        showFileError('Unsupported format. Upload a JPG, PNG, or WEBP image.');
        return;
    }
    if (file.size > MAX_FILE_BYTES) {
        selectedFile = null;
        showFileError('File exceeds the 5MB limit.');
        return;
    }

    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = URL.createObjectURL(file);
    selectedFile = file;

    previewImg.src = previewObjectUrl;
    const sizeKb = (file.size / 1024).toFixed(0);
    previewMeta.textContent = `${file.name} (${sizeKb} KB)`;
    dropzoneEmpty.classList.add('hidden');
    dropzonePreview.classList.remove('hidden');
    dropzonePreview.classList.add('flex');
}

snapFileInput.addEventListener('change', (e) => handleFile(e.target.files?.[0]));

dropzoneLabel.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzoneLabel.classList.add('border-verbit-primary');
});
dropzoneLabel.addEventListener('dragleave', () => {
    dropzoneLabel.classList.remove('border-verbit-primary');
});
dropzoneLabel.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzoneLabel.classList.remove('border-verbit-primary');
    handleFile(e.dataTransfer?.files?.[0]);
});

document.getElementById('clearFileBtn').addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    selectedFile = null;
    snapFileInput.value = '';
    if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
        previewObjectUrl = null;
    }
    dropzonePreview.classList.add('hidden');
    dropzonePreview.classList.remove('flex');
    dropzoneEmpty.classList.remove('hidden');
    clearFileError();
});

// Caption counter
const snapCaption = document.getElementById('snapCaption');
const captionCounter = document.getElementById('captionCounter');
snapCaption.addEventListener('input', () => {
    captionCounter.textContent = `${snapCaption.value.length} / 120`;
});

// Submit hook (wire window.onSnapSubmit to Firebase Storage + Firestore)
const snapUploadForm = document.getElementById('snapUploadForm');
const submitSnapBtn = document.getElementById('submitSnapBtn');
const submitSnapLabel = document.getElementById('submitSnapLabel');

snapUploadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFileError();

    if (!selectedFile) {
        showFileError('Please select a snap image before submitting.');
        return;
    }

    const caption = snapCaption.value.trim();
    submitSnapBtn.disabled = true;
    submitSnapLabel.textContent = 'Uploading...';

    try {
        if (typeof window.onSnapSubmit === 'function') {
            await window.onSnapSubmit({ file: selectedFile, caption, rewardUsd: SNAP_REWARD_USD });
            setFeedback('Snap submitted for review. Status will update once synced.');
        } else {
            setFeedback('Snap validated. Connect window.onSnapSubmit to your backend to persist submissions.');
        }
    } catch (err) {
        setFeedback(err?.message || 'Upload failed. Please try again.', true);
    } finally {
        submitSnapBtn.disabled = false;
        submitSnapLabel.textContent = 'Submit Snap for Review';
    }
});

// Payout Pop-Up Toast Feed
function pushPayoutToast({ user, amountUsd, wallet }) {
    if (!window.VERBIT_SNAPS_STATE.alertsEnabled || !user || !amountUsd) return;

    const host = document.getElementById('payoutToastHost');
    const toast = document.createElement('div');
    const walletText = wallet ? ` from ${escapeHtml(wallet)}` : '';

    toast.className = 'toast-enter pointer-events-auto rounded-2xl bg-verbit-deep text-white border border-verbit-soft/40 px-4 py-3.5 shadow-2xl flex items-center gap-3';
    toast.innerHTML = `
        <div class="w-9 h-9 rounded-xl bg-verbit-primary flex items-center justify-center shrink-0">
          <i data-lucide="arrow-up-right" class="w-4 h-4 text-white"></i>
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-extrabold leading-snug truncate">
            ${escapeHtml(user)} withdrew ${formatUSD(amountUsd)}${walletText}
          </p>
          <p class="text-[11px] font-bold text-verbit-soft tabular-nums">
            ${usdToNgn(amountUsd)} • Live Payout
          </p>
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

    while (host.children.length > 3) {
        host.lastElementChild.remove();
    }
}

window.pushPayoutToast = pushPayoutToast;

function consumePayoutQueue() {
    const queue = window.VERBIT_SNAPS_STATE.livePayoutFeed;
    if (!Array.isArray(queue) || !queue.length) return;
    while (queue.length) pushPayoutToast(queue.shift());
}

// Theme Toggle
const root = document.documentElement;
const themeBtn = document.getElementById('themeToggleBtn');
const themeIcon = document.getElementById('themeIcon');

function applyTheme(mode) {
    const isDark = mode === 'dark';
    root.classList.toggle('dark', isDark);
    localStorage.setItem('verbit_theme', isDark ? 'dark' : 'light');
    themeIcon.setAttribute('data-lucide', isDark ? 'sun' : 'moon');
    lucide.createIcons();
}

applyTheme(localStorage.getItem('verbit_theme') || 'light');
themeBtn.addEventListener('click', () => {
    applyTheme(root.classList.contains('dark') ? 'light' : 'dark');
});

// Alerts Toggle
const feedToggleBtn = document.getElementById('feedToggleBtn');
const feedStatusLabel = document.getElementById('feedStatusLabel');
feedToggleBtn.addEventListener('click', () => {
    window.VERBIT_SNAPS_STATE.alertsEnabled = !window.VERBIT_SNAPS_STATE.alertsEnabled;
    feedStatusLabel.textContent = window.VERBIT_SNAPS_STATE.alertsEnabled ? 'Alerts On' : 'Alerts Off';
});

// Mobile Drawer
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

// Initial render
lucide.createIcons();
renderSnapsPage();
setInterval(consumePayoutQueue, 1200);
