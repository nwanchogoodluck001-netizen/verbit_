
    (function () {
        const modal = document.getElementById('withdrawalSuccessModal');
    const msgEl = document.getElementById('withdrawalModalMessage');
    const metaEl = document.getElementById('withdrawalModalMeta');
    const okBtn = document.getElementById('withdrawalModalOkBtn');
    let lastFocused = null;

    const WALLET_LABELS = {
        snaps: 'Snap Payout',
    reply_partner: 'Reply Partner Payout',
    remote: 'Remote Job Payout',
        };

    function formatUsdAmount(value) {
            return new Intl.NumberFormat('en-US', {
        style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
            }).format(Number(value) || 0);
        }

    function formatNgnAmount(usdValue) {
            const rate = typeof USD_TO_NGN_RATE === 'number' ? USD_TO_NGN_RATE : 1000;
    return '₦' + new Intl.NumberFormat('en-NG', {maximumFractionDigits: 0 }).format((Number(usdValue) || 0) * rate);
        }

    window.openWithdrawalSuccessModal = function ({amountUsd, wallet, status = 'Pending Review'} = { }) {
        lastFocused = document.activeElement;
    const formattedUsd = formatUsdAmount(amountUsd);
    const formattedNgn = formatNgnAmount(amountUsd);
    const walletLabel = WALLET_LABELS[wallet] || wallet || 'Wallet';

    msgEl.textContent = `You have successfully placed a withdrawal of ${formattedUsd}`;
    metaEl.textContent = `${formattedNgn} • ${walletLabel} • ${status}`;

    modal.classList.remove('hidden');
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
            }
    okBtn.focus();
        };

    function closeWithdrawalSuccessModal() {
        modal.classList.add('hidden');
    if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
            }
        }

    okBtn.addEventListener('click', closeWithdrawalSuccessModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeWithdrawalSuccessModal();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
        closeWithdrawalSuccessModal();
            }
        });
    })();
