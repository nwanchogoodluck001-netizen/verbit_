
    lucide.createIcons();
    AOS.init({duration: 800, once: true, offset: 70 });

    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
        mobileMenuBtn.addEventListener('click', () => mobileMenu.classList.toggle('hidden'));
        document.querySelectorAll('.mobile-link').forEach(link => {
        link.addEventListener('click', () => mobileMenu.classList.add('hidden'));
        });

    const slides = document.querySelectorAll('.slide-panel');
    const tabBtns = document.querySelectorAll('.tab-btn');
    const dotsContainer = document.getElementById('slideDots');
    const slideshowContainer = document.getElementById('slideshowContainer');
    let currentSlide = 0;
    let autoPlayTimer;

        slides.forEach((_, i) => {
            const dot = document.createElement('button');
    dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
    dot.className = `h-2 rounded-full transition-all duration-300 ${i === 0 ? 'w-7 bg-verbit-primary' : 'w-2 bg-verbit-soft'}`;
            dot.addEventListener('click', () => goToSlide(i));
    dotsContainer.appendChild(dot);
        });

    function updateSlideshowUI() {
        slides.forEach((slide, i) => slide.classList.toggle('active', i === currentSlide));
            tabBtns.forEach((btn, i) => {
        btn.className = i === currentSlide
            ? 'tab-btn whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold transition-all bg-verbit-primary text-white shadow-sm'
            : 'tab-btn whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold transition-all bg-verbit-white text-verbit-deep border border-verbit-soft';
            });
    const dots = dotsContainer.querySelectorAll('button');
            dots.forEach((dot, i) => {
        dot.className = `h-2 rounded-full transition-all duration-300 ${i === currentSlide ? 'w-7 bg-verbit-primary' : 'w-2 bg-verbit-soft'}`;
            });
        }

    function goToSlide(index) {
        currentSlide = (index + slides.length) % slides.length;
    updateSlideshowUI();
    resetAutoPlay();
        }
    function nextSlide() {goToSlide(currentSlide + 1); }
    function prevSlide() {goToSlide(currentSlide - 1); }
    function startAutoPlay() {
        autoPlayTimer = setInterval(() => {
            currentSlide = (currentSlide + 1) % slides.length;
            updateSlideshowUI();
        }, 5500);
        }
    function resetAutoPlay() {clearInterval(autoPlayTimer); startAutoPlay(); }

        slideshowContainer.addEventListener('mouseenter', () => clearInterval(autoPlayTimer));
        slideshowContainer.addEventListener('mouseleave', () => startAutoPlay());

    let touchStartX = 0;
        slideshowContainer.addEventListener('touchstart', e => touchStartX = e.changedTouches[0].screenX, {passive: true });
        slideshowContainer.addEventListener('touchend', e => {
            const touchEndX = e.changedTouches[0].screenX;
    if (touchEndX < touchStartX - 50) nextSlide();
            if (touchEndX > touchStartX + 50) prevSlide();
        }, {passive: true });

    startAutoPlay();

    function openMysteryBox() {
            const box = document.getElementById('mysteryBoxIcon');
    const status = document.getElementById('mysteryBoxStatus');
    const sub = document.getElementById('mysteryBoxSub');
    box.classList.remove('shake-active');
    void box.offsetWidth;
    box.classList.add('shake-active');
            setTimeout(() => {
        status.textContent = '+$5.00 Claimed!';
    status.classList.add('text-gold-400');
    sub.textContent = 'Preview complete — return tomorrow for a new reveal.';
            }, 450);
        }
