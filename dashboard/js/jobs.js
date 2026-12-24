    let activeCategory = 'All Tasks';
    let modalJobId = null;

    // Demo jobs seeded for preview & interaction
    let demoJobs = [
    {
        id: 'JOB-101',
    initials: 'JV',
    client: 'Jordan Vincent',
    hoursLeft: '48h remaining',
    category: 'Research',
    title: 'High retention short form ad script audit on VERBIT',
    description: 'Review mobile ad hooks and summarize retention angles directly from your phone.',
    payoutUsd: 10,
    status: 'open', // open | applied | pending | approved
            },
    {
        id: 'JOB-102',
    initials: 'VA',
    client: 'VANCE Studio',
    hoursLeft: '72h remaining',
    category: 'Graphic Design',
    title: 'VERBIT Creator Badge & Story Concept',
    description: 'Draft a clean mobile story layout concept with clear color hierarchy for campaign testing.',
    payoutUsd: 30,
    status: 'open',
            },
    {
        id: 'JOB-103',
    initials: 'MS',
    client: 'Michael Sterling',
    hoursLeft: '24h remaining',
    category: 'Write Script',
    title: 'Explainer Video Script for Mobile Wallet Onboarding',
    description: 'Write a 60-second conversational script guiding new users through phone & data setup.',
    payoutUsd: 20,
    status: 'pending',
            },
    {
        id: 'JOB-104',
    initials: 'SJ',
    client: 'Sarah Jenkins',
    hoursLeft: '48h remaining',
    category: 'Research',
    title: 'Competitive Snapshot: Mobile Micro-Task Apps',
    description: 'Compare onboarding flows and payout clarity across three remote task platforms.',
    payoutUsd: 20,
    status: 'approved',
            },
    {
        id: 'JOB-105',
    initials: 'JS',
    client: 'Jone Smith',
    hoursLeft: '36h remaining',
    category: 'Graphic Design',
    title: 'Promo Thumbnail Variant Set for Remote Sprint',
    description: 'Propose two bold mobile-first thumbnail concepts with high-contrast callouts.',
    payoutUsd: 10,
    status: 'approved',
            },
    {
        id: 'JOB-106',
    initials: 'DK',
    client: 'Devon Kalu',
    hoursLeft: '60h remaining',
    category: 'Write Script',
    title: 'FAQ Reply Templates for Remote Applicants',
    description: 'Draft concise, friendly responses covering data usage and payout timelines.',
    payoutUsd: 30,
    status: 'open',
            },
    ];

    const generatedPool = [
    {client: 'Clara Ade', initials: 'CA', category: 'Research', title: 'Mobile Checkout Friction Check', description: 'Test three mobile screens and log layout notes.', payoutUsd: 20, hoursLeft: '30h remaining' },
    {client: 'Tunde Bello', initials: 'TB', category: 'Graphic Design', title: 'Vault Banner Concept Mock', description: 'Outline a crisp purple-and-white daily vault card.', payoutUsd: 30, hoursLeft: '54h remaining' },
    {client: 'Nadia Cole', initials: 'NC', category: 'Write Script', title: 'TikTok Hook Pack (5 Angles)', description: 'Write five punchy opening lines for phone-only earners.', payoutUsd: 10, hoursLeft: '18h remaining' },
    ];
    let generatedCounter = 0;

    function formatUSD(v) {
            return new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(v);
        }

    function getGreeting() {
            const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
        }

    function pushToast(message) {
            const host = document.getElementById('toastHost');
    const el = document.createElement('div');
    el.className = 'toast-enter pointer-events-auto rounded-2xl bg-verbit-deep text-white border border-verbit-soft/40 px-4 py-3 shadow-xl text-xs font-extrabold';
    el.textContent = message;
    host.prepend(el);
            setTimeout(() => el.remove(), 3500);
        }

    function renderMetricsAndJobs() {
            const pendingJobs = demoJobs.filter((j) => j.status === 'pending');
            const approvedJobs = demoJobs.filter((j) => j.status === 'approved');

            const pendingUsd = pendingJobs.reduce((acc, j) => acc + j.payoutUsd, 0);
            const revenueUsd = approvedJobs.reduce((acc, j) => acc + j.payoutUsd, 0);

    document.getElementById('generatedJobCount').textContent = String(demoJobs.length);
    document.getElementById('pendingJobCount').textContent = String(pendingJobs.length);
    document.getElementById('pendingBadge').textContent = `${pendingJobs.length} Pending`;
    document.getElementById('pendingRevenueEst').textContent = `${formatUSD(pendingUsd)} in review`;
    document.getElementById('totalRevenueUsd').textContent = formatUSD(revenueUsd);

            const visible = demoJobs.filter((j) => activeCategory === 'All Tasks' || j.category === activeCategory);
    const grid = document.getElementById('jobsGrid');

            grid.innerHTML = visible.map((job) => {
                const isApplied = job.status === 'applied';
    const isPending = job.status === 'pending';
    const isApproved = job.status === 'approved';

    const statusBadge = isApproved
    ? `<span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[11px] font-extrabold">Paid</span>`
    : isPending
    ? `<span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[11px] font-extrabold">In Review</span>`
    : isApplied
    ? `<span class="px-2.5 py-1 rounded-full bg-verbit-tint text-verbit-primary dark:bg-verbit-darkBorder dark:text-verbit-soft text-[11px] font-extrabold">Applied</span>`
    : `<span class="px-2.5 py-1 rounded-full bg-verbit-tint text-verbit-deep dark:bg-verbit-darkBorder dark:text-verbit-soft text-[11px] font-extrabold">${job.hoursLeft}</span>`;

    return `
    <article class="rounded-3xl bg-verbit-white dark:bg-verbit-darkCard border border-verbit-soft/70 dark:border-verbit-darkBorder p-6 shadow-sm hover:border-verbit-primary transition-all flex flex-col justify-between gap-5">
        <div>
            <div class="flex items-start justify-between gap-3 mb-4">
                <div class="flex items-center gap-3">
                    <div class="w-11 h-11 rounded-2xl bg-verbit-tint dark:bg-verbit-darkBorder text-verbit-primary font-extrabold text-sm flex items-center justify-center shrink-0">
                        ${job.initials}
                    </div>
                    <div>
                        <div class="flex items-center gap-1.5 text-sm font-extrabold">
                            <span>${job.client}</span>
                            <i data-lucide="badge-check" class="w-4 h-4 text-verbit-primary"></i>
                        </div>
                        <p class="text-[11px] font-bold text-verbit-deep/60 dark:text-verbit-soft/70">Verified Client</p>
                    </div>
                </div>
                ${statusBadge}
            </div>

            <div class="flex flex-wrap items-center gap-2 mb-3.5">
                <span class="px-3 py-1 rounded-full bg-verbit-tint dark:bg-verbit-darkBorder text-verbit-deep dark:text-verbit-soft text-[11px] font-extrabold">
                    ${job.category}
                </span>
                <span class="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-verbit-primary/10 text-verbit-primary text-[11px] font-extrabold">
                    <i data-lucide="smartphone" class="w-3 h-3"></i>
                    earn with your phone and data
                </span>
            </div>

            <h3 class="text-base sm:text-lg font-extrabold leading-snug mb-2">${job.title}</h3>
            <p class="text-xs sm:text-sm font-semibold text-verbit-deep/70 dark:text-verbit-soft/75 leading-relaxed">
                ${job.description}
            </p>
        </div>

        <div class="pt-4 border-t border-verbit-soft/40 dark:border-verbit-darkBorder flex items-center justify-between gap-3">
            <div>
                <p class="text-[10px] font-extrabold uppercase tracking-wider text-verbit-deep/60 dark:text-verbit-soft/70">Payout</p>
                <p class="text-xl font-extrabold text-verbit-primary tabular-nums leading-tight">${formatUSD(job.payoutUsd)}</p>
            </div>

            <div class="flex items-center gap-2">
                <button
                    type="button"
                    onclick="applyJob('${job.id}')"
                    ${isApplied || isPending || isApproved ? 'disabled' : ''}
                    class="px-3.5 py-2.5 rounded-xl border border-verbit-soft/80 dark:border-verbit-darkBorder text-xs font-extrabold hover:border-verbit-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    ${isApplied ? 'Applied' : 'Apply'}
                </button>
                <button
                    type="button"
                    onclick="openSubmitModal('${job.id}')"
                    ${isPending || isApproved ? 'disabled' : ''}
                    class="px-4 py-2.5 rounded-xl bg-verbit-primary text-white text-xs font-extrabold hover:bg-verbit-deep disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                    ${isApproved ? 'Paid' : isPending ? 'Pending' : 'Submit Job'}
                </button>
            </div>
        </div>
    </article>
    `;
            }).join('');

    lucide.createIcons();
        }

    function applyJob(id) {
            const job = demoJobs.find((j) => j.id === id);
    if (!job) return;
    job.status = 'applied';
    pushToast(`Applied to ${job.id} (${formatUSD(job.payoutUsd)})`);
    renderMetricsAndJobs();
        }

    function openSubmitModal(id) {
            const job = demoJobs.find((j) => j.id === id);
    if (!job) return;
    modalJobId = id;
    document.getElementById('modalJobTitle').textContent = job.title;
    document.getElementById('modalJobMeta').textContent = `${job.client} • Payout: ${formatUSD(job.payoutUsd)}`;
    document.getElementById('deliverableInput').value = '';
    document.getElementById('submitModal').classList.remove('hidden');
        }

    function closeSubmitModal() {
        modalJobId = null;
    document.getElementById('submitModal').classList.add('hidden');
        }

    document.getElementById('closeSubmitModal').addEventListener('click', closeSubmitModal);
    document.getElementById('cancelSubmitBtn').addEventListener('click', closeSubmitModal);

        document.getElementById('confirmSubmitBtn').addEventListener('click', () => {
            const job = demoJobs.find((j) => j.id === modalJobId);
    if (!job) return;
    job.status = 'pending';
    pushToast(`Submitted ${job.id} — moved to Pending review`);
    closeSubmitModal();
    renderMetricsAndJobs();
        });

        // Generate Demo Job
        document.getElementById('generateJobBtn').addEventListener('click', () => {
            const template = generatedPool[generatedCounter % generatedPool.length];
    generatedCounter += 1;
    const newJob = {
        ...template,
        id: `JOB-${200 + generatedCounter}`,
    status: 'open',
            };
    demoJobs = [newJob, ...demoJobs];
    pushToast(`Generated ${newJob.id} (${formatUSD(newJob.payoutUsd)})`);
    renderMetricsAndJobs();
        });

        // Category Filter Tabs
        document.querySelectorAll('.cat-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
            activeCategory = btn.dataset.category;
            document.querySelectorAll('.cat-tab').forEach((tab) => {
                const active = tab.dataset.category === activeCategory;
                tab.className = active
                    ? 'cat-tab px-4 py-2 rounded-full text-xs font-extrabold bg-verbit-primary text-white shadow-sm whitespace-nowrap'
                    : 'cat-tab px-4 py-2 rounded-full text-xs font-extrabold bg-verbit-white dark:bg-verbit-darkCard text-verbit-deep dark:text-verbit-soft border border-verbit-soft/60 dark:border-verbit-darkBorder hover:border-verbit-primary whitespace-nowrap';
            });
            renderMetricsAndJobs();
        });
        });

    // Theme toggle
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

    document.getElementById('greetingHeading').textContent = `${getGreeting()}, Guzy`;
    renderMetricsAndJobs();
