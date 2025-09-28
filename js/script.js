const sliders = document.querySelectorAll('[data-slider]');

const debounce = (fn, delay = 150) => {
    let t;
    return (...args) => {
        clearTimeout(t);
        t = setTimeout(() => fn(...args), delay);
    };
};

const imgReady = (img) =>
    new Promise((resolve) => {
        if (img.complete) return resolve();
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
    });

const waitForAssets = async (root) => {
    const imgs = [...root.querySelectorAll('img')];
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : null;
    await Promise.all([...(fonts ? [fonts] : []), ...imgs.map(imgReady)]);
};

const isDesktop = () => window.matchMedia('(min-width:1024px)').matches;

const measureSlideHeight = (slide) => {
    const wasHidden = slide.classList.contains('hidden');
    const hadFlex = slide.classList.contains('flex');
    if (wasHidden) slide.classList.remove('hidden');
    if (!hadFlex) slide.classList.add('flex');
    const h = slide.offsetHeight || 0;
    if (wasHidden) slide.classList.add('hidden');
    if (!hadFlex) slide.classList.remove('flex');
    return h;
};

const applyHeights = (slider) => {
    const wrap = slider.querySelector('[data-slides]');
    const slides = [...slider.querySelectorAll('[data-slide]')];
    if (!wrap || slides.length === 0) return;

    if (isDesktop()) {
        let maxH = 0;
        slides.forEach((s) => (maxH = Math.max(maxH, measureSlideHeight(s))));
        slides.forEach((s) => (s.style.height = maxH + 'px'));
        wrap.style.height = maxH + 'px';
    } else {
        slides.forEach((s) => (s.style.height = 'auto'));
        const current = Number(slider.dataset.current) || 0;
        const active = slides[current];
        const h = active ? measureSlideHeight(active) : 0;
        wrap.style.height = h + 'px';
    }
};

const showSlide = (index, slider, slides, dots) => {
    slider.dataset.current = String(index);

    slides.forEach((s) => {
        s.classList.remove('active');
        s.classList.add('hidden');
    });

    const target = slides[index];
    if (!target) return;

    target.classList.add('flex');
    target.classList.remove('hidden');

    requestAnimationFrame(() => {
        target.classList.add('active');
        applyHeights(slider);
    });

    if (dots) {
        const all = [...dots.querySelectorAll('[data-dot]')];
        all.forEach((d) => d.classList.remove('active'));
        if (all[index]) all[index].classList.add('active');
    }
};

sliders.forEach(async (slider) => {
    const next = slider.querySelector('[data-next]');
    const prev = slider.querySelector('[data-prev]');
    const dots = slider.querySelector('[data-dots]');
    const slides = [...slider.querySelectorAll('[data-slide]')];

    if (dots) {
        dots.innerHTML = '';
        for (let i = 0; i < slides.length; i++) {
            const dot = document.createElement('div');
            dot.dataset.dot = String(i);
            if (dots.dataset.classes) {
                dots.dataset.classes
                    .split(' ')
                    .forEach((cls) => cls.trim() && dot.classList.add(cls.trim()));
            }
            dot.addEventListener('click', () => showSlide(i, slider, slides, dots));
            dots.append(dot);
        }
    }

    slider.dataset.current = slider.dataset.current ? slider.dataset.current : '0';

    await waitForAssets(slider);
    showSlide(+slider.dataset.current, slider, slides, dots);
    applyHeights(slider);

    if (next) {
        next.addEventListener('click', () => {
            const c = +slider.dataset.current;
            const n = c < slides.length - 1 ? c + 1 : 0;
            showSlide(n, slider, slides, dots);
        });
    }

    if (prev) {
        prev.addEventListener('click', () => {
            const c = +slider.dataset.current;
            const n = c > 0 ? c - 1 : slides.length - 1;
            showSlide(n, slider, slides, dots);
        });
    }

    window.addEventListener('resize', debounce(() => applyHeights(slider), 150));
});



const accordions = document.querySelectorAll('[data-accordions]');

