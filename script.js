(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const root = document.documentElement;
  const themeBtn = $('#themeToggle');

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    const isLight = theme === 'light';
    if (themeBtn) themeBtn.setAttribute('aria-checked', String(isLight));
  }

  function getSavedTheme() {
    try {
      return localStorage.getItem('theme');
    } catch (e) {
      return null;
    }
  }

  const systemPrefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  applyTheme(getSavedTheme() || (systemPrefersLight ? 'light' : 'dark'));

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next);
      try {
        localStorage.setItem('theme', next);
      } catch (e) { /* ignore */ }
    });
  }

  const navToggle = $('#navToggle');
  const navLinks = $('#navLinks');

  if (navToggle && navLinks) {
    const setMenuOpen = (open) => {
      navLinks.classList.toggle('open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };

    navToggle.addEventListener('click', () => {
      setMenuOpen(!navLinks.classList.contains('open'));
    });

    $$('a', navLinks).forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });
  }

  const clockEl = $('#localClock');

  if (clockEl) {
    const clockFormat = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Dhaka',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });

    const updateClock = () => {
      clockEl.textContent = clockFormat.format(new Date());
    };

    updateClock();
    setInterval(updateClock, 1000);
  }

  const filterButtons = $$('.filter-btn');
  const projectCards = $$('.bento .card');

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;

      filterButtons.forEach((btn) => {
        const active = btn === button;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      projectCards.forEach((card) => {
        const show = filter === 'all' || card.dataset.category === filter;
        card.classList.toggle('is-hidden', !show);
      });
    });
  });

  // ---------- Count-up achievements ----------
  const countEls = $$('.achv-stat[data-count]');
  const COUNT_DURATION = 2200;

  function countUp(el) {
    const target = Number(el.dataset.count);
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / COUNT_DURATION, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(eased * target);

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  }

  if (reduceMotion || !('IntersectionObserver' in window)) {
    countEls.forEach((el) => { el.textContent = el.dataset.count; });
  } else {
    countEls.forEach((el) => { el.textContent = '0'; });

    const countObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        countUp(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.6 });

    countEls.forEach((el) => countObserver.observe(el));
  }

  // ---------- Terminal ----------
  const termToggle = $('#termToggle');
  const termPanel = $('#termPanel');
  const termClose = $('#termClose');
  const termForm = $('#termForm');
  const termInput = $('#termInput');
  const termOutput = $('#termOutput');

  if (termToggle && termPanel) {
    const setTermOpen = (open) => {
      termPanel.classList.toggle('open', open);
      termToggle.setAttribute('aria-expanded', String(open));
      if (open && termInput) termInput.focus();
    };

    termToggle.addEventListener('click', () => {
      setTermOpen(!termPanel.classList.contains('open'));
    });

    if (termClose) {
      termClose.addEventListener('click', () => setTermOpen(false));
    }
  }

  if (termForm && termInput && termOutput) {
    const commandHistory = [];
    let historyIndex = 0;

    function print(text, cls = '') {
      const line = document.createElement('p');
      line.className = 'term-line ' + cls;
      line.textContent = text;
      termOutput.appendChild(line);
      termOutput.scrollTop = termOutput.scrollHeight;
    }

    function scrollToSection(selector) {
      const target = $(selector);
      if (target) {
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }

    const sectionCommands = {
      about: '#about',
      projects: '#projects',
      skills: '#skills',
      experience: '#experience',
      education: '#timeline',
      achievements: '#achievements',
      writing: '#blog',
      contact: '#contact'
    };

    const commands = {
      help() {
        print('Available commands:');
        print('  about, projects, skills, experience, education, achievements, writing, contact');
        print('  whoami, date, theme, clear, help');
        print('  Tip: try "sudo hire-me"');
      },
      whoami() {
        print('Jahidul Alam Fahim (Fahim): student, problem solver, open source enthusiast.');
      },
      date() {
        const dhaka = new Date().toLocaleString('en-GB', {
          timeZone: 'Asia/Dhaka',
          dateStyle: 'full',
          timeStyle: 'medium'
        });
        print(dhaka + ' (Dhaka time)');
      },
      theme() {
        const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        applyTheme(next);
        try {
          localStorage.setItem('theme', next);
        } catch (e) { /* ignore */ }
        print('Theme switched to ' + next + '.');
      },
      clear() {
        termOutput.textContent = '';
      },
      'sudo hire-me'() {
        print("Access granted. Let's talk: jahidulalamfahim990@gmail.com");
      }
    };

    Object.keys(sectionCommands).forEach((name) => {
      commands[name] = () => {
        print('Opening ' + name + '...');
        scrollToSection(sectionCommands[name]);
      };
    });

    function runCommand(raw) {
      const input = raw.trim();
      if (!input) return;

      print('$ ' + input, 'term-cmd');
      commandHistory.push(input);
      historyIndex = commandHistory.length;

      const key = input.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(commands, key)) {
        commands[key]();
      } else {
        print('Command not found: ' + input + '. Type help to see options.', 'term-error');
      }
    }

    termForm.addEventListener('submit', (e) => {
      e.preventDefault();
      runCommand(termInput.value);
      termInput.value = '';
    });

    termInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' && commandHistory.length) {
        e.preventDefault();
        historyIndex = Math.max(0, historyIndex - 1);
        termInput.value = commandHistory[historyIndex];
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        historyIndex = Math.min(commandHistory.length, historyIndex + 1);
        termInput.value = commandHistory[historyIndex] || '';
      } else if (e.key === 'Escape') {
        termInput.value = '';
      }
    });
  }
    // ---------- Scramble section titles ----------
  const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+?/<>';
  const titleEls = $$('.section-title');

  function scrambleTitle(el) {
    // Only the words after the number (for example " Projects") are scrambled
    const textNode = Array.from(el.childNodes).find(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim()
    );
    if (!textNode) return;

    const finalText = textNode.textContent;
    const duration = 900; // milliseconds
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const revealed = Math.floor(progress * finalText.length);
      let output = '';

      for (let i = 0; i < finalText.length; i += 1) {
        const char = finalText[i];
        if (i < revealed || char === ' ') {
          output += char;
        } else {
          output += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        }
      }

      textNode.textContent = progress < 1 ? output : finalText;

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  }

  if (!reduceMotion && 'IntersectionObserver' in window) {
    const scrambleObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        scrambleTitle(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.5 });

    titleEls.forEach((el) => scrambleObserver.observe(el));
  }

    // ---------- Konami code easter egg ----------
  const KONAMI = [
    'arrowup', 'arrowup', 'arrowdown', 'arrowdown',
    'arrowleft', 'arrowright', 'arrowleft', 'arrowright',
    'b', 'a'
  ];
  const gameToast = $('#gameToast');
  let recentKeys = [];
  let toastTimer = null;

  function showGameToast(text) {
    if (!gameToast) return;
    gameToast.textContent = text;
    gameToast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => gameToast.classList.remove('is-visible'), 3000);
  }

  document.addEventListener('keydown', (e) => {
    // Ignore key presses while typing in the terminal or the contact form
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    recentKeys.push(e.key.toLowerCase());
    recentKeys = recentKeys.slice(-KONAMI.length);

    if (recentKeys.join(',') !== KONAMI.join(',')) return;

    recentKeys = [];
    const isOn = document.body.classList.toggle('game-mode');
    showGameToast(isOn ? 'GAME MODE ON: +30 lives' : 'GAME MODE OFF');

    if (isOn && !reduceMotion) {
      document.body.classList.add('game-flash');
      setTimeout(() => document.body.classList.remove('game-flash'), 1200);
    }
  });
  
  // ---------- Typing animation ----------
  const typedEl = $('#typed');
  const phrases = [
    'Open Source Enthusiast',
    'Problem Solver',
    'Tech Geek',
    'Gaming Enthusiast'
  ];

  function startTyping() {
    let phraseIndex = 0;
    let charIndex = 0;
    let deleting = false;

    function tick() {
      const current = phrases[phraseIndex];

      if (!deleting) {
        charIndex += 1;
        typedEl.textContent = current.slice(0, charIndex);

        if (charIndex === current.length) {
          deleting = true;
          setTimeout(tick, 1600);
        } else {
          setTimeout(tick, 90);
        }
      } else {
        charIndex -= 1;
        typedEl.textContent = current.slice(0, charIndex);

        if (charIndex === 0) {
          deleting = false;
          phraseIndex = (phraseIndex + 1) % phrases.length;
          setTimeout(tick, 400);
        } else {
          setTimeout(tick, 45);
        }
      }
    }

    tick();
  }

  if (typedEl) {
    if (reduceMotion) {
      typedEl.textContent = phrases[0];
    } else {
      startTyping();
    }
  }

  // ---------- Scroll progress & timelines ----------
  const progressBar = $('#scrollProgress');
  const timelineList = $('#timelineList');
  const timelineFill = $('#timelineFill');
  const horizontalTimelines = $$('.htimeline');

  function updateHorizontalTimelines() {
    const vh = window.innerHeight;
    horizontalTimelines.forEach((timeline) => {
      const fill = $('.htimeline-fill', timeline);
      if (!fill) return;
      const top = timeline.getBoundingClientRect().top;
      const progress = (vh * 0.9 - top) / (vh * 0.6);
      fill.style.width = (Math.min(Math.max(progress, 0), 1) * 100) + '%';
    });
  }

  function updateOnScroll() {
    updateHorizontalTimelines();
    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - doc.clientHeight;
    const percent = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
    if (progressBar) progressBar.style.width = percent + '%';

    if (timelineList && timelineFill) {
      const rect = timelineList.getBoundingClientRect();
      const startLine = window.innerHeight * 0.6;
      const drawn = rect.height > 0 ? (startLine - rect.top) / rect.height : 0;
      const clamped = Math.min(Math.max(drawn, 0), 1);
      timelineFill.style.height = (clamped * 100) + '%';
    }
  }

  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      window.requestAnimationFrame(() => {
        updateOnScroll();
        scrollTicking = false;
      });
      scrollTicking = true;
    }
  }, { passive: true });

  window.addEventListener('resize', updateOnScroll);
  updateOnScroll();

  // ---------- Marquees ----------
  const marquees = $$('.marquee');

  function buildMarquee(marquee) {
    const track = $('.marquee-track', marquee);
    if (!track) return;
    const original = $('.marquee-group:not([data-clone])', track);
    if (!original) return;

    $$('[data-clone]', track).forEach((node) => node.remove());

    const groupWidth = original.offsetWidth;
    if (groupWidth <= 0) return;

    const copiesPerSet = Math.max(1, Math.ceil(marquee.clientWidth / groupWidth) + 1);

    const setNodes = [original];
    for (let i = 1; i < copiesPerSet; i += 1) {
      const copy = original.cloneNode(true);
      copy.dataset.clone = 'true';
      copy.setAttribute('aria-hidden', 'true');
      track.appendChild(copy);
      setNodes.push(copy);
    }

    setNodes.forEach((node) => {
      const copy = node.cloneNode(true);
      copy.dataset.clone = 'true';
      copy.setAttribute('aria-hidden', 'true');
      track.appendChild(copy);
    });

    const seconds = Math.max((copiesPerSet * groupWidth) / 50, 10);
    marquee.style.setProperty('--duration', seconds + 's');
  }

  function buildAllMarquees() {
    marquees.forEach(buildMarquee);
  }

  buildAllMarquees();

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(buildAllMarquees, 200);
  });

  // ---------- Image fallbacks ----------
  $$('.media-slot').forEach((slot) => {
    const img = $('img', slot);
    if (!img) return;

    const showFallback = () => slot.classList.add('is-fallback');
    img.addEventListener('error', showFallback);
    if (img.complete && img.naturalWidth === 0) showFallback();
  });

  // ---------- Reveal & skill progress ----------
  const revealTargets = $$('.reveal');
  const progressFills = $$('.progress-fill');

  function showElement(el) {
    el.classList.add('visible');
  }

  function fillProgress(el) {
    const value = el.dataset.progress || '0';
    el.style.width = value + '%';
  }

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealTargets.forEach(showElement);
    progressFills.forEach(fillProgress);
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        showElement(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    revealTargets.forEach((el) => revealObserver.observe(el));

    const progressObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        fillProgress(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.5 });

    progressFills.forEach((el) => progressObserver.observe(el));
  }

  // ---------- Custom cursor ----------
  if (finePointer && !reduceMotion) {
    const dot = $('#cursorDot');
    const ring = $('#cursorRing');

    if (dot && ring) {
      document.body.classList.add('custom-cursor');

      let mouseX = window.innerWidth / 2;
      let mouseY = window.innerHeight / 2;
      let ringX = mouseX;
      let ringY = mouseY;

      window.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        dot.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%)`;
      }, { passive: true });

      function animateRing() {
        ringX += (mouseX - ringX) * 0.18;
        ringY += (mouseY - ringY) * 0.18;
        ring.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;
        window.requestAnimationFrame(animateRing);
      }
      animateRing();

      const hoverTargets = 'a, button, label, .card, .skill-tag, .timeline-card, .blog-card';

      document.addEventListener('mouseover', (e) => {
        if (e.target.closest(hoverTargets)) ring.classList.add('hover');
      });
      document.addEventListener('mouseout', (e) => {
        if (e.target.closest(hoverTargets)) ring.classList.remove('hover');
      });
    }
  }

  // ---------- Contact form ----------
  const form = $('#contactForm');

  if (form) {
    const RECIPIENT = 'jahidulalamfahim990@gmail.com';
    const statusEl = $('#formStatus');

    const fields = {
      name: $('#name'),
      email: $('#email'),
      message: $('#message')
    };

    const validators = {
      name: (value) =>
        value.trim().length >= 2 ? '' : 'Please enter your name (at least 2 characters).',
      email: (value) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? '' : 'Please enter a valid email address.',
      message: (value) =>
        value.trim().length >= 10 ? '' : 'Your message should be at least 10 characters.'
    };

    function validateField(key) {
      const input = fields[key];
      if (!input) return true;
      const errorEl = $(`#${key}-error`);
      const error = validators[key](input.value);

      if (errorEl) errorEl.textContent = error;
      input.classList.toggle('invalid', Boolean(error));
      input.setAttribute('aria-invalid', String(Boolean(error)));

      return !error;
    }

    Object.keys(fields).forEach((key) => {
      if (fields[key]) {
        fields[key].addEventListener('blur', () => validateField(key));
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const keys = Object.keys(fields);
      const results = keys.map((key) => validateField(key));

      if (results.includes(false)) {
        const firstBad = keys[results.indexOf(false)];
        if (fields[firstBad]) fields[firstBad].focus();
        if (statusEl) {
          statusEl.textContent = 'Please fix the highlighted fields and try again.';
          statusEl.style.color = 'var(--danger)';
        }
        return;
      }

      const name = fields.name.value.trim();
      const email = fields.email.value.trim();
      const message = fields.message.value.trim();
      const subjectEl = $('#subject');
      const subject = (subjectEl ? subjectEl.value.trim() : '') || 'Portfolio enquiry';

      const body = [
        'Hi Fahim,',
        '',
        message,
        '',
        `— ${name}`,
        `Reply to: ${email}`
      ].join('\n');

      const mailto =
        `mailto:${RECIPIENT}` +
        `?subject=${encodeURIComponent(subject)}` +
        `&body=${encodeURIComponent(body)}`;

      if (statusEl) {
        statusEl.style.color = 'var(--accent)';
        statusEl.textContent = 'Opening your mail app...';
      }
      window.location.href = mailto;
    });
  }
})();