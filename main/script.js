// --- Global Advanced Script Loader ---
const loadScript = (src) => new Promise(resolve => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    document.head.appendChild(script);
});

async function initAdvancedFeatures() {
    // 1. Prepare parallel script loading for much faster page load!
    // GSAP must load first, then ScrollTrigger and Lenis can load at the same time
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js');
    await Promise.all([
        loadScript('https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js'),
        loadScript('https://unpkg.com/@studio-freight/lenis@1.0.39/dist/lenis.min.js')
    ]);

    // Register ScrollTrigger
    gsap.registerPlugin(ScrollTrigger);

    // 2. Initialize Vanilla Features (from old script)
    initVanillaFeatures();

    // 3. Initialize Advanced Physics & Animations
    initLenisAndGSAP();

    // 2. Initialize non-critical visual features when the browser is idle
    if ('requestIdleCallback' in window) {
        requestIdleCallback(() => {
            initCustomCursor();
            initBackgroundParticles();
        });
    } else {
        setTimeout(() => {
            initCustomCursor();
            initBackgroundParticles();
        }, 1500); // Fallback for Safari
    }

    // 5. Initialize Image Load Smoothing
    initImageSmoothing();

    // 6. Initialize Product Filtering (If on Catalog Page)
    initFilters();
}

const initFilters = () => {
    const filterBtns = document.querySelectorAll('.filter-btn');
    const products = document.querySelectorAll('.product-card[data-category]');

    if (filterBtns.length === 0 || products.length === 0) return;

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const filterValue = btn.getAttribute('data-filter');

            products.forEach(product => {
                const category = product.getAttribute('data-category');

                if (filterValue === 'all' || (category && category.includes(filterValue))) {
                    product.style.display = 'flex';
                    if (typeof gsap !== 'undefined') {
                        gsap.fromTo(product, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.4 });
                    }
                } else {
                    product.style.display = 'none';
                }
            });

            // Inform GSAP of layout shifts
            if (typeof ScrollTrigger !== 'undefined') {
                setTimeout(() => ScrollTrigger.refresh(), 500);
            }
        });
    });
};

const initCustomCursor = () => {
    const cursor = document.createElement('div');
    cursor.className = 'custom-cursor';
    cursor.style.zIndex = '10001';
    cursor.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#222" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>';
    document.body.appendChild(cursor);

    document.addEventListener('mousemove', (e) => {
        cursor.style.left = e.clientX + 'px';
        cursor.style.top = e.clientY + 'px';
    });

    const clickables = document.querySelectorAll('a, button, input, textarea, img, h1, h2, h3, p');
    clickables.forEach(el => {
        el.addEventListener('mouseenter', () => cursor.classList.add('hovering'));
        el.addEventListener('mouseleave', () => cursor.classList.remove('hovering'));
    });
};

const initImageSmoothing = () => {
    // Elegant JS Image Loader
    const images = document.querySelectorAll('img.smooth-load');
    images.forEach(img => {
        if (img.complete) {
            img.classList.add('is-loaded');
        } else {
            img.addEventListener('load', () => {
                img.classList.add('is-loaded');
            });
            // Fallback for broken images
            img.addEventListener('error', () => {
                img.classList.add('is-loaded');
            });
        }
    });
};