accordions.forEach(acc => {
    const items = Array.from(acc.querySelectorAll('[data-acc-item]'));
    const btns = items.map(i => i.querySelector('[data-acc-btn]'));
    const viewports = items.map(i => i.querySelector('[data-acc-viewport]'));
    const panels = items.map(i => i.querySelector('[data-acc-panel]'));

    const isDesktop = () => window.innerWidth >= 1024;

    // Вычисляем доступную ширину «стейджа» на десктопе
    const stageWidth = () => {
        if (!isDesktop()) return null;
        const cs = getComputedStyle(acc);
        const gap = parseFloat(cs.columnGap || cs.gap || '0') || 0;
        const labelW = btns[0]?.offsetWidth || 80;
        const totalLabels = labelW * items.length;
        const totalGaps = gap * (items.length - 1);
        return Math.max(acc.clientWidth - totalLabels - totalGaps, 0);
    };

    // Универсальная анимация размерности
    const animate = (el, prop, toPx) => {
        const rect = el.getBoundingClientRect();
        const fromPx = prop === 'width' ? rect.width : rect.height;

        el.style.transition = 'none';
        el.style[prop] = fromPx + 'px';
        // принудительный reflow
        void el.offsetWidth;

        el.style.transition = 'all 300ms ease';
        requestAnimationFrame(() => {
            el.style[prop] = toPx + 'px';
        });
    };

    const setActive = (index, animateIt = true) => {
        acc.dataset.current = String(index);
        btns.forEach((b, k) => b.setAttribute('aria-expanded', String(k === index)));

        const w = stageWidth();

        items.forEach((_, idx) => {
            const vp = viewports[idx];
            const panel = panels[idx];

            // НЕ используем .hidden — иначе анимации не работают
            vp.style.overflow = 'hidden';

            if (w === null) {
                // Мобилка: анимируем HEIGHT
                vp.style.width = '100%';
                const targetH = idx === index ? panel.scrollHeight : 0;
                if (animateIt) animate(vp, 'height', targetH);
                else vp.style.height = targetH + 'px';
            } else {
                // Десктоп: анимируем WIDTH
                panel.style.width = w + 'px';
                const targetW = idx === index ? w : 0;
                // Сбрасываем высоту, чтобы не мешала
                vp.style.height = '';
                if (animateIt) animate(vp, 'width', targetW);
                else vp.style.width = targetW + 'px';
            }
        });
    };

    // Навешиваем клики
    btns.forEach((b, i) => b.addEventListener('click', () => setActive(i)));

    // Инициализация без анимации
    const initial = Number(acc.dataset.current) || 0;
    setActive(initial, /* animateIt */ false);

    // Ресайз: переукладываем без «дёрганий»
    let resizeT;
    window.addEventListener('resize', () => {
        clearTimeout(resizeT);
        resizeT = setTimeout(() => setActive(Number(acc.dataset.current) || 0, false), 150);
    });
});



document.querySelectorAll('[data-faq]').forEach(faq => {
    const q = faq.querySelector('[data-question]');
    const a = faq.querySelector('[data-answer]');

    const setHeight = () => {
        if (faq.classList.contains('active')) {
            a.style.maxHeight = a.scrollHeight + 'px';
        } else {
            a.style.maxHeight = '0px';
        }
    };

    setHeight();

    q.addEventListener('click', () => {
        faq.classList.toggle('active');
        setHeight();
    });

    window.addEventListener('resize', setHeight);
});


const miniSliders = document.querySelectorAll('[data-mini-slider]');

miniSliders.forEach(slider => {
    const slides = slider.querySelectorAll('[data-mini-slide]');
    const controls = slider.querySelectorAll('[data-mini-to-slide]');

    const updateMiniSlider = (index) => {
        slides.forEach(slide => slide.classList.remove('active'));
        controls.forEach(control => control.classList.remove('active'));

        const targetSlide = slider.querySelector(`[data-mini-slide="${index}"]`);
        const targetControl = slider.querySelector(`[data-mini-to-slide="${index}"]`);

        if (targetSlide) {
            targetSlide.classList.add('active');
        }
        if (targetControl) {
            targetControl.classList.add('active');
        }
    };

    // Set initial active slide based on data-mini-slide="1" or first slide
    const initialSlide = slider.querySelector('[data-mini-slide="1"]') ? 1 :
        (slides.length > 0 ? parseInt(slides[0].dataset.miniSlide) : null);
    if (initialSlide !== null) {
        updateMiniSlider(initialSlide);
    }

    controls.forEach(control => {
        control.addEventListener('click', () => {
            const targetIndex = parseInt(control.dataset.miniToSlide);
            updateMiniSlider(targetIndex);
        });
    });
});

