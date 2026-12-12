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
  const termForm = $('#termForm');
  const termInput = $('#termInput');
  const termOutput = $('#termOutput');
  const secretModal = $('#secretModal');
  const secretClose = $('#secretClose');

  if (termForm && termInput && termOutput) {
    const commandHistory = [];
    let historyIndex = 0;
    let idleHintTimer = null;

    // Rotating placeholder hints
    const starterHints = ['type "help" to begin', 'try "ls" to look around', 'try "whoami"'];
    let hintIndex = 0;
    termInput.placeholder = starterHints[hintIndex];

    const hintTimer = setInterval(() => {
      if (document.activeElement === termInput) return; // don't change while typing
      hintIndex = (hintIndex + 1) % starterHints.length;
      termInput.placeholder = starterHints[hintIndex];
    }, 3000);

    // Pulsing glow and arrow until the visitor types their first command
    const termWindow = $('#termWindow');
    const termCue = $('#termCue');
    if (termWindow && !reduceMotion) termWindow.classList.add('is-inviting');

    function dismissCues() {
      if (termWindow) termWindow.classList.remove('is-inviting');
      if (termCue) termCue.classList.add('is-hidden');
      clearInterval(hintTimer);
    }

    // Adds a line of text. textContent keeps visitor input as plain text.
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

    function openSecretModal() {
      if (!secretModal) return;
      termInput.blur();
      secretModal.hidden = false;
      if (secretClose) secretClose.focus();
    }

    function closeSecretModal() {
      if (!secretModal) return;
      secretModal.hidden = true;
      termInput.focus();
    }

    if (secretClose) secretClose.addEventListener('click', closeSecretModal);
    if (secretModal) {
      secretModal.addEventListener('click', (e) => {
        if (e.target === secretModal) closeSecretModal();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && secretModal && !secretModal.hidden) closeSecretModal();
    });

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

    // A tiny fake file system. Hidden files only show with ls -a.
    const visibleFiles = {
      'README.md': 'Jahidul Alam Fahim. Type "help" to explore.',
      'skills.txt': 'C, Golang, Rust, ASM, PostgreSQL, Kafka, Docker, Linux',
      'contact.txt': 'jahidulalamfahim990@gmail.com'
    };
    const hiddenFiles = {
      '.secret': 'Found it. Type "konami" to see what it unlocks.'
    };

    const commands = {
      help() {
        print('Available commands:');
        print('  about, projects, skills, experience, education, achievements, writing, arcade, contact');
        print('  ls, cat <file>, whoami, date, theme, clear, help');
        print('  Some things are hidden. Explore the filesystem to find them.');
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
      ls(args) {
        const showHidden = args.includes('-a') || args.includes('-la') || args.includes('-al');
        const names = Object.keys(visibleFiles);
        if (showHidden) names.push(...Object.keys(hiddenFiles));
        print(names.join('   '));
      },
      konami() {
        print('Secret unlocked. Read the instructions on screen.', 'term-cmd');
        openSecretModal();
      },
      snake() {
        print('Launching Snake...', 'term-cmd');
        document.dispatchEvent(new CustomEvent('arcade:start'));
      },
      'sudo hire-me'() {
        print("Access granted. Let's talk: jahidulalamfahim990@gmail.com");
      }
    };
    commands.play = commands.snake;
    commands.arcade = commands.snake;

    // Build one command per section automatically
    Object.keys(sectionCommands).forEach((name) => {
      commands[name] = () => {
        print('Opening ' + name + '...');
        scrollToSection(sectionCommands[name]);
      };
    });

    function cat(args) {
      const name = args[0];
      if (!name) {
        print('cat: missing file name', 'term-error');
        return;
      }
      const content = Object.prototype.hasOwnProperty.call(visibleFiles, name)
        ? visibleFiles[name]
        : Object.prototype.hasOwnProperty.call(hiddenFiles, name)
          ? hiddenFiles[name]
          : null;

      if (content) {
        print(content);
      } else {
        print('cat: ' + name + ': No such file or directory', 'term-error');
      }
    }

    function runCommand(raw) {
      const input = raw.trim();
      if (!input) return;

      print('$ ' + input, 'term-cmd');
      commandHistory.push(input);
      historyIndex = commandHistory.length;

      const fullKey = input.toLowerCase();
      const [name, ...args] = fullKey.split(/\s+/);

      if (name === 'cat') {
        cat(args);
      } else if (Object.prototype.hasOwnProperty.call(commands, fullKey)) {
        // Multi-word commands such as "sudo hire-me"
        commands[fullKey]([]);
      } else if (Object.prototype.hasOwnProperty.call(commands, name)) {
        // Single-word commands receive their arguments, such as "-a" for ls
        commands[name](args);
      } else {
        print('Command not found: ' + input + '. Type help to see options.', 'term-error');
      }
    }

    // Nudge a quiet visitor once, then stop
    idleHintTimer = setTimeout(() => {
      print("psst... type 'ls -a' to look around.", 'term-hint');
    }, 1000);

    termForm.addEventListener('submit', (e) => {
      e.preventDefault();
      clearTimeout(idleHintTimer);
      dismissCues();
      runCommand(termInput.value);
      termInput.value = '';
    });

    // Up and down arrows recall previous commands. Escape clears the input.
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
    const duration = 900;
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

  // ---------- Snake game (floating window) ----------
  const snakeCanvas = $('#snakeCanvas');
  const gameWindow = $('#snakeWindow');

  if (snakeCanvas && gameWindow) {
    const ctx = snakeCanvas.getContext('2d');
    const scoreEl = $('#snakeScore');
    const bestEl = $('#snakeBest');
    const startBtn = $('#snakeStart');
    const closeBtn = $('#snakeClose');
    const invite = $('#snakeInvite');
    const dirButtons = $$('.arcade-btn');

    const GRID = 15;
    const CELL = snakeCanvas.width / GRID;
    const TICK_MS = 130;
    const BEST_KEY = 'snakeBestScore';

    let snake, direction, nextDirection, food, score, timer;
    let state = 'ready';
    let best = 0;
    let inviteShown = false;
    let inviteTimer = null;

    try {
      best = Number(localStorage.getItem(BEST_KEY)) || 0;
    } catch (e) { /* storage blocked */ }
    if (bestEl) bestEl.textContent = best;

    const isOpen = () => !gameWindow.hidden;

    function resetGame() {
      const mid = Math.floor(GRID / 2);
      snake = [{ x: mid, y: mid }, { x: mid - 1, y: mid }, { x: mid - 2, y: mid }];
      direction = { x: 1, y: 0 };
      nextDirection = direction;
      score = 0;
      if (scoreEl) scoreEl.textContent = score;
      placeFood();
    }

    function placeFood() {
      let spot;
      do {
        spot = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
      } while (snake.some((part) => part.x === spot.x && part.y === spot.y));
      food = spot;
    }

    // Read theme colours so the board matches light and dark mode
    function cssVar(name) {
      return getComputedStyle(root).getPropertyValue(name).trim();
    }

    const OVERLAY_TEXT = { ready: 'Press start', paused: 'Paused', over: 'Game over' };

    function draw() {
      if (!ctx) return;
      ctx.fillStyle = cssVar('--bg') || '#111111';
      ctx.fillRect(0, 0, snakeCanvas.width, snakeCanvas.height);

      ctx.fillStyle = cssVar('--warning') || '#f59e0b';
      ctx.fillRect(food.x * CELL + 3, food.y * CELL + 3, CELL - 6, CELL - 6);

      ctx.fillStyle = cssVar('--accent') || '#10b981';
      snake.forEach((part, i) => {
        ctx.globalAlpha = i === 0 ? 1 : 0.7;
        ctx.fillRect(part.x * CELL + 1, part.y * CELL + 1, CELL - 2, CELL - 2);
      });
      ctx.globalAlpha = 1;

      if (OVERLAY_TEXT[state]) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fillRect(0, 0, snakeCanvas.width, snakeCanvas.height);
        ctx.fillStyle = '#ffffff';
        ctx.font = '600 18px ' + (cssVar('--font-mono') || 'monospace');
        ctx.textAlign = 'center';
        ctx.fillText(OVERLAY_TEXT[state], snakeCanvas.width / 2, snakeCanvas.height / 2);
      }
    }

    function tick() {
      direction = nextDirection;
      const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };

      const hitWall = head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID;
      const hitSelf = snake.some((part) => part.x === head.x && part.y === head.y);

      if (hitWall || hitSelf) {
        endGame();
        return;
      }

      snake.unshift(head);

      if (head.x === food.x && head.y === food.y) {
        score += 1;
        if (scoreEl) scoreEl.textContent = score;
        placeFood();
      } else {
        snake.pop();
      }

      draw();
    }

    function endGame() {
      clearInterval(timer);
      state = 'over';
      if (score > best) {
        best = score;
        if (bestEl) bestEl.textContent = best;
        try {
          localStorage.setItem(BEST_KEY, String(best));
        } catch (e) { /* ignore */ }
      }
      if (startBtn) startBtn.textContent = 'Play again';
      draw();
    }

    function startGame() {
      resetGame();
      state = 'playing';
      if (startBtn) startBtn.textContent = 'Pause';
      draw();
      clearInterval(timer);
      timer = setInterval(tick, TICK_MS);
    }

    function togglePause() {
      if (state === 'playing') {
        clearInterval(timer);
        state = 'paused';
        if (startBtn) startBtn.textContent = 'Resume';
        draw();
      } else if (state === 'paused') {
        state = 'playing';
        if (startBtn) startBtn.textContent = 'Pause';
        timer = setInterval(tick, TICK_MS);
      }
    }

    function playOrToggle() {
      if (state === 'playing' || state === 'paused') togglePause();
      else startGame();
    }

    // Turn only if it doesn't reverse straight into the snake
    function setDirection(x, y) {
      if (direction.x + x === 0 && direction.y + y === 0) return;
      nextDirection = { x, y };
    }

    function openGame(autoStart = false) {
      clearTimeout(inviteTimer);
      gameWindow.hidden = false;
      if (invite) invite.hidden = true;

      if (autoStart) {
        if (state === 'paused') togglePause();
        else if (state !== 'playing') startGame();
      } else {
        draw();
      }
    }

    function scheduleInvite(delay) {
      if (!invite) return;
      clearTimeout(inviteTimer);
      inviteTimer = setTimeout(() => {
        if (!isOpen()) {
          invite.hidden = false;
        }
      }, delay);
    }

    function closeGame() {
      if (state === 'playing') togglePause();
      gameWindow.hidden = true;
      scheduleInvite(2000);
    }

    // Show the invite once the visitor has scrolled past the hero
    function checkInvite() {
      if (!invite || inviteShown || isOpen()) return;
      if (window.scrollY > window.innerHeight * 0.8) {
        invite.hidden = false;
        inviteShown = true;
      }
    }

    const KEY_MAP = {
      arrowup: [0, -1], w: [0, -1],
      arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0],
      arrowright: [1, 0], d: [1, 0]
    };

    document.addEventListener('keydown', (e) => {
      if (!isOpen()) return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      const key = e.key.toLowerCase();

      if (key === 'escape') {
        closeGame();
        return;
      }

      if (key === ' ') {
        e.preventDefault();
        playOrToggle();
        return;
      }

      if (KEY_MAP[key] && state === 'playing') {
        e.preventDefault();
        setDirection(...KEY_MAP[key]);
      }
    });

    if (invite) invite.addEventListener('click', () => openGame(false));
    if (closeBtn) closeBtn.addEventListener('click', closeGame);
    if (startBtn) startBtn.addEventListener('click', playOrToggle);
    window.addEventListener('scroll', checkInvite, { passive: true });

    const DIR_MAP = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    dirButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = DIR_MAP[btn.dataset.dir];
        if (dir && state === 'playing') setDirection(...dir);
      });
    });

    // The terminal's "snake" command opens the window and starts the game
    document.addEventListener('arcade:start', () => openGame(true));

    resetGame();
    draw();
  }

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