const initVanillaFeatures = () => {
    // Initialize Lucide Icons
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    // --- Mobile Navigation Integration ---
    const header = document.querySelector('header');
    const nav = document.querySelector('nav');

    if (header && nav) {
        const mobileBtn = document.createElement('button');
        mobileBtn.className = 'mobile-menu-btn';
        mobileBtn.innerHTML = '<i data-lucide="menu" style="width:28px; height:28px;"></i>';

        header.appendChild(mobileBtn);

        mobileBtn.addEventListener('click', () => {
            nav.classList.toggle('mobile-open');
            if (nav.classList.contains('mobile-open')) {
                mobileBtn.innerHTML = '<i data-lucide="x" style="width:28px; height:28px;"></i>';
            } else {
                mobileBtn.innerHTML = '<i data-lucide="menu" style="width:28px; height:28px;"></i>';
            }
            if (typeof lucide !== 'undefined') lucide.createIcons();
        });
    }

    // --- Preloader & Page Transition Logic ---
    const pageTransition = document.createElement('div');
    pageTransition.className = 'page-transition';
    pageTransition.innerHTML = `<h2>atcon</h2><div class="loading-bar"></div>`;
    document.body.appendChild(pageTransition);

    if (document.readyState === 'complete') {
        hidePreloader();
    } else {
        window.addEventListener('load', hidePreloader);
    }

    // --- Optimized Preloader Exit & Hero Reveal ---
    function hidePreloader() {
        setTimeout(() => {
            pageTransition.classList.add('exit');
            
            // Trigger Hero Animations immediately after preloader starts exiting
            const heroContent = document.querySelector('.page-hero-content');
            if (heroContent && typeof gsap !== 'undefined') {
                gsap.fromTo(heroContent, 
                    { opacity: 0, y: 30, scale: 0.98 }, 
                    { opacity: 1, y: 0, scale: 1, duration: 1.2, ease: "power4.out", delay: 0.2 }
                );
            }

            setTimeout(() => {
                pageTransition.style.display = 'none';
            }, 800);
        }, 400);
    }

    document.querySelectorAll('a').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetUrl = this.getAttribute('href');
            const target = this.getAttribute('target');
            if (targetUrl && !targetUrl.startsWith('#') && target !== '_blank' && !targetUrl.startsWith('mailto')) {
                e.preventDefault();
                pageTransition.style.display = 'flex';
                void pageTransition.offsetWidth; // Force Reflow
                pageTransition.classList.add('active');
                // Only transition if not a modal trigger or specific action
                if (this.classList.contains('cta-btn') || this.classList.contains('cta-btn-small')) {
                    if (targetUrl === 'contact.html') return; 
                }
                setTimeout(() => { window.location.href = targetUrl; }, 700);
            }
        });
    });

    // --- Magnetic Buttons & Tilt Effect ---
    document.querySelectorAll('.cta-btn, .cta-btn-small').forEach(btn => {
        btn.addEventListener('mousemove', (e) => {
            const rect = btn.getBoundingClientRect();
            btn.style.transform = `translate(${(e.clientX - rect.left - rect.width / 2) * 0.3}px, ${(e.clientY - rect.top - rect.height / 2) * 0.3}px)`;
        });
        btn.addEventListener('mouseleave', () => btn.style.transform = `translate(0px, 0px)`);
    });

    document.querySelectorAll('.product-card, .feature-box').forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            card.style.transform = `perspective(1000px) rotateX(${((e.clientY - rect.top - rect.height / 2) / (rect.height / 2)) * -10}deg) rotateY(${((e.clientX - rect.left - rect.width / 2) / (rect.width / 2)) * 10}deg) scale3d(1.02, 1.02, 1.02)`;
            card.style.zIndex = "10";
        });
        card.addEventListener('mouseleave', () => {
            card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
            card.style.zIndex = "1";
        });
    });

    // Header scroll
    window.addEventListener('scroll', () => {
        const header = document.querySelector('header');
        if (header) {
            window.scrollY > 50 ? header.classList.add('scrolled') : header.classList.remove('scrolled');
        }
    });

    // --- FAQ Logic ---
    document.querySelectorAll('.faq-item').forEach(item => {
        const btn = item.querySelector('.faq-question');
        if (btn) {
            btn.addEventListener('click', () => {
                const isActive = item.classList.contains('active');
                document.querySelectorAll('.faq-item').forEach(faq => faq.classList.remove('active'));
                if (!isActive) item.classList.add('active');
            });
        }
    });

    // --- Dynamic Quote Modal Injection & Logic ---
    if (!document.getElementById('globalQuoteModal')) {
        const modalHTML = `
        <div class="quote-modal-overlay" id="globalQuoteModal">
            <div class="quote-modal">
                <button class="close-modal-btn" id="closeModalBtn"><i data-lucide="x"></i></button>
                <form id="globalQuoteForm">
                    <h3 style="font-size: 1.8rem; margin-bottom: 1.5rem; font-family:'Outfit'">Request Quick Quote</h3>
                    <div class="form-group">
                        <input type="text" name="name" id="quoteName" placeholder="Company / Name" required style="width:100%; padding:15px; margin-bottom:15px; background:var(--bg-card); border:1px solid var(--border-color); color:var(--text-main); border-radius:8px;">
                    </div>
                    <div class="form-group">
                        <input type="email" name="email" id="quoteEmail" placeholder="Email Address" required style="width:100%; padding:15px; margin-bottom:15px; background:var(--bg-card); border:1px solid var(--border-color); color:var(--text-main); border-radius:8px;">
                    </div>
                    <div class="form-group">
                        <textarea name="details" id="quoteMessage" rows="3" placeholder="Estimated sizing or project details..." required style="width:100%; padding:15px; margin-bottom:15px; background:var(--bg-card); border:1px solid var(--border-color); color:var(--text-main); border-radius:8px; font-family:'Inter'"></textarea>
                    </div>
                    <button type="submit" class="cta-btn" style="width: 100%;">Submit Request</button>
                </form>
            </div>
        </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        if (typeof lucide !== 'undefined') lucide.createIcons();

        const modalOverlay = document.getElementById('globalQuoteModal');
        const closeModalBtn = document.getElementById('closeModalBtn');
        const quoteForm = document.getElementById('globalQuoteForm');

        document.querySelectorAll('.cta-btn-small, .cta-btn').forEach(trigger => {
            trigger.addEventListener('click', (e) => {
                if (trigger.getAttribute('href') === 'contact.html') {
                    e.preventDefault();
                    modalOverlay.classList.add('active');
                }
            });
        });

        closeModalBtn.addEventListener('click', () => {
            modalOverlay.classList.remove('active');
        });

        // Form interception
        if (quoteForm) {
            quoteForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const name = document.getElementById('quoteName').value;
                const email = document.getElementById('quoteEmail').value;
                const details = document.getElementById('quoteMessage').value;

                try {
                    const response = await fetch('/api/leads', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name, email, details })
                    });

                    if (response.ok) {
                        quoteForm.reset();
                        modalOverlay.classList.remove('active');

                        if (typeof Swal !== 'undefined') {
                            Swal.fire({
                                title: 'Request Sent!',
                                text: 'Your quote request has been securely delivered to management.',
                                icon: 'success',
                                background: '#121316',
                                color: '#f5f5f5',
                                confirmButtonColor: '#ff6b00'
                            });
                        } else {
                            alert('Thank you! Your quote request has been sent successfully.');
                        }
                    } else {
                        throw new Error('Failed to send request');
                    }
                } catch (error) {
                    console.error('Error submitting lead:', error);
                    alert('There was an error sending your request. Please try again later.');
                }
            });
        }
        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) modalOverlay.classList.remove('active');
        });
    }
};

const initLenisAndGSAP = () => {
    // 1. Setup Lenis
    const lenis = new Lenis({
        duration: 1.4, // Slightly longer for more "luxurious" feel
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 1.1, // Added for slightly more responsive feel
        smoothTouch: false,
        touchMultiplier: 2,
    });

    // Sync ScrollTrigger with Lenis so virtual scroll positions are accurate
    ScrollTrigger.scrollerProxy(document.documentElement, {
        scrollTop(value) {
            if (arguments.length) { lenis.scrollTo(value, { immediate: true }); }
            return lenis.scroll;
        },
        getBoundingClientRect() {
            return { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight };
        }
    });

    // Drive Lenis with GSAP ticker (required for smooth scroll to actually work)
    gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    lenis.on('scroll', () => ScrollTrigger.update());

    // 2. Overhaul Reveal Animations — exclude elements handled by staggered grid loops
    document.querySelectorAll('.reveal-on-scroll').forEach(el => {
        // Skip if this is a product card inside a stagger grid
        if (el.closest('.grid-3') || el.closest('.grid-2')) return;

        el.style.opacity = '1';
        el.style.transform = 'none';
        el.style.transition = 'none';

        gsap.from(el, {
            scrollTrigger: {
                trigger: el,
                start: "top 100%",
                toggleActions: "play none none none",
            },
            y: 40,
            opacity: 0,
            duration: 1,
            ease: "power3.out"
        });
    });

    // 3. Stagger Grids (Products) — Exclusive control over children animations
    gsap.utils.toArray('.grid-3, .grid-2').forEach(grid => {
        const cards = grid.querySelectorAll('.product-card, .reveal-on-scroll');
        if (cards.length > 0) {
            // Pre-set cards to invisible for the stagger loop to work correctly
            cards.forEach(c => {
                c.style.transitionDelay = '0s';
                c.style.transition = 'none';
                c.classList.remove('reveal-on-scroll');
            });

            gsap.from(cards, {
                scrollTrigger: {
                    trigger: grid,
                    start: "top 100%",
                },
                y: 50,
                opacity: 0,
                duration: 0.8,
                stagger: 0.1,
                ease: "power2.out", // Smoother for alignment consistency
                clearProps: "all"   // Clear GSAP styles after animation to let CSS Grid take over fully
            });
        }
    });

    // Force ScrollTrigger to recalculate all positions after page fully loads
    window.addEventListener('load', () => {
        setTimeout(() => ScrollTrigger.refresh(), 300);
    });

    // 4. Parallax Backgrounds & Galleries
    gsap.utils.toArray('.page-hero-bg').forEach(bg => {
        gsap.to(bg, {
            scrollTrigger: {
                trigger: bg.parentElement,
                start: "top top",
                end: "bottom top",
                scrub: true
            },
            y: 150, // Move bg down as scroll down (Parallax)
            ease: "none"
        });
    });

    gsap.utils.toArray('.gallery-item img').forEach(img => {
        gsap.to(img, {
            scrollTrigger: {
                trigger: img.parentElement,
                start: "top bottom",
                end: "bottom top",
                scrub: true
            },
            y: "20%",
            ease: "none"
        });
    });

    // 5. Counter Animation
    const counters = document.querySelectorAll('.counter');
    counters.forEach(counter => {
        const target = +counter.getAttribute('data-target');
        gsap.to(counter, {
            scrollTrigger: {
                trigger: counter,
                start: "top 90%",
                once: true
            },
            innerHTML: target,
            duration: 2,
            ease: "power2.out",
            snap: { innerHTML: 1 },
            onUpdate: function () {
                counter.innerHTML = Math.round(this.targets()[0].innerHTML) + (target > 50 ? "+" : "");
            }
        });
    });
};

const initBackgroundParticles = () => {
    const canvas = document.createElement('canvas');
    canvas.id = "globalBackgroundCanvas";
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.pointerEvents = 'none'; // Don't block clicks
    canvas.style.zIndex = '9998'; // Overlay on top of content
    document.body.prepend(canvas);

    const ctx = canvas.getContext('2d');
    let width, height;

    let particles = [];
    const mouse = { x: null, y: null, speedX: 0, speedY: 0 };
    let lastMouse = { x: null, y: null };
    let lastParticleTime = 0;

    const resize = () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    window.addEventListener('mousemove', (e) => {
        if (lastMouse.x) {
            mouse.speedX = e.x - lastMouse.x;
            mouse.speedY = e.y - lastMouse.y;
        }
        mouse.x = e.x;
        mouse.y = e.y;
        lastMouse.x = e.x;
        lastMouse.y = e.y;

        // Throttle particle generation (improves performance for high-polling gaming mice)
        // Throttle particle generation (improves performance significantly)
        const now = Date.now();
        if (now - lastParticleTime > 35) { // Limit to ~30 particles max per second
            if (Math.random() > 0.4) createParticle();
            lastParticleTime = now;
        }
    });

    class Particle {
        constructor() {
            this.x = mouse.x + (Math.random() * 20 - 10);
            this.y = mouse.y + (Math.random() * 20 - 10);
            this.size = Math.random() * 3 + 1;
            // Velocity influenced by mouse speed
            this.vx = mouse.speedX * 0.05 + (Math.random() * 2 - 1);
            this.vy = mouse.speedY * 0.05 + (Math.random() * 2 - 1);
            this.life = 1;
            this.color = Math.random() > 0.5 ? '#ff6b00' : '#ffffff';
        }
        update() {
            this.x += this.vx;
            this.y += this.vy;
            this.life -= 0.02;
            this.size *= 0.95;
            // Add gravity/drag
            this.vy += 0.05;
            this.vx *= 0.95;
        }
        draw() {
            ctx.globalAlpha = Math.max(0, this.life);
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    const createParticle = () => {
        if (particles.length < 100) {
            particles.push(new Particle());
        }
    }

    const animate = () => {
        if (particles.length === 0) {
            // High-efficiency logic: Don't paint if there are no particles
            requestAnimationFrame(animate);
            return;
        }

        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < particles.length; i++) {
            particles[i].update();
            particles[i].draw();
            if (particles[i].life <= 0 || particles[i].size <= 0.1) {
                particles.splice(i, 1);
                i--;
            }
        }

        // Decay mouse speed
        mouse.speedX *= 0.9;
        mouse.speedY *= 0.9;

        requestAnimationFrame(animate);
    };

    animate();
};

// Start everything
initAdvancedFeatures();