// === Mobile drawer ===
(function () {
    const toggle = document.querySelector('[data-menu-toggle]');
    const menu = document.querySelector('[data-menu]');
    if (!menu) return;

    const panel = menu.querySelector('[data-menu-panel]');
    const backdrop = menu.querySelector('[data-menu-backdrop]');
    const closeBtn = menu.querySelector('[data-menu-close]');

    const openMenu = () => {
        menu.classList.remove('hidden');
        requestAnimationFrame(() => panel.classList.remove('translate-x-full'));
        toggle?.setAttribute('aria-expanded', 'true');
        document.documentElement.classList.add('overflow-hidden');
    };

    const closeMenu = () => {
        panel.classList.add('translate-x-full');
        toggle?.setAttribute('aria-expanded', 'false');
        document.documentElement.classList.remove('overflow-hidden');
        setTimeout(() => menu.classList.add('hidden'), 300);
    };

    toggle?.addEventListener('click', openMenu);
    closeBtn?.addEventListener('click', closeMenu);
    backdrop?.addEventListener('click', closeMenu);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !menu.classList.contains('hidden')) closeMenu();
    });
    window.addEventListener('resize', () => {
        if (window.matchMedia('(min-width: 1024px)').matches) closeMenu();
    });

    // === Accordion inside drawer ===
    menu.querySelectorAll('[data-menu-acc]').forEach((item) => {
        const btn = item.querySelector('[data-menu-acc-btn]');
        const panel = item.querySelector('[data-menu-acc-panel]');
        const icon = btn?.querySelector('svg');

        btn?.addEventListener('click', () => {
            const isOpen = !panel.classList.contains('hidden');
            // Close other panels
            menu.querySelectorAll('[data-menu-acc-panel]').forEach((p) => {
                p.classList.add('hidden');
                const i = p.parentElement.querySelector('[data-menu-acc-btn] svg');
                i?.classList.remove('rotate-180');
            });
            // Toggle current
            if (!isOpen) {
                panel.classList.remove('hidden');
                icon?.classList.add('rotate-180');
            }
        });
    });
})();





const qs = s => document.querySelector(s)
const qsa = s => Array.from(document.querySelectorAll(s))

const panel = qs('[data-submenu-panel]')
const inner = qs('[data-submenu-inner]')
const allowed = ['products', 'features']
let currentId = null
let hideTimer = null

const productCards = [
    { href: '/products/vehicle-sharing', title: 'Vehicle sharing software', text: 'All the technology you need to launch your own scooter, bike, moped and car sharing business.', img: '/assets/images/header-software/1.png' },
    { href: '/products/digital-rental', title: 'Digital rental software', text: 'Automate your rental business – from ID verification, digital onboarding and booking to keyless vehicle access.', img: '/assets/images/header-software/2.png' },
    { href: '/products/ride-hailing', title: 'Ride-hailing software', text: 'Ready-to-go tech solution for ride-hailing and taxi business.', img: '/assets/images/header-software/3.png' }
]

const featureItems = [
    { name: 'Rider app', desc: 'Customized and easy-to-use native mobile applications (iOS, Android).' },
    { name: 'Dashboard', desc: 'Real-time fleet data, CRM system, fleet management, zones and pricing.' },
    { name: 'Operator app', desc: 'Easy in app navigation & routing, bulk vehicle edit, smart tasks.' },
    { name: 'Driver app', desc: 'Receive ride requests, automated dispatch, easy in-app navigation.' },
    { name: 'Payments', desc: 'Integrated with Stripe, Adyen, PayPal, Apple Pay, Google Pay.' },
    { name: 'Connectivity', desc: 'Hardware agnostic, full remote control of the vehicle.' },
    { name: 'Marketing', desc: 'In-app messages, push notifications, email marketing.' },
    { name: 'Analytics', desc: 'User and ride analytics, heat maps, smart demand prediction.' },
    { name: 'Integrations & API', desc: 'ID/driver licence verification, customer support chats, API.' }
]

const slugify = s => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').replace('integrations-and-api', 'integrations')

