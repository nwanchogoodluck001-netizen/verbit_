
        // Live-ready state container (no hardcoded demo rows)
        window.VERBIT_ADMIN_STATE = {
            synced: false,
            activeSection: 'overview',
            kpis: {
                totalUsers: 0,
                unlockedUsers: 0,
                totalRevenueUsd: 0,
            },
            gateway: {
                bankName: '',
                accountNumber: '',
                accountName: '',
                amountUsd: '',
                warningText: '',
            },
            rates: {
                mysteryBoxUsd: 5,
                snapRewardUsd: 2,
                minWithdrawUsd: 5,
                jobTiers: '10, 20, 30',
            },
            payments: [],      // { id, userName, amountUsd, bank, senderName, receiptUrl, date, status }
            jobs: [],          // { id, title, client, category, delivery, rewardUsd, instructions }
            applications: [],  // { id, user, jobTitle, submission, rewardUsd, status }
            snaps: [],         // { id, user, imageUrl, caption, date, status, rewardUsd }
            replies: [],       // { id, user, partner, replyText, status, rewardUsd }
            withdrawals: [],   // { id, user, wallet, amountUsd, bank, accountNumber, accountName, status }
            auditLog: [],      // { time, actor, action, target }
        };

        const SECTION_TITLES = {
            overview: 'Admin Overview & Gateway',
            payments: 'Payment Verification',
            jobs: 'Remote Job Management',
            applications: 'Job Applications',
            snaps: 'VERBIT Snaps Review',
            replies: 'Reply Partner Management',
            withdrawals: 'Withdrawal Approvals',
            settings: 'Settings & Security',
        };

        let paymentQuery = '';
        let withdrawalFilter = 'all';
        let pendingConfirmFn = null;

        function fmtUsd(v) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(Number(v) || 0);
        }
        function esc(v) {
            return String(v ?? '').replace(/[&<>"']/g, (m) => ({
                '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
            }[m]));
        }
        function showBanner(msg) {
            document.getElementById('adminBannerText').textContent = msg;
            document.getElementById('adminBanner').classList.remove('hidden');
        }
        function appendAudit(action, target) {
            window.VERBIT_ADMIN_STATE.auditLog.unshift({
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                actor: 'Admin',
                action,
                target,
            });
        }
        function openConfirm(title, text, onProceed) {
            document.getElementById('confirmModalTitle').textContent = title;
            document.getElementById('confirmModalText').textContent = text;
            pendingConfirmFn = onProceed;
            document.getElementById('confirmModal').classList.remove('hidden');
        }

        function setSection(sectionKey) {
            window.VERBIT_ADMIN_STATE.activeSection = sectionKey;
            document.getElementById('activeSectionTitle').textContent = SECTION_TITLES[sectionKey] || 'Admin';

            document.querySelectorAll('[data-panel]').forEach((panel) => {
                panel.classList.toggle('hidden', panel.dataset.panel !== sectionKey);
            });
            document.querySelectorAll('.nav-link').forEach((btn) => {
                const active = btn.dataset.section === sectionKey;
                btn.setAttribute('aria-current', active ? 'page' : 'false');
                btn.className = active
                    ? 'nav-link w-full flex items-center gap-3 px-3.5 py-3 text-sm font-extrabold bg-black text-white text-left'
                    : 'nav-link w-full flex items-center gap-3 px-3.5 py-3 text-sm font-bold text-[#222222] hover:bg-[#F7F7F7] text-left';
            });
            document.querySelectorAll('.mob-nav').forEach((btn) => {
                const active = btn.dataset.section === sectionKey;
                btn.className = active
                    ? 'mob-nav px-3 py-1.5 text-xs font-extrabold bg-black text-white whitespace-nowrap'
                    : 'mob-nav px-3 py-1.5 text-xs font-extrabold border border-[#E5E5E5] whitespace-nowrap';
            });

            closeDrawer();
        }

        function renderAdminPanel(nextState = {}) {
            const s = window.VERBIT_ADMIN_STATE;
            if (nextState.synced !== undefined) s.synced = Boolean(nextState.synced);
            if (nextState.kpis) Object.assign(s.kpis, nextState.kpis);
            if (nextState.gateway) Object.assign(s.gateway, nextState.gateway);
            if (nextState.rates) Object.assign(s.rates, nextState.rates);
            ['payments', 'jobs', 'applications', 'snaps', 'replies', 'withdrawals', 'auditLog'].forEach((k) => {
                if (Array.isArray(nextState[k])) s[k] = nextState[k];
            });

            document.getElementById('adminSyncBadge').textContent = s.synced ? 'Live Synced' : 'Awaiting Sync';

            // Overview KPIs
            const pendingPayments = s.payments.filter((p) => p.status === 'pending').length;
            const pendingWithdrawals = s.withdrawals.filter((w) => w.status === 'pending').length;
            document.getElementById('kpiTotalUsers').textContent = String(s.kpis.totalUsers || 0);
            document.getElementById('kpiUnlockedUsers').textContent = String(s.kpis.unlockedUsers || 0);
            document.getElementById('kpiPendingPayments').textContent = String(pendingPayments);
            document.getElementById('kpiPendingWithdrawals').textContent = String(pendingWithdrawals);
            document.getElementById('kpiTotalRevenue').textContent = fmtUsd(s.kpis.totalRevenueUsd || 0);

            // Gateway inputs
            document.getElementById('gwBankName').value = s.gateway.bankName || '';
            document.getElementById('gwAccountNumber').value = s.gateway.accountNumber || '';
            document.getElementById('gwAccountName').value = s.gateway.accountName || '';
            document.getElementById('gwAmount').value = s.gateway.amountUsd ?? '';
            document.getElementById('gwWarningText').value = s.gateway.warningText || '';

            // Rates inputs
            document.getElementById('rateMysteryUsd').value = s.rates.mysteryBoxUsd ?? 5;
            document.getElementById('rateSnapUsd').value = s.rates.snapRewardUsd ?? 2;
            document.getElementById('rateMinWithdrawUsd').value = s.rates.minWithdrawUsd ?? 5;
            document.getElementById('rateJobTiers').value = s.rates.jobTiers || '10, 20, 30';

            // Payments table
            const pq = paymentQuery.trim().toLowerCase();
            const filteredPayments = s.payments.filter((p) => !pq
                || String(p.userName || '').toLowerCase().includes(pq)
                || String(p.bank || '').toLowerCase().includes(pq));
            document.getElementById('paymentsEmpty').classList.toggle('hidden', filteredPayments.length > 0);
            document.getElementById('paymentsTableBody').innerHTML = filteredPayments.map((p) => `
        <tr>
          <td class="py-3.5 px-4">${esc(p.userName)}</td>
          <td class="py-3.5 px-4 tabular-nums">${fmtUsd(p.amountUsd)}</td>
          <td class="py-3.5 px-4">${esc(p.bank)}</td>
          <td class="py-3.5 px-4">${esc(p.senderName)}</td>
          <td class="py-3.5 px-4">
            <button type="button" onclick="viewReceipt('${esc(p.id)}')" class="px-2.5 py-1 border border-black text-xs font-extrabold hover:bg-black hover:text-white">View</button>
          </td>
          <td class="py-3.5 px-4 text-xs">${esc(p.date)}</td>
          <td class="py-3.5 px-4 uppercase text-xs">${esc(p.status || 'pending')}</td>
          <td class="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
            <button type="button" onclick="reviewPayment('${esc(p.id)}','approved')" class="px-3 py-1 bg-black text-white text-xs font-extrabold">Approve</button>
            <button type="button" onclick="confirmReject('payment','${esc(p.id)}')" class="px-3 py-1 border border-black text-xs font-extrabold">Reject</button>
          </td>
        </tr>
      `).join('');

            // Jobs KPIs & table
            const budget = s.jobs.reduce((sum, j) => sum + (Number(j.rewardUsd) || 0), 0);
            document.getElementById('kpiPublishedJobs').textContent = String(s.jobs.length);
            document.getElementById('kpiContractBudget').textContent = fmtUsd(budget);
            document.getElementById('jobsEmpty').classList.toggle('hidden', s.jobs.length > 0);
            document.getElementById('jobsTableBody').innerHTML = s.jobs.map((j) => `
        <tr>
          <td class="py-3.5 px-4">${esc(j.title)}</td>
          <td class="py-3.5 px-4">${esc(j.client)}</td>
          <td class="py-3.5 px-4">${esc(j.category)}</td>
          <td class="py-3.5 px-4">${esc(j.delivery)}</td>
          <td class="py-3.5 px-4 tabular-nums">${fmtUsd(j.rewardUsd)}</td>
          <td class="py-3.5 px-4 text-right">
            <button type="button" onclick="confirmDeleteJob('${esc(j.id)}')" class="px-3 py-1 border border-black text-xs font-extrabold hover:bg-black hover:text-white">Delete</button>
          </td>
        </tr>
      `).join('');

            // Applications KPIs & table
            document.getElementById('kpiTotalApps').textContent = String(s.applications.length);
            document.getElementById('kpiPendingApps').textContent = String(s.applications.filter((a) => a.status === 'pending').length);
            document.getElementById('kpiApprovedApps').textContent = String(s.applications.filter((a) => a.status === 'approved').length);
            document.getElementById('applicationsEmpty').classList.toggle('hidden', s.applications.length > 0);
            document.getElementById('applicationsTableBody').innerHTML = s.applications.map((a) => `
        <tr>
          <td class="py-3.5 px-4">${esc(a.user)}</td>
          <td class="py-3.5 px-4">${esc(a.jobTitle)}</td>
          <td class="py-3.5 px-4 text-xs truncate max-w-[200px]">${esc(a.submission)}</td>
          <td class="py-3.5 px-4 tabular-nums">${fmtUsd(a.rewardUsd)}</td>
          <td class="py-3.5 px-4 uppercase text-xs">${esc(a.status || 'pending')}</td>
          <td class="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
            <button type="button" onclick="reviewApplication('${esc(a.id)}','approved')" class="px-3 py-1 bg-black text-white text-xs font-extrabold">Approve</button>
            <button type="button" onclick="reviewApplication('${esc(a.id)}','rejected')" class="px-3 py-1 border border-black text-xs font-extrabold">Reject</button>
          </td>
        </tr>
      `).join('');

            // Snaps KPIs & table
            const approvedSnaps = s.snaps.filter((x) => x.status === 'approved');
            const snapTotalUsd = approvedSnaps.reduce((sum, x) => sum + (Number(x.rewardUsd ?? s.rates.snapRewardUsd) || 0), 0);
            document.getElementById('kpiTotalSnaps').textContent = String(s.snaps.length);
            document.getElementById('kpiPendingSnaps').textContent = String(s.snaps.filter((x) => x.status === 'pending').length);
            document.getElementById('kpiApprovedSnaps').textContent = String(approvedSnaps.length);
            document.getElementById('kpiSnapPayoutTotal').textContent = fmtUsd(snapTotalUsd);
            document.getElementById('snapsEmpty').classList.toggle('hidden', s.snaps.length > 0);
            document.getElementById('snapsTableBody').innerHTML = s.snaps.map((x) => `
        <tr>
          <td class="py-3.5 px-4">${esc(x.user)}</td>
          <td class="py-3.5 px-4">
            ${x.imageUrl ? `<img src="${esc(x.imageUrl)}" alt="Snap" class="w-11 h-11 object-cover border border-black" />` : '<span class="text-xs text-[#555555]">No preview</span>'}
          </td>
          <td class="py-3.5 px-4 max-w-xs truncate">${esc(x.caption)}</td>
          <td class="py-3.5 px-4 text-xs">${esc(x.date)}</td>
          <td class="py-3.5 px-4 uppercase text-xs">${esc(x.status || 'pending')}</td>
          <td class="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
            <button type="button" onclick="reviewSnap('${esc(x.id)}','approved')" class="px-3 py-1 bg-black text-white text-xs font-extrabold">Approve</button>
            <button type="button" onclick="reviewSnap('${esc(x.id)}','rejected')" class="px-3 py-1 border border-black text-xs font-extrabold">Reject</button>
          </td>
        </tr>
      `).join('');

            // Replies table
            document.getElementById('repliesEmpty').classList.toggle('hidden', s.replies.length > 0);
            document.getElementById('repliesTableBody').innerHTML = s.replies.map((r) => `
        <tr>
          <td class="py-3.5 px-4">${esc(r.user)}</td>
          <td class="py-3.5 px-4">${esc(r.partner)}</td>
          <td class="py-3.5 px-4 max-w-xs truncate">${esc(r.replyText)}</td>
          <td class="py-3.5 px-4 uppercase text-xs">${esc(r.status || 'pending')}</td>
          <td class="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
            <button type="button" onclick="reviewReply('${esc(r.id)}','approved')" class="px-3 py-1 bg-black text-white text-xs font-extrabold">Approve</button>
            <button type="button" onclick="reviewReply('${esc(r.id)}','rejected')" class="px-3 py-1 border border-black text-xs font-extrabold">Reject</button>
          </td>
        </tr>
      `).join('');

            // Withdrawals KPIs & table
            const wTotal = s.withdrawals.reduce((sum, w) => sum + (Number(w.amountUsd) || 0), 0);
            const filteredW = s.withdrawals.filter((w) => withdrawalFilter === 'all' || w.wallet === withdrawalFilter);
            document.getElementById('kpiTotalWithdrawals').textContent = fmtUsd(wTotal);
            document.getElementById('kpiPendingWithdrawalsCount').textContent = String(s.withdrawals.filter((w) => w.status === 'pending').length);
            document.getElementById('kpiApprovedWithdrawalsCount').textContent = String(s.withdrawals.filter((w) => w.status === 'approved').length);
            document.getElementById('withdrawalsEmpty').classList.toggle('hidden', filteredW.length > 0);
            document.getElementById('withdrawalsTableBody').innerHTML = filteredW.map((w) => `
        <tr>
          <td class="py-3.5 px-4">${esc(w.user)}</td>
          <td class="py-3.5 px-4 uppercase text-xs">${esc(w.wallet)}</td>
          <td class="py-3.5 px-4 tabular-nums">${fmtUsd(w.amountUsd)}</td>
          <td class="py-3.5 px-4">${esc(w.bank)}</td>
          <td class="py-3.5 px-4 tabular-nums">${esc(w.accountNumber)}</td>
          <td class="py-3.5 px-4">${esc(w.accountName)}</td>
          <td class="py-3.5 px-4 uppercase text-xs">${esc(w.status || 'pending')}</td>
          <td class="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
            <button type="button" onclick="reviewWithdrawal('${esc(w.id)}','approved')" class="px-3 py-1 bg-black text-white text-xs font-extrabold">Approve</button>
            <button type="button" onclick="confirmReject('withdrawal','${esc(w.id)}')" class="px-3 py-1 border border-black text-xs font-extrabold">Reject</button>
          </td>
        </tr>
      `).join('');

            // Audit log
            document.getElementById('auditLogEmpty').classList.toggle('hidden', s.auditLog.length > 0);
            document.getElementById('auditLogBody').innerHTML = s.auditLog.map((e) => `
        <tr>
          <td class="py-3 px-4 tabular-nums text-xs">${esc(e.time)}</td>
          <td class="py-3 px-4">${esc(e.actor)}</td>
          <td class="py-3 px-4">${esc(e.action)}</td>
          <td class="py-3 px-4 tabular-nums">${esc(e.target)}</td>
        </tr>
      `).join('');

            lucide.createIcons();
        }
        window.renderAdminPanel = renderAdminPanel;

        // Action handlers with backend hooks
        function viewReceipt(id) {
            const p = window.VERBIT_ADMIN_STATE.payments.find((x) => x.id === id);
            const body = document.getElementById('receiptModalBody');
            if (!p) return;
            body.innerHTML = p.receiptUrl
                ? `<img src="${esc(p.receiptUrl)}" alt="Receipt for ${esc(p.userName)}" class="w-full max-h-96 object-contain border border-[#E5E5E5]" />`
                : `<p>Receipt reference: ${esc(p.id)} (${esc(p.senderName)})</p>`;
            document.getElementById('receiptModal').classList.remove('hidden');
        }

        async function reviewPayment(id, decision) {
            const p = window.VERBIT_ADMIN_STATE.payments.find((x) => x.id === id);
            if (!p) return;
            if (typeof window.onVerifyPayment === 'function') await window.onVerifyPayment({ id, decision });
            p.status = decision;
            if (decision === 'approved') window.VERBIT_ADMIN_STATE.kpis.unlockedUsers += 1;
            appendAudit(`Payment ${decision}`, id);
            showBanner(`Payment ${id} marked ${decision}.`);
            renderAdminPanel();
        }

        async function reviewApplication(id, decision) {
            const a = window.VERBIT_ADMIN_STATE.applications.find((x) => x.id === id);
            if (!a) return;
            if (typeof window.onReviewApplication === 'function') await window.onReviewApplication({ id, decision });
            a.status = decision;
            appendAudit(`Application ${decision}`, id);
            showBanner(`Application ${id} marked ${decision}.`);
            renderAdminPanel();
        }

        async function reviewSnap(id, decision) {
            const x = window.VERBIT_ADMIN_STATE.snaps.find((item) => item.id === id);
            if (!x) return;
            if (typeof window.onReviewSnap === 'function') await window.onReviewSnap({ id, decision });
            x.status = decision;
            appendAudit(`Snap ${decision}`, id);
            showBanner(`Snap ${id} marked ${decision}.`);
            renderAdminPanel();
        }

        async function reviewReply(id, decision) {
            const r = window.VERBIT_ADMIN_STATE.replies.find((item) => item.id === id);
            if (!r) return;
            if (typeof window.onReviewReply === 'function') await window.onReviewReply({ id, decision });
            r.status = decision;
            appendAudit(`Reply ${decision}`, id);
            showBanner(`Reply ${id} marked ${decision}.`);
            renderAdminPanel();
        }

        async function reviewWithdrawal(id, decision) {
            const w = window.VERBIT_ADMIN_STATE.withdrawals.find((item) => item.id === id);
            if (!w) return;
            if (typeof window.onReviewWithdrawal === 'function') await window.onReviewWithdrawal({ id, decision });
            w.status = decision;
            appendAudit(`Withdrawal ${decision}`, id);
            showBanner(`Withdrawal ${id} marked ${decision}.`);
            renderAdminPanel();
        }

        function confirmReject(kind, id) {
            openConfirm(`Reject ${kind} ${id}?`, 'This action will mark the submission as rejected.', () => {
                if (kind === 'payment') reviewPayment(id, 'rejected');
                if (kind === 'withdrawal') reviewWithdrawal(id, 'rejected');
            });
        }

        function confirmDeleteJob(id) {
            openConfirm(`Delete job ${id}?`, 'This removes the job from the remote marketplace.', async () => {
                if (typeof window.onDeleteJob === 'function') await window.onDeleteJob({ id });
                window.VERBIT_ADMIN_STATE.jobs = window.VERBIT_ADMIN_STATE.jobs.filter((j) => j.id !== id);
                appendAudit('Deleted job', id);
                showBanner(`Job ${id} deleted.`);
                renderAdminPanel();
            });
        }

        // Forms
        document.getElementById('gatewayConfigForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const payload = {
                bankName: document.getElementById('gwBankName').value.trim(),
                accountNumber: document.getElementById('gwAccountNumber').value.trim(),
                accountName: document.getElementById('gwAccountName').value.trim(),
                amountUsd: Number(document.getElementById('gwAmount').value) || 0,
                warningText: document.getElementById('gwWarningText').value.trim(),
            };
            if (typeof window.onSaveGatewayConfig === 'function') await window.onSaveGatewayConfig(payload);
            window.VERBIT_ADMIN_STATE.gateway = payload;
            appendAudit('Updated gateway config', payload.bankName || 'Gateway');
            showBanner('Payment gateway configuration saved.');
            renderAdminPanel();
        });

        document.getElementById('publishJobForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const job = {
                id: `JOB-${Date.now().toString().slice(-4)}`,
                client: document.getElementById('jobClient').value.trim(),
                category: document.getElementById('jobCategory').value,
                rewardUsd: Number(document.getElementById('jobReward').value) || 0,
                delivery: document.getElementById('jobDelivery').value.trim(),
                title: document.getElementById('jobTitle').value.trim(),
                instructions: document.getElementById('jobInstructions').value.trim(),
            };
            if (!job.title || !job.client) { showBanner('Enter client name and job title.'); return; }
            if (typeof window.onPublishJob === 'function') await window.onPublishJob(job);
            window.VERBIT_ADMIN_STATE.jobs.unshift(job);
            appendAudit('Published job', job.id);
            e.target.reset();
            showBanner(`Published ${job.id}.`);
            renderAdminPanel();
        });

        document.getElementById('partnerPromptForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const promptObj = {
                id: `RP-${Date.now().toString().slice(-4)}`,
                partner: document.getElementById('rpPartnerName').value.trim(),
                tag: document.getElementById('rpTag').value.trim(),
                rewardUsd: Number(document.getElementById('rpReward').value) || 0,
                tone: document.getElementById('rpTone').value.trim(),
                sla: document.getElementById('rpSla').value.trim(),
                guideline: document.getElementById('rpGuideline').value.trim(),
                message: document.getElementById('rpMessage').value.trim(),
            };
            if (!promptObj.partner || !promptObj.message) { showBanner('Enter partner name and prompt message.'); return; }
            if (typeof window.onSavePartnerPrompt === 'function') await window.onSavePartnerPrompt(promptObj);
            appendAudit('Uploaded partner prompt', promptObj.id);
            e.target.reset();
            showBanner(`Saved partner prompt ${promptObj.id}.`);
            renderAdminPanel();
        });

        document.getElementById('ratesForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const rates = {
                mysteryBoxUsd: Number(document.getElementById('rateMysteryUsd').value) || 0,
                snapRewardUsd: Number(document.getElementById('rateSnapUsd').value) || 0,
                minWithdrawUsd: Number(document.getElementById('rateMinWithdrawUsd').value) || 0,
                jobTiers: document.getElementById('rateJobTiers').value.trim(),
            };
            if (typeof window.onSaveRatesConfig === 'function') await window.onSaveRatesConfig(rates);
            window.VERBIT_ADMIN_STATE.rates = rates;
            appendAudit('Updated earning rates', 'Rates');
            showBanner('Earning rates saved.');
            renderAdminPanel();
        });

        document.getElementById('adminSecurityForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const currentPassword = document.getElementById('secCurrentPass').value;
            const newPassword = document.getElementById('secNewPass').value;
            if (!currentPassword || newPassword.length < 8) { showBanner('Provide current password and an 8+ character new password.'); return; }
            if (typeof window.onChangeAdminPassword === 'function') await window.onChangeAdminPassword({ currentPassword, newPassword });
            appendAudit('Updated admin password', 'Security');
            e.target.reset();
            showBanner('Admin password update submitted.');
            renderAdminPanel();
        });

        document.getElementById('revokeSessionsBtn').addEventListener('click', () => {
            openConfirm('Sign out all sessions?', 'All active admin sessions will be terminated.', async () => {
                if (typeof window.onRevokeAdminSessions === 'function') await window.onRevokeAdminSessions();
                window.location.href = '../auth/login.html';
            });
        });

        // Filters, modals, drawer
        document.querySelectorAll('[data-section]').forEach((btn) => btn.addEventListener('click', () => setSection(btn.dataset.section)));
        document.getElementById('paymentSearch').addEventListener('input', (e) => { paymentQuery = e.target.value; renderAdminPanel(); });
        document.querySelectorAll('.wfilter').forEach((btn) => btn.addEventListener('click', () => {
            withdrawalFilter = btn.dataset.wfilter;
            document.querySelectorAll('.wfilter').forEach((el) => {
                el.className = el.dataset.wfilter === withdrawalFilter
                    ? 'wfilter px-3 py-1.5 text-xs font-extrabold bg-black text-white'
                    : 'wfilter px-3 py-1.5 text-xs font-extrabold border border-[#E5E5E5]';
            });
            renderAdminPanel();
        }));

        document.getElementById('closeBannerBtn').addEventListener('click', () => document.getElementById('adminBanner').classList.add('hidden'));
        document.getElementById('closeReceiptModal').addEventListener('click', () => document.getElementById('receiptModal').classList.add('hidden'));
        document.getElementById('confirmCancelBtn').addEventListener('click', () => { pendingConfirmFn = null; document.getElementById('confirmModal').classList.add('hidden'); });
        document.getElementById('confirmProceedBtn').addEventListener('click', async () => {
            const fn = pendingConfirmFn;
            pendingConfirmFn = null;
            document.getElementById('confirmModal').classList.add('hidden');
            if (fn) await fn();
        });

        const sideNavbar = document.getElementById('sideNavbar');
        const sidebarBackdrop = document.getElementById('sidebarBackdrop');
        const closeDrawer = () => { sideNavbar.classList.add('-translate-x-full'); sidebarBackdrop.classList.add('hidden'); };
        document.getElementById('openDrawerBtn').addEventListener('click', () => { sideNavbar.classList.remove('-translate-x-full'); sidebarBackdrop.classList.remove('hidden'); });
        document.getElementById('closeDrawerBtn').addEventListener('click', closeDrawer);
        sidebarBackdrop.addEventListener('click', closeDrawer);
        document.getElementById('adminLogoutBtn').addEventListener('click', () => { window.location.href = '../auth/login.html'; });

        setSection('overview');
        renderAdminPanel();
 