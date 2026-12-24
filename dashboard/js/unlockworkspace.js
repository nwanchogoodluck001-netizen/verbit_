
    const USD_TO_NGN_RATE = 1000;
    const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

    // Bind live account details & fee from backend/Firestore via window.renderUnlockPage(...)
    window.VERBIT_UNLOCK_STATE = {
        feeUsd: null,
    feeNgn: null,
    bank: {
        accountNumber: '',
    accountName: '',
    bankName: '',
            },
        };

    function renderUnlockPage(nextState = { }) {
            const state = window.VERBIT_UNLOCK_STATE;
    if (nextState.feeUsd !== undefined) state.feeUsd = nextState.feeUsd;
    if (nextState.feeNgn !== undefined) state.feeNgn = nextState.feeNgn;
    if (nextState.bank) Object.assign(state.bank, nextState.bank);

    const ngn = state.feeNgn ?? (state.feeUsd ? state.feeUsd * USD_TO_NGN_RATE : null);
    document.getElementById('feeAmountDisplay').textContent = ngn !== null
    ? '₦' + new Intl.NumberFormat('en-NG', {maximumFractionDigits: 0 }).format(ngn)
    : '—';
    document.getElementById('feeUsdDisplay').textContent = state.feeUsd !== null
    ? `$${Number(state.feeUsd).toFixed(2)} USD • $1 = ₦1,000`
    : 'Awaiting live sync';

    document.getElementById('bankAccountNumber').textContent = state.bank.accountNumber || 'Not configured yet';
    document.getElementById('bankAccountName').textContent = state.bank.accountName || 'Not configured yet';
    document.getElementById('bankName').textContent = state.bank.bankName || 'Not configured yet';
        }
    window.renderUnlockPage = renderUnlockPage;

    // Copy buttons
    const copyToast = document.getElementById('copyToast');
    let toastTimer = null;
    function showToast(msg) {
        copyToast.textContent = msg;
    copyToast.classList.remove('hidden');
    clearTimeout(toastTimer);
            toastTimer = setTimeout(() => copyToast.classList.add('hidden'), 2200);
        }

        document.querySelectorAll('.copy-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const text = document.getElementById(btn.dataset.copyTarget).textContent.trim();
            if (!text || text === '—' || text === 'Not configured yet') {
                showToast('Account detail not available yet');
                return;
            }
            try {
                await navigator.clipboard.writeText(text);
                showToast(`Copied: ${text}`);
            } catch {
                showToast('Copy failed — select and copy manually');
            }
        });
        });

    // Receipt upload preview
    const receiptInput = document.getElementById('receiptInput');
    const receiptEmpty = document.getElementById('receiptEmpty');
    const receiptSelected = document.getElementById('receiptSelected');
    const receiptFileName = document.getElementById('receiptFileName');
    const receiptError = document.getElementById('receiptError');
    let selectedReceipt = null;

        receiptInput.addEventListener('change', (e) => {
        receiptError.classList.add('hidden');
    const file = e.target.files?.[0];
    if (!file) return;
            if (file.size > MAX_RECEIPT_BYTES) {
        selectedReceipt = null;
    receiptError.textContent = 'File exceeds the 5MB limit.';
    receiptError.classList.remove('hidden');
    return;
            }
    selectedReceipt = file;
    receiptFileName.textContent = file.name;
    receiptEmpty.classList.add('hidden');
    receiptSelected.classList.remove('hidden');
    receiptSelected.classList.add('flex');
        });

    // Form validation & submit hook
    const unlockSuccessModal = document.getElementById('unlockSuccessModal');
        document.getElementById('unlockForm').addEventListener('submit', async (e) => {
        e.preventDefault();
    const senderName = document.getElementById('senderNameInput').value.trim();
    const senderBank = document.getElementById('senderBankInput').value.trim();
    const confirmed = document.getElementById('confirmNoOpay').checked;

    const errName = document.getElementById('senderNameError');
    const errBank = document.getElementById('senderBankError');
    const errConfirm = document.getElementById('confirmError');
            [errName, errBank, receiptError, errConfirm].forEach((el) => el.classList.add('hidden'));

    let valid = true;
    if (senderName.length < 3) {
        errName.textContent = 'Enter the sender account name.';
    errName.classList.remove('hidden');
    valid = false;
            }
    if (!senderBank) {
        errBank.textContent = 'Enter the bank name you transferred from.';
    errBank.classList.remove('hidden');
    valid = false;
            } else if (/opay/i.test(senderBank)) {
        errBank.textContent = 'OPay transfers are not accepted. Please use another bank.';
    errBank.classList.remove('hidden');
    valid = false;
            }
    if (!selectedReceipt) {
        receiptError.textContent = 'Please upload your transfer receipt screenshot.';
    receiptError.classList.remove('hidden');
    valid = false;
            }
    if (!confirmed) {
        errConfirm.textContent = 'Please confirm you did not use OPay.';
    errConfirm.classList.remove('hidden');
    valid = false;
            }
    if (!valid) return;

    const btn = document.getElementById('submitProofBtn');
    const label = document.getElementById('submitProofLabel');
    btn.disabled = true;
    label.textContent = 'Submitting...';

    try {
                if (typeof window.onUnlockProofSubmit === 'function') {
        await window.onUnlockProofSubmit({ senderName, senderBank, receiptFile: selectedReceipt });
                }
    unlockSuccessModal.classList.remove('hidden');
    e.target.reset();
    selectedReceipt = null;
    receiptSelected.classList.add('hidden');
    receiptSelected.classList.remove('flex');
    receiptEmpty.classList.remove('hidden');
            } catch (err) {
        errConfirm.textContent = err?.message || 'Submission failed. Please try again.';
    errConfirm.classList.remove('hidden');
            } finally {
        btn.disabled = false;
    label.textContent = 'I Have Paid — Unlock Workspace';
            }
        });

        document.getElementById('unlockModalOkBtn').addEventListener('click', () => {
        unlockSuccessModal.classList.add('hidden');
        });

    // Theme Toggle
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

    lucide.createIcons();
    renderUnlockPage();
