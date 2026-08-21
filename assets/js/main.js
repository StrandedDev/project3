/* ============================================================
   Meridian Build Co. — Main JavaScript
   Features: Theme Toggle, Scroll Animations, Mobile Menu,
   Smooth Scroll, Form Validation, Counter Animation
   ============================================================ */

(function () {
  'use strict';

  // ---- Utility: Sanitize text to prevent XSS ----
  function sanitizeText(str) {
    if (typeof str !== 'string') return '';
    return str.replace(/[&<>"']/g, function (match) {
      var map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      };
      return map[match];
    });
  }

  // ---- Utility: Safe DOM element creation ----
  function createElement(tag, attrs, textContent) {
    var el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        el.setAttribute(key, sanitizeText(String(attrs[key])));
      });
    }
    if (textContent !== undefined) {
      el.textContent = textContent;
    }
    return el;
  }

  // ============================================================
  // THEME TOGGLE
  // ============================================================
  function initThemeToggle() {
    var toggleBtn = document.getElementById('theme-toggle');
    if (!toggleBtn) return;

    var htmlEl = document.documentElement;

    // Determine current theme
    function getCurrentTheme() {
      var stored = readLocalStorage('meridian-theme');
      if (stored === 'dark' || stored === 'light') {
        return stored;
      }
      // Check system preference
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
      return 'light';
    }

    // Apply theme
    function applyTheme(theme) {
      if (theme === 'dark') {
        htmlEl.setAttribute('data-theme', 'dark');
      } else {
        htmlEl.removeAttribute('data-theme');
      }
      writeLocalStorage('meridian-theme', theme);
    }

    // Initialize
    var initialTheme = getCurrentTheme();
    applyTheme(initialTheme);

    // Toggle handler
    toggleBtn.addEventListener('click', function () {
      var current = htmlEl.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      var next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });

    // Keyboard support
    toggleBtn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleBtn.click();
      }
    });

    // Listen for system preference changes
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
        // Only auto-change if user hasn't explicitly set a preference
        var stored = readLocalStorage('meridian-theme');
        if (!stored) {
          applyTheme(e.matches ? 'dark' : 'light');
        }
      });
    }
  }

  // ---- LocalStorage helpers (safe) ----
  function readLocalStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function writeLocalStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      // Storage unavailable; silently fail
    }
  }

  // ============================================================
  // MOBILE MENU
  // ============================================================
  function initMobileMenu() {
    var toggleBtn = document.getElementById('mobile-menu-toggle');
    if (!toggleBtn) return;

    var mainNav = document.getElementById('main-nav');
    if (!mainNav) return;

    // Create mobile overlay menu
    var overlay = createElement('div');
    overlay.className = 'mobile-menu-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Navigation menu');
    overlay.id = 'mobile-menu-overlay';

    // Clone navigation links into mobile overlay
    var navList = mainNav.querySelector('.nav-list');
    if (navList) {
      var clonedList = navList.cloneNode(true);
      overlay.appendChild(clonedList);
    }

    document.body.appendChild(overlay);

    var isOpen = false;

    function openMenu() {
      isOpen = true;
      overlay.classList.add('is-open');
      toggleBtn.setAttribute('aria-expanded', 'true');
      toggleBtn.setAttribute('aria-label', 'Close menu');
      document.body.style.overflow = 'hidden';

      // Focus first nav link
      var firstLink = overlay.querySelector('.nav-link');
      if (firstLink) {
        firstLink.focus();
      }
    }

    function closeMenu() {
      isOpen = false;
      overlay.classList.remove('is-open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.setAttribute('aria-label', 'Open menu');
      document.body.style.overflow = '';
      toggleBtn.focus();
    }

    toggleBtn.addEventListener('click', function () {
      if (isOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    // Close menu on link click
    overlay.addEventListener('click', function (e) {
      var link = e.target.closest('.nav-link');
      if (link) {
        closeMenu();
      }
    });

    // Close on Escape key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) {
        closeMenu();
      }
    });

    // Close menu when resizing past mobile breakpoint
    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (window.innerWidth > 768 && isOpen) {
          closeMenu();
        }
      }, 150);
    });
  }

  // ============================================================
  // SMOOTH SCROLL
  // ============================================================
  function initSmoothScroll() {
    document.addEventListener('click', function (e) {
      var link = e.target.closest('a[href^="#"]');
      if (!link) return;

      var href = link.getAttribute('href');
      if (!href || href === '#' || href === '#main-content') return;

      var targetId = href.substring(1);
      var target = document.getElementById(targetId);
      if (!target) return;

      e.preventDefault();

      var headerHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-height'), 10) || 72;
      var targetPosition = target.getBoundingClientRect().top + window.pageYOffset - headerHeight - 20;

      window.scrollTo({
        top: targetPosition,
        behavior: 'smooth'
      });

      // Update URL without jumping
      try {
        history.pushState(null, null, href);
      } catch (err) {
        // Silently fail
      }
    });
  }

  // ============================================================
  // SCROLL REVEAL ANIMATIONS (IntersectionObserver)
  // ============================================================
  function initScrollReveal() {
    var revealElements = document.querySelectorAll('.reveal');
    if (revealElements.length === 0) return;

    if (!('IntersectionObserver' in window)) {
      // Fallback: show all elements immediately
      revealElements.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -40px 0px'
    });

    revealElements.forEach(function (el) {
      observer.observe(el);
    });
  }

  // ============================================================
  // COUNTER ANIMATION
  // ============================================================
  function initCounterAnimation() {
    var counters = document.querySelectorAll('.stat-number[data-count]');
    if (counters.length === 0) return;

    if (!('IntersectionObserver' in window)) {
      counters.forEach(function (el) {
        var target = parseInt(el.getAttribute('data-count'), 10);
        el.textContent = target;
      });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    counters.forEach(function (el) {
      observer.observe(el);
    });

    function animateCounter(el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      var duration = 1500;
      var startTime = null;

      function step(timestamp) {
        if (!startTime) startTime = timestamp;
        var progress = Math.min((timestamp - startTime) / duration, 1);
        // Ease out cubic
        var eased = 1 - Math.pow(1 - progress, 3);
        var current = Math.floor(eased * target);
        el.textContent = current;
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = target;
        }
      }

      requestAnimationFrame(step);
    }
  }

  // ============================================================
  // HEADER SCROLL BEHAVIOR
  // ============================================================
  function initHeaderScroll() {
    var header = document.querySelector('.site-header');
    if (!header) return;

    var lastScroll = 0;
    var ticking = false;

    window.addEventListener('scroll', function () {
      if (!ticking) {
        requestAnimationFrame(function () {
          var currentScroll = window.pageYOffset;

          if (currentScroll > 100) {
            header.style.boxShadow = 'var(--shadow-sm)';
          } else {
            header.style.boxShadow = 'none';
          }

          lastScroll = currentScroll;
          ticking = false;
        });
        ticking = true;
      }
    });
  }

  // ============================================================
  // CONTACT FORM VALIDATION
  // ============================================================
  function initContactForm() {
    var form = document.getElementById('contact-form');
    if (!form) return;

    // Email regex for basic validation
    var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function validateField(input, errorEl) {
      var value = input.value.trim();
      var isValid = true;
      var errorMsg = '';

      if (input.hasAttribute('required') && !value) {
        isValid = false;
        errorMsg = 'This field is required.';
      } else if (input.type === 'email' && value && !emailRegex.test(value)) {
        isValid = false;
        errorMsg = 'Please enter a valid email address.';
      }

      if (errorEl) {
        errorEl.textContent = isValid ? '' : errorMsg;
      }

      if (isValid) {
        input.classList.remove('error');
      } else {
        input.classList.add('error');
      }

      return isValid;
    }

    // Real-time validation on blur
    var nameInput = document.getElementById('form-name');
    var emailInput = document.getElementById('form-email');
    var messageInput = document.getElementById('form-message');
    var nameError = document.getElementById('name-error');
    var emailError = document.getElementById('email-error');
    var messageError = document.getElementById('message-error');

    if (nameInput) {
      nameInput.addEventListener('blur', function () {
        validateField(nameInput, nameError);
      });
      nameInput.addEventListener('input', function () {
        if (nameInput.classList.contains('error')) {
          validateField(nameInput, nameError);
        }
      });
    }

    if (emailInput) {
      emailInput.addEventListener('blur', function () {
        validateField(emailInput, emailError);
      });
      emailInput.addEventListener('input', function () {
        if (emailInput.classList.contains('error')) {
          validateField(emailInput, emailError);
        }
      });
    }

    if (messageInput) {
      messageInput.addEventListener('blur', function () {
        validateField(messageInput, messageError);
      });
      messageInput.addEventListener('input', function () {
        if (messageInput.classList.contains('error')) {
          validateField(messageInput, messageError);
        }
      });
    }

    // Form submission
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var isNameValid = validateField(nameInput, nameError);
      var isEmailValid = validateField(emailInput, emailError);
      var isMessageValid = validateField(messageInput, messageError);

      if (!isNameValid || !isEmailValid || !isMessageValid) {
        // Focus first invalid field
        if (!isNameValid) nameInput.focus();
        else if (!isEmailValid) emailInput.focus();
        else if (!isMessageValid) messageInput.focus();
        return;
      }

      // Collect and sanitize form data
      var formData = {
        name: sanitizeText(nameInput.value.trim()),
        email: sanitizeText(emailInput.value.trim()),
        projectType: sanitizeText(document.getElementById('form-project-type').value),
        budget: sanitizeText(document.getElementById('form-budget').value),
        message: sanitizeText(messageInput.value.trim())
      };

      // Log form data (in production, send to server)
      // Using textContent-safe logging
      var logContainer = document.getElementById('form-success');
      if (logContainer) {
        logContainer.style.display = 'flex';
      }

      // Reset form
      form.reset();

      // Remove error classes
      var errorInputs = form.querySelectorAll('.form-input');
      errorInputs.forEach(function (el) {
        el.classList.remove('error');
      });

      // Scroll success message into view
      if (logContainer) {
        logContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  // ============================================================
  // CURRENT YEAR (Footer)
  // ============================================================
  function initCurrentYear() {
    var yearEl = document.getElementById('current-year');
    if (yearEl) {
      yearEl.textContent = new Date().getFullYear();
    }
  }

  // ============================================================
  // INITIALIZE EVERYTHING
  // ============================================================
  document.addEventListener('DOMContentLoaded', function () {
    initThemeToggle();
    initMobileMenu();
    initSmoothScroll();
    initScrollReveal();
    initCounterAnimation();
    initHeaderScroll();
    initContactForm();
    initCurrentYear();
  });

})();