const tplProducts = () => `
               <div class="py-10">
                 <div class="text-xs tracking-[0.12em] font-bold text-fgFaded mb-6">DISCOVER 3 CORE PRODUCTS</div>
                 <div class="grid grid-cols-1 lg:grid-cols-[1fr_1fr_1fr_auto] gap-10">
                   ${productCards.map(c => `
                     <a href="${c.href}" class="group block transform-gpu transition-transform duration-200 hover:-translate-y-1">
                       <div class="relative mb-7">
                         <div class="absolute inset-y-4 left-10 right-10 rounded-[18px] bg-accent/30"></div>
                         <img src="${c.img}" alt="" class="relative z-10 w-full h-[230px] object-contain"/>
                       </div>
                       <div class="flex items-start gap-4">
                         <div class="flex-1">
                           <div class="text-[1.25rem] font-bold mb-1.5">${c.title}</div>
                           <div class="text-fgFaded line-clamp-2 max-w-[34ch]">${c.text}</div>
                         </div>
                         <div class="mt-1 text-2xl transition-transform duration-200 group-hover:translate-x-1">→</div>
                       </div>
                     </a>
                   `).join('')}
                   <div class="hidden lg:flex pl-10 border-l border-bgDark/60">
                     <div class="max-w-[28ch]">
                       <div class="text-xs tracking-[0.12em] font-bold text-fgFaded mb-6">MORE</div>
                       <a href="/products/marketplace" class="block font-bold mb-2 hover:underline transform-gpu transition-transform duration-200 hover:-translate-y-1">Vehicle marketplace</a>
                       <p class="text-fgFaded">Looking for a fleet for your vehicle-sharing business? Get access to sharing-ready vehicles provided by leading manufacturers all in one place.</p>
                     </div>
                   </div>
                 </div>
               </div>
             `

const tplFeatures = () => `
               <div class="py-10">
                 <div class="text-xs tracking-[0.12em] font-bold text-fgFaded mb-6">CORE FEATURES</div>
                 <div class="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-10">
                   <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-14 gap-y-8">
                     ${featureItems.map(f => `
                       <a href="/top-features/${slugify(f.name)}" class="block transform-gpu transition-transform duration-200 hover:-translate-y-1 hover:opacity-90">
                         <div class="font-bold mb-1">${f.name}</div>
                         <div class="text-fgFaded line-clamp-2 max-w-[36ch]">${f.desc}</div>
                       </a>
                     `).join('')}
                   </div>
                   <div class="hidden lg:block pl-10 border-l border-bgDark/60">
                     <div class="text-xs tracking-[0.12em] font-bold text-fgFaded mb-6">MORE</div>
                     <a href="/features" class="block font-bold mb-2 hover:underline transform-gpu transition-transform duration-200 hover:-translate-y-1">View all features</a>
                     <p class="text-fgFaded max-w-[28ch]">300+ features to become a market leader.</p>
                   </div>
                 </div>
               </div>
             `

const reveal = () => {
    panel.classList.remove('invisible', 'pointer-events-none', 'opacity-0')
    panel.classList.add('opacity-100')
}
const conceal = () => {
    panel.classList.add('opacity-0')
    panel.classList.remove('opacity-100')
    hideTimer = setTimeout(() => panel.classList.add('invisible', 'pointer-events-none'), 300)
}

const swapInner = html => {
    inner.classList.add('opacity-0')
    inner.classList.remove('opacity-100')
    setTimeout(() => {
        inner.innerHTML = html
        requestAnimationFrame(() => {
            inner.classList.add('opacity-100')
            inner.classList.remove('opacity-0')
        })
    }, 160)
}

const showSubmenu = id => {
    if (!panel || !allowed.includes(id)) return
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null }
    const html = id === 'products' ? tplProducts() : tplFeatures()
    if (panel.classList.contains('invisible')) {
        inner.innerHTML = html
        inner.classList.add('opacity-100')
        inner.classList.remove('opacity-0')
        reveal()
    } else if (currentId !== id) {
        swapInner(html)
    }
    currentId = id
}

const scheduleHide = () => { if (hideTimer) { clearTimeout(hideTimer) } hideTimer = setTimeout(conceal, 120) }

qsa('li[data-submenu]').forEach(li => {
    const id = li.getAttribute('data-submenu')
    if (!allowed.includes(id)) return
    li.addEventListener('mouseenter', () => showSubmenu(id))
    li.addEventListener('mouseleave', scheduleHide)
})

qsa('nav .container ul > li:not([data-submenu])').forEach(li => {
    li.addEventListener('mouseenter', conceal)
})

panel?.addEventListener('mouseenter', () => { if (hideTimer) { clearTimeout(hideTimer); hideTimer = null } })
panel?.addEventListener('mouseleave', scheduleHide)

const menu = qs('[data-menu]')
const toggle = qs('[data-menu-toggle]')
const sheet = qs('[data-menu-panel]')
const backdrop = qs('[data-menu-backdrop]')
const closer = qs('[data-menu-close]')

