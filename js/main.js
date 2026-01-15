/**
 * Kosher Certification - Main JavaScript
 */

document.addEventListener('DOMContentLoaded', function () {
    // Initialize all components
    initHeader();
    initMobileMenu();
    initApplicationForm();
    initSmoothScroll();
    initAnimations();
    initFAQ();
    initBlogSlider();
});

/**
 * Header scroll effect
 */
function initHeader() {
    const header = document.getElementById('header');

    if (!header) return;

    window.addEventListener('scroll', function () {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
}

/**
 * Mobile menu toggle
 */
function initMobileMenu() {
    const menuToggle = document.getElementById('menu-toggle');
    const navList = document.getElementById('nav-list');

    if (!menuToggle || !navList) return;

    menuToggle.addEventListener('click', function () {
        navList.classList.toggle('active');
        menuToggle.classList.toggle('active');
    });

    // Close menu when clicking on a link
    const navLinks = navList.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function () {
            navList.classList.remove('active');
            menuToggle.classList.remove('active');
        });
    });

    // Close menu when clicking outside
    document.addEventListener('click', function (e) {
        if (!menuToggle.contains(e.target) && !navList.contains(e.target)) {
            navList.classList.remove('active');
            menuToggle.classList.remove('active');
        }
    });
}

/**
 * Application form submission
 */
function initApplicationForm() {
    const form = document.getElementById('application-form');
    const formMessage = document.getElementById('form-message');
    const submitBtn = document.getElementById('submit-btn');

    if (!form) return;

    form.addEventListener('submit', async function (e) {
        e.preventDefault();

        // Disable submit button
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="spinner"></span> Gönderiliyor...';

        // Collect form data
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                showFormMessage('success', 'Başvurunuz başarıyla gönderildi! En kısa sürede sizinle iletişime geçeceğiz.');
                form.reset();
            } else {
                showFormMessage('error', result.error || 'Bir hata oluştu. Lütfen tekrar deneyin.');
            }
        } catch (error) {
            console.error('Form submission error:', error);
            showFormMessage('error', 'Bağlantı hatası. Lütfen internet bağlantınızı kontrol edin.');
        } finally {
            // Re-enable submit button
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Gönder';
        }
    });

    function showFormMessage(type, message) {
        formMessage.innerHTML = `<div class="alert alert-${type}">${message}</div>`;

        // Auto-hide after 5 seconds
        setTimeout(() => {
            formMessage.innerHTML = '';
        }, 5000);
    }
}

/**
 * Smooth scroll for anchor links
 */
function initSmoothScroll() {
    const links = document.querySelectorAll('a[href^="#"]');

    links.forEach(link => {
        link.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');

            if (targetId === '#') return;

            const targetElement = document.querySelector(targetId);

            if (targetElement) {
                e.preventDefault();

                const headerHeight = document.getElementById('header').offsetHeight;
                const targetPosition = targetElement.getBoundingClientRect().top + window.scrollY - headerHeight;

                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });
}

/**
 * Scroll animations using Intersection Observer
 */
function initAnimations() {
    const animatedElements = document.querySelectorAll('.feature-card, .process-step, .blog-card');

    if (!animatedElements.length) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    animatedElements.forEach((el, index) => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = `opacity 0.6s ease ${index * 0.1}s, transform 0.6s ease ${index * 0.1}s`;
        observer.observe(el);
    });
}

/**
 * Load site settings from API
 */
async function loadSiteSettings() {
    try {
        const response = await fetch('/api/settings');
        if (response.ok) {
            const settings = await response.json();
            applySiteSettings(settings);
        }
    } catch (error) {
        console.log('Using default settings');
    }
}

/**
 * Apply site settings to the page
 */
function applySiteSettings(settings) {
    // Update WhatsApp number
    if (settings.whatsapp_number) {
        const whatsappBtn = document.querySelector('.whatsapp-btn');
        if (whatsappBtn) {
            whatsappBtn.href = `https://wa.me/${settings.whatsapp_number.replace(/[^0-9]/g, '')}`;
        }
    }

    // Update favicon
    if (settings.favicon) {
        const favicon = document.querySelector('link[rel="icon"]');
        if (favicon) {
            favicon.href = settings.favicon;
        }
    }

    // Update site title
    if (settings.site_name) {
        document.title = settings.site_name + ' - Güvenilir Kosher Belgelendirme';
    }
}

// Load settings on page load
loadSiteSettings();

/**
 * FAQ Accordion functionality
 */
function initFAQ() {
    const faqItems = document.querySelectorAll('.faq-item');

    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        question.addEventListener('click', () => {
            const isActive = item.classList.contains('active');

            // Close all other items
            faqItems.forEach(otherItem => {
                otherItem.classList.remove('active');
            });

            // Focus on current item if it wasn't active
            if (!isActive) {
                item.classList.add('active');
            }
        });
    });
}

/**
 * Blog Slider functionality
 */
async function initBlogSlider() {
    const sliderContainer = document.getElementById('blog-slider-container');
    const prevBtn = document.getElementById('slider-prev');
    const nextBtn = document.getElementById('slider-next');

    if (!sliderContainer) return;

    try {
        const response = await fetch('/api/blog');
        const posts = await response.json();

        if (posts.length === 0) {
            sliderContainer.innerHTML = '<div class="blog-slider-empty"><p>Henüz blog yazısı bulunmamaktadır.</p></div>';
            return;
        }

        // Render posts
        sliderContainer.innerHTML = posts.map(post => `
            <div class="blog-slider-card">
                <div class="blog-image">
                    <img src="${post.featured_image || '/images/blog-default.jpg'}" alt="${post.title}">
                </div>
                <div class="blog-content">
                    <h3 class="blog-title">${post.title}</h3>
                    <p class="blog-excerpt">${post.excerpt || post.content.substring(0, 100).replace(/<[^>]*>/g, '') + '...'}</p>
                    <a href="/blog-detail.html?slug=${post.slug}" class="blog-link">
                        Devamını Oku <i class="fas fa-arrow-right"></i>
                    </a>
                </div>
            </div>
        `).join('');

        // Navigation functionality
        if (prevBtn && nextBtn) {
            prevBtn.addEventListener('click', () => {
                sliderContainer.scrollBy({ left: -370, behavior: 'smooth' });
            });

            nextBtn.addEventListener('click', () => {
                sliderContainer.scrollBy({ left: 370, behavior: 'smooth' });
            });
        }

    } catch (error) {
        console.error('Blog slider load error:', error);
        sliderContainer.innerHTML = '<div class="blog-slider-empty"><p>İçerik yüklenirken bir hata oluştu.</p></div>';
    }
}