const openMenu = () => {
    if (!menu || !sheet) return
    menu.classList.remove('hidden')
    requestAnimationFrame(() => sheet.classList.remove('translate-x-full'))
    toggle?.setAttribute('aria-expanded', 'true')
}
const closeMenu = () => {
    if (!menu || !sheet) return
    sheet.classList.add('translate-x-full')
    setTimeout(() => menu.classList.add('hidden'), 250)
    toggle?.setAttribute('aria-expanded', 'false')
}

toggle?.addEventListener('click', openMenu)
backdrop?.addEventListener('click', closeMenu)
closer?.addEventListener('click', closeMenu)
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu() })

function slider() {
    const root = document.getElementById('two-up-slider')
    if (!root)
        return
    const track = root.querySelector('[data-track]')
    const prevBtn = root.querySelector('[data-prev]')
    const nextBtn = root.querySelector('[data-next]')

    const originals = Array.from(track.querySelectorAll('[data-item]')).map(n => n.cloneNode(true))
    const speed = 500

    let perView = window.innerWidth < 640 ? 1 : 2
    let index = 0
    let width = 0
    let cardWidth = 0
    let items = []

    // Теперь всегда двигаем на 1 карточку
    const moveBy = 1

    function makeClones() {
        // Клонируем moveBy элементов в начало и конец
        const head = items.slice(0, moveBy).map(n => n.cloneNode(true))
        const tail = items.slice(-moveBy).map(n => n.cloneNode(true))
        head.forEach(n => track.appendChild(n))
        tail.reverse().forEach(n => track.insertBefore(n, track.firstChild))
    }

    function rebuild(newPerView) {
        track.innerHTML = ''
        perView = newPerView
        originals.forEach(n => track.appendChild(n.cloneNode(true)))
        items = Array.from(track.children)
        makeClones()
        items = Array.from(track.children)
        layout()
        equalizeHeights()
        goTo(0, false)
    }

    function setTransition(on) { track.style.transitionDuration = on ? speed + 'ms' : '0ms' }

    function layout() {
        width = root.clientWidth
        cardWidth = width / perView
        Array.from(track.children).forEach(el => { el.style.width = cardWidth + 'px' })
    }

    function equalizeHeights() {
        const cards = track.querySelectorAll('[data-item] article')
        cards.forEach(c => { c.style.height = 'auto' })
        let maxH = 0
        cards.forEach(c => { maxH = Math.max(maxH, c.offsetHeight) })
        cards.forEach(c => { c.style.height = maxH + 'px' })
    }

    function goTo(realIndex, withAnim = true) {
        setTransition(withAnim)
        index = realIndex
        const visualIndex = index + moveBy
        track.style.transform = `translateX(${-(visualIndex * cardWidth)}px)`
    }

    function onResize() {
        const desired = window.innerWidth < 640 ? 1 : 2
        if (desired !== perView) {
            rebuild(desired)
            return
        }
        layout()
        equalizeHeights()
        goTo(index, false)
    }

    rebuild(perView)

    track.addEventListener('transitionend', () => {
        const totalReals = originals.length
        if (index >= totalReals) {
            goTo(0, false)
        } else if (index < 0) {
            goTo(totalReals - moveBy, false)
        }
    })

    nextBtn.addEventListener('click', () => {
        index += moveBy
        setTransition(true)
        track.style.transform = `translateX(${-(index + moveBy) * cardWidth}px)`
    })

    prevBtn.addEventListener('click', () => {
        index -= moveBy
        setTransition(true)
        track.style.transform = `translateX(${-(index + moveBy) * cardWidth}px)`
    })

    let startX = 0, delta = 0, dragging = false
    const down = (e) => { dragging = true; startX = (e.touches ? e.touches[0].clientX : e.clientX); setTransition(false) }
    const move = (e) => {
        if (!dragging) return
        const x = (e.touches ? e.touches[0].clientX : e.clientX)
        delta = x - startX
        const visualIndex = index + moveBy
        track.style.transform = `translateX(${-(visualIndex * cardWidth) + delta}px)`
    }
    const up = () => {
        if (!dragging) return
        dragging = false
        const threshold = root.clientWidth * 0.15
        if (Math.abs(delta) > threshold) { if (delta < 0) nextBtn.click(); else prevBtn.click() } else { goTo(index, true) }
        delta = 0
    }

    root.addEventListener('mousedown', down)
    root.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)

    root.addEventListener('touchstart', down, { passive: true })
    root.addEventListener('touchmove', move, { passive: true })
    root.addEventListener('touchend', up)

    window.addEventListener('resize', onResize)

    const ro = new ResizeObserver(onResize)
    ro.observe(root)
}
slider()