(() => {
  'use strict';

  const docEl = document.documentElement;
  const hero = document.querySelector('.hero');
  const heroCopyEl = hero.querySelector('.hero-copy');
  const heroStageEl = hero.querySelector('.hero-stage');
  const heroPhoto = hero.querySelector('.hero-device-primary .screen img');
  const heroVideo = document.querySelector('#hero-video');
  const heroToggle = document.querySelector('.hero-clip-toggle');
  const vision = document.querySelector('.vision');
  const visionLead = document.querySelector('.js-words');
  const waveEl = vision?.querySelector('.vision-wave');
  const waveTiles = [...document.querySelectorAll('.wave-tile')];
  const listenStory = document.querySelector('.listen-story');
  const listenPin = listenStory?.querySelector('.listen-pin');
  const listenTrack = document.querySelector('.listen-track');
  const listenPanels = [...document.querySelectorAll('.listen-panel')];
  const listenDots = [...document.querySelectorAll('.listen-dot')];
  const demo = document.querySelector('.demo');
  const demoIntro = demo.querySelector('.demo-intro');
  const demoWords = [...demo.querySelectorAll('.demo-word')];
  const chapterIndex = demo.querySelector('.chapter-index');
  const stickyStage = demo.querySelector('.sticky-stage');
  const slot = demo.querySelector('.stage-slot');
  const scenery = demo.querySelector('.scenery');
  const companionImg = demo.querySelector('.companion-img');
  const chapterLinks = [...demo.querySelectorAll('.chapter-links a')];
  const mainNavLinks = [...document.querySelectorAll('.main-nav a')];
  const mobileMenu = document.querySelector('#mobile-menu');
  const navToggle = document.querySelector('.nav-toggle');
  const mobileNavLinks = [...document.querySelectorAll('.mobile-menu-links a')];
  const deepDive = document.querySelector('.deep-dive');
  const accItems = [...document.querySelectorAll('.acc-item')];
  const footer = document.querySelector('.site-footer');
  const slider = document.querySelector('#lyric-time');
  const timeLabel = document.querySelector('label[for="lyric-time"]');
  const timeOutput = document.querySelector('output[for="lyric-time"]');
  const lyricStills = ['lyrics-anfang.jpg', 'lyrics.jpg', 'lyrics-ende.jpg'];

  const sectionIds = ['ueberblick', 'erleben', 'demo', 'features'];
  const sectionEls = sectionIds.map(id => ({ id, el: document.getElementById(id) }));

  const wide = matchMedia('(min-width: 901px) and (min-height: 580px)');
  const listenTall = matchMedia('(min-height: 520px)');
  const narrow = matchMedia('(max-width: 900px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(pointer: fine)');

  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = v => v * v * (3 - 2 * v);
  const easeOutCubic = v => 1 - Math.pow(1 - v, 3);
  const easeOutBack = v => {
    const c1 = 1.65;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2);
  };

  /* ---------------------------------------------------------------
   * Mobile Floating Glass Navigation Drawer
   * --------------------------------------------------------------- */
  let menuOpen = false;
  let menuHideTimer = 0;

  function setMenuOpen(open, restoreFocus = false) {
    if (!mobileMenu || !navToggle) return;
    if (open === menuOpen) return;
    menuOpen = open;
    clearTimeout(menuHideTimer);

    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    mobileMenu.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('menu-open', open);

    if (open) {
      mobileMenu.hidden = false;
      requestAnimationFrame(() => {
        if (menuOpen) mobileMenu.classList.add('is-open');
      });
    } else {
      mobileMenu.classList.remove('is-open');
      menuHideTimer = setTimeout(() => {
        if (!menuOpen) mobileMenu.hidden = true;
      }, 300);
      if (restoreFocus) navToggle.focus();
    }
  }

  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', () => setMenuOpen(!menuOpen));
    mobileMenu.addEventListener('click', event => {
      if (event.target.hasAttribute('data-menu-close')) {
        setMenuOpen(false, true);
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menuOpen) {
        setMenuOpen(false, true);
      }
    });
  }

  /* ---------------------------------------------------------------
   * Responsive, silky smooth scrolling (Desktop wheel + universal anchor scroll)
   * --------------------------------------------------------------- */
  const smoothScroll = (() => {
    let enabled = false;
    let running = false;
    let rafId = 0;
    let lastTime = 0;
    let currentY = window.scrollY;
    let targetY = window.scrollY;
    let expectedY = window.scrollY;
    let lastProgrammaticTime = 0;
    let lastWheelTime = 0;
    let lastWheelDir = 0;
    let streak = 0;
    let dampRate = 13.5;

    const maxScroll = () => Math.max(0, docEl.scrollHeight - window.innerHeight);

    function hasScrollableAncestor(el, deltaY) {
      let node = el;
      while (node && node !== document.body && node !== docEl) {
        if (node.tagName === 'DIALOG' && node.open) return true;
        const style = getComputedStyle(node);
        const overflowY = style.overflowY;
        if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 2) {
          if (deltaY < 0 && node.scrollTop > 0) return true;
          if (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) return true;
        }
        node = node.parentElement;
      }
      return false;
    }

    function stop() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      running = false;
    }

    function step(now) {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const limit = maxScroll();
      targetY = clamp(targetY, 0, limit);

      const factor = 1 - Math.exp(-dt * dampRate);
      currentY += (targetY - currentY) * factor;

      if (Math.abs(targetY - currentY) < 0.45) {
        currentY = targetY;
        running = false;
        rafId = 0;
      }

      window.scrollTo(0, currentY);
      expectedY = window.scrollY;
      lastProgrammaticTime = now;
      wakeTicker();

      if (running) {
        rafId = requestAnimationFrame(step);
      }
    }

    function start() {
      if (running) return;
      running = true;
      lastTime = performance.now();
      rafId = requestAnimationFrame(step);
    }

    function onWheel(event) {
      if (!enabled || menuOpen || event.ctrlKey || event.metaKey) return;
      if (document.querySelector('dialog[open]')) return;
      if (hasScrollableAncestor(event.target, event.deltaY)) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) * 0.65) return;

      const now = performance.now();
      const dtWheel = now - lastWheelTime;
      let dy = event.deltaY;
      if (dy === 0) return;

      const wheelDeltaY = typeof event.wheelDeltaY === 'number' ? event.wheelDeltaY : 0;
      const isNotchedWheel =
        event.deltaMode !== 0 ||
        (wheelDeltaY !== 0 && Math.abs(wheelDeltaY) % 120 === 0) ||
        Math.abs(dy) >= 48;

      if (event.deltaMode === 1) {
        dy *= 48;
      } else if (event.deltaMode === 2) {
        dy *= window.innerHeight * 0.88;
      } else if (isNotchedWheel && Math.abs(dy) < 55) {
        dy = Math.sign(dy) * 105;
      }

      const dir = Math.sign(dy);
      if (dir === lastWheelDir && dtWheel < 175) {
        streak = Math.min(streak + 1, 7);
      } else {
        streak = 0;
      }
      lastWheelDir = dir;
      lastWheelTime = now;

      let stepDelta;
      if (isNotchedWheel) {
        const mult = 1.55 + streak * 0.14;
        stepDelta = clamp(dy * mult, -560, 560);
        dampRate = 12.5;
      } else {
        const mult = 1.3 + Math.min(streak, 5) * 0.08;
        stepDelta = clamp(dy * mult, -480, 480);
        dampRate = 17.5;
      }

      event.preventDefault();
      if (!running) {
        currentY = window.scrollY;
        targetY = currentY;
      }
      targetY = clamp(targetY + stepDelta, 0, maxScroll());
      start();
    }

    function onNativeScroll() {
      const y = window.scrollY;
      const now = performance.now();
      if (running && Math.abs(y - expectedY) <= 3.5) return;
      if (!running && now - lastProgrammaticTime < 110 && Math.abs(y - expectedY) <= 3.5) return;

      stop();
      currentY = y;
      targetY = y;
      expectedY = y;
      wakeTicker();
    }

    function scrollToY(y) {
      const dest = clamp(y, 0, maxScroll());
      if (!enabled) {
        window.scrollTo({ top: dest, behavior: reduce.matches ? 'auto' : 'smooth' });
        wakeTicker();
        return;
      }
      if (!running) currentY = window.scrollY;
      dampRate = 10.5;
      targetY = dest;
      start();
    }

    function scrollToHash(hash) {
      if (!hash || hash === '#') return false;
      if (hash === '#start') {
        scrollToY(0);
        return true;
      }
      const target = document.getElementById(hash.slice(1));
      if (!target) return false;
      const headerEl = document.querySelector('.masthead');
      const navH = headerEl ? headerEl.offsetHeight : (parseFloat(getComputedStyle(docEl).getPropertyValue('--nav-h')) || 64);
      const chapH = chapterIndex ? chapterIndex.offsetHeight : (parseFloat(getComputedStyle(docEl).getPropertyValue('--chapter-nav-h')) || 54);

      let navOffset = navH;
      if (target.classList.contains('chapter')) {
        navOffset = navH + chapH + (narrow.matches ? 10 : 18);
      } else if (target === listenStory && listenPinned) {
        navOffset = 0;
      } else {
        const smt = parseFloat(getComputedStyle(target).scrollMarginTop);
        if (smt > 0) navOffset = smt;
      }

      const rect = target.getBoundingClientRect();
      const dest = window.scrollY + rect.top - navOffset;
      scrollToY(dest);
      return true;
    }

    function refreshBounds() {
      const limit = maxScroll();
      if (targetY > limit) targetY = limit;
      if (currentY > limit) currentY = limit;
    }

    function setEnabled(active) {
      enabled = active;
      docEl.classList.toggle('smooth-scroll', active);
      if (!active) stop();
      else {
        currentY = window.scrollY;
        targetY = window.scrollY;
        expectedY = window.scrollY;
      }
    }

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scroll', onNativeScroll, { passive: true });
    window.addEventListener('touchstart', () => {
      stop();
      currentY = targetY = expectedY = window.scrollY;
    }, { passive: true });
    window.addEventListener('pointerdown', event => {
      if (event.button === 1 || event.clientX >= docEl.clientWidth - 2) {
        stop();
        currentY = targetY = expectedY = window.scrollY;
      }
    }, { passive: true });
    window.addEventListener('keydown', e => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
        stop();
        currentY = targetY = expectedY = window.scrollY;
      }
    });

    /* Handle anchor links on BOTH desktop and mobile (fixes #start & sticky offsets!) */
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;
      const wasMenuOpen = menuOpen;
      if (wasMenuOpen) setMenuOpen(false);
      const targetExists = hash === '#start' || Boolean(document.getElementById(hash.slice(1)));
      if (!targetExists) return;
      event.preventDefault();
      history.pushState(null, '', hash);
      if (wasMenuOpen) {
        requestAnimationFrame(() => scrollToHash(hash));
      } else {
        scrollToHash(hash);
      }
    });

    return { setEnabled, scrollToY, scrollToHash, refreshBounds };
  })();

  /* Split vision statement into word spans for scroll opacity + rise scrub */
  let wordSpans = [];
  if (visionLead) {
    const words = visionLead.textContent.trim().split(/\s+/);
    visionLead.textContent = '';
    words.forEach((word, idx) => {
      const span = document.createElement('span');
      span.className = 'w';
      span.textContent = word;
      visionLead.append(span);
      if (idx < words.length - 1) visionLead.append(' ');
    });
    wordSpans = [...visionLead.querySelectorAll('.w')];
  }

  /* Pre-read tile radial offsets for the expanding Vision fan & sine ripple */
  const tileMeta = waveTiles.map(el => {
    const offset = Number(el.dataset.offset) || 0;
    const dist = Math.abs(offset);
    const baseY = dist === 1 ? -4 : dist === 2 ? 10 : 26;
    const baseRot = offset * 2.25;
    const baseScale = dist === 1 ? 0.99 : dist === 2 ? 0.94 : 0.88;
    return { el, offset, dist, baseY, baseRot, baseScale };
  });

  const chapters = [...demo.querySelectorAll('.chapter')].map(article => {
    const frame = article.querySelector('.frame');
    const video = frame?.querySelector('video') || article.querySelector('video');
    return {
      article,
      id: article.id,
      home: article.querySelector('.inline-media'),
      frameHome: article.querySelector('.inline-stage') || article.querySelector('.inline-media'),
      copy: article.querySelector('.chapter-copy'),
      tools: article.querySelector('.chapter-tools'),
      frame,
      screen: frame?.querySelector('.screen'),
      photo: frame?.querySelector('.screen img'),
      video,
      defaultVideoSrc: video?.dataset.src || '',
      defaultPoster: video?.getAttribute('poster') || '',
      control: frame?.querySelector('.clip-control') || article.querySelector('.clip-control'),
      caption: frame?.querySelector('.caption-text') || article.querySelector('.caption-text'),
      defaultCaption: (frame?.querySelector('.caption-text') || article.querySelector('.caption-text'))?.textContent || '',
      secondarySrc: article.querySelector('.inline-media')?.dataset.secondary || '',
      choices: [...article.querySelectorAll('.view-picker button')],
      visible: false,
      paused: false,
      still: false,
      pendingTime: null,
      pictureRequest: 0
    };
  });

  const lyricsChapter = chapters.find(c => c.id === 'mitlesen');
  const soundChapter = chapters.find(c => c.id === 'sound');

  let currentChapter = -1;
  let pinned = false;
  let listenPinned = false;
  let heroVisible = true;
  let visionVisible = false;
  let listenVisible = false;

  let heroVideoWanted = true;
  let autoplayBlocked = false;

  /* Blob cache keyed by video asset path (supports seamless switching & seeking) */
  const blobUrlCache = new Map();
  const activeDownloads = new Map();
  const isUnavailable = video => Boolean(!video || video.error || video.dataset.unavailable);

  function setPressed(buttons, activeButton) {
    buttons.forEach(btn => btn.setAttribute('aria-pressed', String(btn === activeButton)));
  }

  function setIcon(button, playing) {
    const use = button?.querySelector('use');
    if (use) use.setAttribute('href', playing ? '#i-pause' : '#i-play');
  }

  function markVideoReady(video) {
    if (!video) return;
    if (video.readyState >= 2) {
      video.classList.add('is-ready');
    }
  }

  function bindReadyListeners(video) {
    if (!video || video.dataset.readyBound) return;
    video.dataset.readyBound = '1';
    const onReady = () => markVideoReady(video);
    video.addEventListener('loadeddata', onReady);
    video.addEventListener('canplay', onReady);
    video.addEventListener('playing', onReady);
  }

  if (heroVideo) bindReadyListeners(heroVideo);
  chapters.forEach(c => c.video && bindReadyListeners(c.video));

  function freezeScreen(chapter) {
    if (reduce.matches || !chapter.screen.getClientRects().length) return null;
    const { video, photo } = chapter;
    if (!video || video.hidden || video.readyState < 2) {
      const clone = photo.cloneNode(false);
      clone.alt = '';
      clone.loading = 'eager';
      return clone;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(video.videoWidth || 640, 640);
    canvas.height = Math.round(canvas.width * (video.videoHeight || 1302) / (video.videoWidth || 640));
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  function reveal(screen, previous, forward = true) {
    screen.querySelector('.previous-surface')?.remove();
    if (!previous || reduce.matches) return;
    previous.className = 'previous-surface';
    previous.setAttribute('aria-hidden', 'true');
    screen.append(previous);
    const endClip = forward ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)';
    const anim = previous.animate(
      [{ clipPath: 'inset(0)' }, { clipPath: endClip }],
      { duration: 420, easing: 'cubic-bezier(0.45, 0, 0.15, 1)', fill: 'forwards' }
    );
    anim.onfinish = () => previous.remove();
  }

  async function changePicture(chapter, file, description, forward = true) {
    const ticket = ++chapter.pictureRequest;
    const img = new Image();
    img.src = `assets/${file}`;
    try { await img.decode(); } catch { return; }
    if (ticket !== chapter.pictureRequest) return;
    const oldSurface = freezeScreen(chapter);
    if (chapter.video) {
      chapter.video.pause();
      chapter.still = true;
      chapter.video.hidden = true;
      updateClipButton(chapter);
    }
    chapter.photo.src = img.src;
    if (description) chapter.photo.alt = description;
    reveal(chapter.screen, oldSurface, forward);
  }

  function ensureSource(video) {
    if (!video) return false;
    const srcPath = video.dataset.src;
    if (!srcPath) return false;
    const cachedUrl = blobUrlCache.get(srcPath);
    if (cachedUrl) {
      if (video.getAttribute('src') !== cachedUrl) {
        video.classList.remove('is-ready');
        video.preload = 'metadata';
        video.src = cachedUrl;
        return false;
      }
      return true;
    }
    if (video.getAttribute('src') === srcPath) {
      return true;
    }
    if (!activeDownloads.has(srcPath)) {
      const controller = new AbortController();
      activeDownloads.set(srcPath, controller);
      downloadVideo(srcPath, controller);
    }
    return false;
  }

  async function downloadVideo(srcPath, controller) {
    try {
      const response = await fetch(srcPath, { signal: controller.signal });
      if (!response.ok) throw new Error('Video unavailable');
      const blob = await response.blob();
      if (controller.signal.aborted || reduce.matches) return;
      const url = URL.createObjectURL(blob);
      blobUrlCache.set(srcPath, url);
      activeDownloads.delete(srcPath);

      if (heroVideo && heroVideo.dataset.src === srcPath) {
        heroVideo.preload = 'metadata';
        heroVideo.src = url;
        syncHeroVideo();
      }
      for (const ch of chapters) {
        if (ch.video && ch.video.dataset.src === srcPath) {
          ch.video.preload = 'metadata';
          ch.video.src = url;
          syncChapterVideo(ch);
        }
      }
    } catch (err) {
      activeDownloads.delete(srcPath);
      if (err.name === 'AbortError') return;
      /* Fallback to direct src (e.g., local file:// or restrictive fetch environment) */
      if (heroVideo && heroVideo.dataset.src === srcPath && !heroVideo.dataset.directTried) {
        heroVideo.dataset.directTried = '1';
        heroVideo.preload = 'metadata';
        heroVideo.src = srcPath;
        syncHeroVideo();
      }
      for (const ch of chapters) {
        if (ch.video && ch.video.dataset.src === srcPath && !ch.video.dataset.directTried) {
          ch.video.dataset.directTried = '1';
          ch.video.preload = 'metadata';
          ch.video.src = srcPath;
          syncChapterVideo(ch);
        }
      }
    }
  }

  function unloadVideo(video) {
    if (!video) return;
    video.pause();
    video.classList.remove('is-ready');
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    delete video.dataset.unavailable;
    delete video.dataset.directTried;
    video.preload = 'none';
    video.hidden = true;
  }

  function updateClipButton(chapter) {
    if (!chapter.control || !chapter.video) return;
    const playing = !chapter.video.paused && !chapter.video.hidden;
    chapter.control.setAttribute('aria-label', `${chapter.defaultCaption} ${playing ? 'pausieren' : 'abspielen'}`);
    setIcon(chapter.control, playing);
  }

  function syncChapterVideo(chapter) {
    const { video, control } = chapter;
    if (!video) return;
    const disabled = reduce.matches || isUnavailable(video);
    if (control) control.hidden = disabled;
    video.hidden = disabled || chapter.still;
    if (video.hidden || !chapter.visible || document.hidden || (pinned && !slot.contains(chapter.frame))) {
      video.pause();
      updateClipButton(chapter);
      return;
    }
    if (!ensureSource(video)) return;
    markVideoReady(video);
    if (chapter.pendingTime !== null && video.readyState >= 1) {
      video.currentTime = chapter.pendingTime;
      chapter.pendingTime = null;
    }
    if (chapter.paused) {
      video.pause();
    } else if (video.paused) {
      video.play().then(() => {
        markVideoReady(video);
        updateClipButton(chapter);
      }).catch(() => {
        autoplayBlocked = true;
        updateClipButton(chapter);
      });
    }
    updateClipButton(chapter);
  }

  function syncHeroVideo() {
    if (!heroVideo || !heroToggle) return;
    const enabled = !reduce.matches && !isUnavailable(heroVideo);
    heroToggle.hidden = !enabled;
    heroToggle.setAttribute('aria-pressed', String(heroVideoWanted));
    heroToggle.querySelector('span').textContent = heroVideoWanted ? 'Albumcover zeigen' : 'Live-Wallpaper';
    setIcon(heroToggle, heroVideoWanted);

    if (heroPhoto) {
      heroPhoto.src = heroVideoWanted ? 'assets/summertime-live.jpg' : 'assets/now-playing.jpg';
      heroPhoto.alt = heroVideoWanted
        ? 'ByFy Now Playing mit animiertem Live-Wallpaper zu Summertime Sadness von Lana Del Rey'
        : 'ByFy Now Playing mit Albumcover zu Blinding Lights von The Weeknd';
    }

    heroVideo.hidden = !enabled || !heroVideoWanted;
    if (heroVideo.hidden || !heroVisible || document.hidden) {
      heroVideo.pause();
      return;
    }
    if (!ensureSource(heroVideo)) return;
    markVideoReady(heroVideo);
    heroVideo.play().then(() => {
      markVideoReady(heroVideo);
    }).catch(() => {
      /* Keep summertime poster cleanly visible and retry on first mobile user touch */
      autoplayBlocked = true;
    });
  }

  /* Retry autoplay on first user gesture if mobile browser / Low Power Mode initially paused video */
  function retryAutoplayOnGesture() {
    if (!autoplayBlocked) return;
    autoplayBlocked = false;
    syncHeroVideo();
    chapters.forEach(syncChapterVideo);
  }
  window.addEventListener('touchstart', retryAutoplayOnGesture, { passive: true });
  window.addEventListener('pointerdown', retryAutoplayOnGesture, { passive: true });

  if (heroToggle && heroVideo) {
    heroToggle.addEventListener('click', () => {
      heroVideoWanted = !heroVideoWanted;
      if (heroVideoWanted && heroVideo.readyState >= 1) heroVideo.currentTime = 0;
      syncHeroVideo();
    });
    heroVideo.addEventListener('loadedmetadata', syncHeroVideo);
    heroVideo.addEventListener('error', () => {
      heroVideo.dataset.unavailable = 'true';
      heroVideoWanted = false;
      syncHeroVideo();
    });
  }

  function updatePresetReading(button, customText) {
    const reading = soundChapter?.tools.querySelector('.preset-reading');
    if (!reading) return;
    if (button) setPressed(soundChapter.choices, button);
    const text = customText || (button && button.dataset.rate ? `${button.dataset.rate} · ${button.dataset.pitch}` : 'Echter Preset-Wechsel im App-Panel');
    if (reading.textContent !== text) reading.textContent = text;
    demo.style.setProperty('--dial-angle', `${button?.dataset.angle || 0}deg`);
  }

  function switchChapterVideo(chapter, videoFile, posterFile, labelText) {
    if (!chapter.video) return;
    const nextSrc = videoFile ? `assets/${videoFile}` : chapter.defaultVideoSrc;
    const nextPoster = posterFile ? `assets/${posterFile}` : chapter.defaultPoster;
    const oldSurface = freezeScreen(chapter);

    chapter.pictureRequest++;
    chapter.still = false;
    chapter.paused = false;
    chapter.pendingTime = 0;
    if (chapter.caption) chapter.caption.textContent = labelText || chapter.defaultCaption;

    if (nextPoster) {
      chapter.video.poster = nextPoster;
      chapter.photo.src = nextPoster;
    }
    if (chapter.video.dataset.src !== nextSrc) {
      chapter.video.pause();
      chapter.video.classList.remove('is-ready');
      chapter.video.dataset.src = nextSrc;
      delete chapter.video.dataset.unavailable;
      delete chapter.video.dataset.directTried;
      const cached = blobUrlCache.get(nextSrc);
      if (cached) {
        chapter.video.src = cached;
        chapter.video.currentTime = 0;
      } else {
        chapter.video.removeAttribute('src');
        chapter.video.load();
      }
    } else if (chapter.video.readyState >= 1) {
      chapter.video.currentTime = 0;
    }

    reveal(chapter.screen, oldSurface, true);
    syncChapterVideo(chapter);
  }

  for (const chapter of chapters) {
    if (chapter.tools) chapter.tools.hidden = false;
    const defaultVideoBtn = chapter.choices.find(b => b.dataset.mode === 'video');

    for (const button of chapter.choices) {
      button.addEventListener('click', () => {
        if (button.dataset.mode === 'video') {
          if (reduce.matches || isUnavailable(chapter.video)) {
            if (button.dataset.picture) {
              setPressed(chapter.choices, button);
              changePicture(chapter, button.dataset.picture, button.dataset.alt || button.textContent);
            }
            return;
          }
          setPressed(chapter.choices, button);
          const customLabel = button.dataset.video === 'summertime-live.mp4'
            ? 'Summertime Sadness · Live-Wallpaper'
            : chapter.defaultCaption;
          switchChapterVideo(chapter, button.dataset.video, button.dataset.poster, customLabel);
          if (chapter === soundChapter) updatePresetReading(button, 'Echter Preset-Wechsel im App-Panel');
          return;
        }
        setPressed(chapter.choices, button);
        if (chapter.caption) chapter.caption.textContent = button.textContent;
        if (chapter === soundChapter) {
          soundChapter.paused = true;
          updatePresetReading(button);
        }
        changePicture(chapter, button.dataset.picture, button.dataset.alt || button.textContent);
      });
    }

    if (chapter.video && chapter.control) {
      chapter.video.muted = true;
      chapter.video.addEventListener('play', () => updateClipButton(chapter));
      chapter.video.addEventListener('pause', () => updateClipButton(chapter));
      chapter.video.addEventListener('loadedmetadata', () => {
        if (chapter === lyricsChapter && !reduce.matches) {
          slider.max = Math.max(0.1, chapter.video.duration - 0.05);
          drawLyricTime();
        }
        syncChapterVideo(chapter);
      });
      chapter.video.addEventListener('error', () => {
        chapter.video.dataset.unavailable = 'true';
        chapter.video.hidden = true;
        chapter.control.hidden = true;
        if (chapter === lyricsChapter) configureSlider();
      });
      chapter.control.addEventListener('click', () => {
        chapter.pictureRequest++;
        if (chapter.still) {
          chapter.still = false;
          chapter.paused = false;
          chapter.pendingTime = 0;
          if (defaultVideoBtn) setPressed(chapter.choices, defaultVideoBtn);
          if (chapter.caption) chapter.caption.textContent = chapter.defaultCaption;
        } else {
          chapter.paused = !chapter.video.paused;
        }
        syncChapterVideo(chapter);
      });
    }
  }

  /* Interactive progress pills in #erleben: tap/click to glide directly to panel 1/2/3 */
  listenDots.forEach((dot, idx) => {
    dot.addEventListener('click', () => {
      if (!listenStory || !listenPinned) return;
      const lr = listenStory.getBoundingClientRect();
      const pinH = listenPin?.offsetHeight || window.innerHeight;
      const scrollable = Math.max(1, lr.height - pinH);
      const storyTop = window.scrollY + lr.top;
      const frac = idx === 0 ? 0.02 : idx === 1 ? 0.5 : 0.98;
      smoothScroll.scrollToY(storyTop + scrollable * frac);
    });
  });

  function drawLyricTime() {
    if (!slider || !timeOutput) return;
    const val = Number(slider.value);
    const max = Number(slider.max) || 8.5;
    const isStills = reduce.matches || isUnavailable(lyricsChapter?.video);
    const text = isStills
      ? `Textstelle ${Math.round(val) + 1} von 3`
      : `0:${String(Math.floor(val)).padStart(2, '0')} / 0:${String(Math.floor(max)).padStart(2, '0')}`;
    timeOutput.value = text;
    slider.setAttribute('aria-valuetext', text);
    slider.style.setProperty('--seek', `${(100 * val / Math.max(0.01, max)).toFixed(2)}%`);
  }

  function configureSlider() {
    if (!slider || !timeLabel) return;
    const isStills = reduce.matches || isUnavailable(lyricsChapter?.video);
    timeLabel.textContent = isStills ? 'Textstelle wählen' : 'Clip durchsehen';
    slider.max = isStills ? 2 : (lyricsChapter?.video?.duration > 1 ? (lyricsChapter.video.duration - 0.05).toFixed(2) : 8.45);
    slider.step = isStills ? 1 : 0.05;
    slider.value = isStills ? 1 : (lyricsChapter?.video?.currentTime || 0);
    drawLyricTime();
  }

  if (slider && lyricsChapter) {
    slider.addEventListener('input', () => {
      drawLyricTime();
      const val = Number(slider.value);
      if (reduce.matches || isUnavailable(lyricsChapter.video)) {
        changePicture(lyricsChapter, lyricStills[Math.round(val)] || lyricStills[1], `Synchronisierte Textstelle ${Math.round(val) + 1}`);
        return;
      }
      lyricsChapter.still = false;
      lyricsChapter.paused = true;
      lyricsChapter.pendingTime = val;
      syncChapterVideo(lyricsChapter);
    });

    lyricsChapter.video?.addEventListener('timeupdate', () => {
      if (reduce.matches || isUnavailable(lyricsChapter.video) || lyricsChapter.pendingTime !== null) return;
      slider.value = lyricsChapter.video.currentTime;
      drawLyricTime();
    });
  }

  soundChapter?.video?.addEventListener('timeupdate', () => {
    if (soundChapter.paused || soundChapter.still || soundChapter.video.hidden) return;
    const t = soundChapter.video.currentTime;
    if (t < 1.95) {
      updatePresetReading(null, 'Original · 1,00× Tempo · 0,0 HT');
      demo.style.setProperty('--dial-angle', '0deg');
    } else if (t < 4.35) {
      updatePresetReading(null, 'Slowed + Reverb · 0,84× Tempo · −3,0 HT');
      demo.style.setProperty('--dial-angle', '-34deg');
    } else if (t < 6.75) {
      updatePresetReading(null, 'Nightcore · 1,24× Tempo · +3,7 HT');
      demo.style.setProperty('--dial-angle', '42deg');
    } else {
      updatePresetReading(null, 'Original · 1,00× Tempo · 0,0 HT');
      demo.style.setProperty('--dial-angle', '0deg');
    }
  });

  /* ---------------------------------------------------------------
   * Pointer-reactive 3D tilt (Desktop fine pointer), smoothly damped
   * --------------------------------------------------------------- */
  const pointer = {
    heroTx: 0, heroTy: 0, heroX: 0, heroY: 0,
    stageTx: 0, stageTy: 0, stageX: 0, stageY: 0
  };

  hero.addEventListener('pointermove', event => {
    if (reduce.matches || !finePointer.matches || narrow.matches) return;
    const r = hero.getBoundingClientRect();
    pointer.heroTx = clamp(((event.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
    pointer.heroTy = clamp(((event.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
    wakeTicker();
  }, { passive: true });

  hero.addEventListener('pointerleave', () => {
    pointer.heroTx = 0;
    pointer.heroTy = 0;
    wakeTicker();
  });

  if (stickyStage) {
    stickyStage.addEventListener('pointermove', event => {
      if (reduce.matches || !finePointer.matches || !pinned) return;
      const r = stickyStage.getBoundingClientRect();
      pointer.stageTx = clamp(((event.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
      pointer.stageTy = clamp(((event.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
      wakeTicker();
    }, { passive: true });

    stickyStage.addEventListener('pointerleave', () => {
      pointer.stageTx = 0;
      pointer.stageTy = 0;
      wakeTicker();
    });
  }

  /* ---------------------------------------------------------------
   * Section & Screen IntersectionObservers (pauses offscreen motion & video)
   * --------------------------------------------------------------- */
  const ambientObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('is-off', !entry.isIntersecting);
      if (entry.target === hero) {
        heroVisible = entry.isIntersecting;
        syncHeroVideo();
      } else if (entry.target === vision) {
        visionVisible = entry.isIntersecting;
      } else if (entry.target === listenStory) {
        listenVisible = entry.isIntersecting;
      }
    }
    if (visionVisible || listenVisible) wakeTicker();
  }, { rootMargin: '140px 0px' });

  [hero, vision, listenStory, ...chapters.map(c => c.article)].forEach(el => el && ambientObserver.observe(el));

  const screenObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const ch = chapters.find(c => c.screen === entry.target);
      if (!ch) continue;
      ch.visible = entry.isIntersecting && entry.intersectionRatio >= 0.1;
      syncChapterVideo(ch);
    }
  }, { threshold: [0, 0.1, 0.25], rootMargin: '60px 0px' });

  chapters.forEach(c => c.video && screenObserver.observe(c.screen));

  /* Switch active chapter inside sticky desktop dual-phone stage (and tone + nav on mobile) */
  function showChapter(index) {
    if (currentChapter === index) return;
    const next = chapters[index];
    const forward = index > currentChapter;
    let previousSurface = null;

    if (currentChapter !== -1 && pinned) {
      const prev = chapters[currentChapter];
      previousSurface = freezeScreen(prev);
      prev.visible = false;
      prev.video?.pause();
      prev.frameHome.append(prev.frame);
    }

    currentChapter = index;
    if (pinned) {
      slot.append(next.frame);
      next.visible = true;
      reveal(next.screen, previousSurface, forward);
      if (companionImg && next.secondarySrc) {
        companionImg.src = next.secondarySrc;
      }
      syncChapterVideo(next);
    }

    demo.dataset.tone = next.id;
    chapterLinks.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  /* ---------------------------------------------------------------
   * Unified Batched Read/Write Scroll Choreography & Living Physics Ticker
   * (Zero layout thrashing — locked 60/120fps on mobile & desktop!)
   * --------------------------------------------------------------- */
  const auraStops = [
    [48, 209, 88],   // 0: Emerald (Hören)
    [102, 217, 255], // 1: Electric Cyan (Klang)
    [243, 184, 104]  // 2: Warm Amber (Sammeln)
  ];

  const anim = {
    heroOut: 0,
    heroStageP: 0,
    listenP: 0,
    listenEnter: 0,
    listenExit: 0,
    sceneProgress: 0,
    stageOpen: 0,
    scrollVel: 0,
    lastScrollY: window.scrollY,
    vinylDeg: 0,
    wavePhase: 0
  };

  let tickerId = 0;
  let lastTickTime = 0;
  let lastResizeW = window.innerWidth;

  function wakeTicker() {
    if (tickerId) return;
    lastTickTime = performance.now();
    tickerId = requestAnimationFrame(tick);
  }

  function updateChoreography(dt, instant = false) {
    /* ===== PHASE 1: BATCHED DOM READS (ZERO WRITES HERE!) ===== */
    const vh = innerHeight || 900;
    const vw = innerWidth || 1280;
    const isNarrow = narrow.matches;
    const isReduced = reduce.matches;
    const sy = window.scrollY;
    const docMax = Math.max(1, docEl.scrollHeight - vh);

    const heroH = hero.offsetHeight || vh;
    const heroCopyRect = isNarrow && heroCopyEl ? heroCopyEl.getBoundingClientRect() : null;
    const heroStageRect = isNarrow && heroStageEl ? heroStageEl.getBoundingClientRect() : null;
    const vr = vision ? vision.getBoundingClientRect() : null;
    const waveRect = waveEl ? waveEl.getBoundingClientRect() : vr;
    const lr = listenStory ? listenStory.getBoundingClientRect() : null;
    const pinH = listenPin ? (listenPin.offsetHeight || vh) : vh;
    const ir = demoIntro ? demoIntro.getBoundingClientRect() : null;
    const rects = chapters.map(c => c.article.getBoundingClientRect());
    const mediaRects = (!pinned && !isReduced)
      ? chapters.map(c => c.home ? c.home.getBoundingClientRect() : null)
      : null;
    const dr = deepDive ? deepDive.getBoundingClientRect() : null;
    const accRects = !isReduced ? accItems.map(item => item.getBoundingClientRect()) : null;
    const fr = footer ? footer.getBoundingClientRect() : null;
    const sectionTops = sectionEls.map(s => s.el ? s.el.getBoundingClientRect().top : Infinity);

    /* ===== PHASE 2: COMPUTE & BATCHED DOM WRITES ===== */
    const scrubFast = instant ? 1 : 1 - Math.exp(-dt * 14);
    const scrubSilky = instant ? 1 : 1 - Math.exp(-dt * 9.5);
    const pointerLerp = instant ? 1 : 1 - Math.exp(-dt * 11);

    const rawVel = dt > 0 ? (sy - anim.lastScrollY) / (dt * 60) : 0;
    anim.lastScrollY = sy;
    anim.scrollVel = instant ? 0 : lerp(anim.scrollVel, rawVel, 1 - Math.exp(-dt * 10));
    if (Math.abs(anim.scrollVel) < 0.02) anim.scrollVel = 0;

    document.body.classList.toggle('is-scrolled', sy > 32);
    docEl.style.setProperty('--page-progress', clamp(sy / docMax).toFixed(4));

    pointer.heroX = lerp(pointer.heroX, pointer.heroTx, pointerLerp);
    pointer.heroY = lerp(pointer.heroY, pointer.heroTy, pointerLerp);
    pointer.stageX = lerp(pointer.stageX, pointer.stageTx, pointerLerp);
    pointer.stageY = lerp(pointer.stageY, pointer.stageTy, pointerLerp);

    let needsMoreFrames = false;
    if (
      Math.abs(pointer.heroX - pointer.heroTx) > 0.002 ||
      Math.abs(pointer.heroY - pointer.heroTy) > 0.002 ||
      Math.abs(pointer.stageX - pointer.stageTx) > 0.002 ||
      Math.abs(pointer.stageY - pointer.stageTy) > 0.002 ||
      Math.abs(anim.scrollVel) > 0.03
    ) {
      needsMoreFrames = true;
    }

    if (!isReduced) {
      /* 1. HERO: Depth separation + mobile 3D stage straightening + desktop pointer tilt */
      const heroTarget = smooth(clamp(sy / Math.max(1, heroH * 0.85)));
      anim.heroOut = lerp(anim.heroOut, heroTarget, scrubSilky);
      if (Math.abs(anim.heroOut - heroTarget) > 0.0008) needsMoreFrames = true;
      hero.style.setProperty('--hero-out', anim.heroOut.toFixed(4));
      hero.style.setProperty('--px', pointer.heroX.toFixed(4));
      hero.style.setProperty('--py', pointer.heroY.toFixed(4));

      if (isNarrow) {
        if (heroCopyRect) {
          const copyOut = smooth(clamp((-heroCopyRect.top + 56) / Math.max(180, heroCopyRect.height * 0.95)));
          hero.style.setProperty('--hero-copy-out', copyOut.toFixed(4));
        }
        if (heroStageRect) {
          const stageTarget = smooth(clamp(sy / Math.max(260, heroH * 0.42)));
          anim.heroStageP = lerp(anim.heroStageP, stageTarget, scrubSilky);
          if (Math.abs(anim.heroStageP - stageTarget) > 0.001) needsMoreFrames = true;
          hero.style.setProperty('--hero-stage-p', anim.heroStageP.toFixed(4));
        }
      }

      /* 2. VISION: Word reveal + vertical drop line + 6-tile expanding fan & radial sine ripple */
      if (vision && vr) {
        const vEnter = smooth(clamp((vh * 0.96 - vr.top) / (vh * 0.52)));
        vision.style.setProperty('--vision-enter', vEnter.toFixed(4));

        if (wordSpans.length && vr.top < vh * 1.2 && vr.bottom > -vh * 0.3) {
          const wordSpanDiv = vh * (isNarrow ? 0.46 : 0.58);
          const wordProgress = clamp((vh * 0.88 - vr.top) / wordSpanDiv);
          const total = wordSpans.length;
          for (let i = 0; i < total; i++) {
            const wProg = clamp((wordProgress * total - i * 0.72) / 2.2);
            wordSpans[i].style.setProperty('--w-op', (0.12 + 0.88 * wProg).toFixed(3));
            wordSpans[i].style.setProperty('--w-y', `${((1 - wProg) * 12).toFixed(1)}px`);
          }
        }

        if (waveRect) {
          const dropP = easeOutCubic(clamp((vh * 0.93 - waveRect.top) / (vh * 0.32)));
          const dropDot = smooth(clamp((dropP - 0.55) / 0.45));
          const hubRaw = clamp((vh * 0.88 - waveRect.top) / (vh * 0.32));
          const hubScale = hubRaw <= 0 ? 0.45 : lerp(0.45, 1, easeOutBack(hubRaw));

          vision.style.setProperty('--drop-p', dropP.toFixed(4));
          vision.style.setProperty('--drop-dot', dropDot.toFixed(4));
          vision.style.setProperty('--hub-scale', hubScale.toFixed(4));
          vision.style.setProperty('--hub-op', smooth(hubRaw).toFixed(4));

          const fanBase = clamp((vh * 0.92 - waveRect.top) / (vh * (isNarrow ? 0.42 : 0.48)));
          if (visionVisible && !document.hidden) {
            anim.wavePhase += dt * (1.8 + Math.min(2.6, Math.abs(anim.scrollVel) * 0.08));
            needsMoreFrames = true;
          }
          const waveEnvelope = Math.sin(clamp((vh - waveRect.top) / (vh + waveRect.height)) * Math.PI);
          const ampScale = vw <= 640 ? 0.55 : isNarrow ? 0.72 : 1;
          const rippleAmp = (3.8 + waveEnvelope * 6.5 + Math.min(9, Math.abs(anim.scrollVel) * 0.28)) * fanBase * ampScale;
          const collapseUnit = vw <= 640 ? 22 : isNarrow ? 36 : 64;
          const yScale = vw <= 640 ? 0.65 : 1;

          for (const t of tileMeta) {
            const staggerDelay = (t.dist - 1) * 0.14;
            const openP = easeOutCubic(clamp((fanBase - staggerDelay) / (1 - staggerDelay * 0.85)));
            const collapseX = -t.offset * collapseUnit * (1 - openP);
            const collapseY = (24 + t.dist * 8) * yScale * (1 - openP);

            const sine = Math.sin(anim.wavePhase - t.dist * 0.85);
            const rippleY = sine * rippleAmp;
            const rippleRot = sine * 1.45 * (t.offset > 0 ? 1 : -1) * fanBase;
            const rippleScale = 1 + sine * 0.018 * fanBase;

            t.el.style.setProperty('--tile-x', `${collapseX.toFixed(1)}px`);
            t.el.style.setProperty('--tile-y', `${(t.baseY * yScale + collapseY + rippleY).toFixed(1)}px`);
            t.el.style.setProperty('--tile-rot', `${(t.baseRot * openP + rippleRot).toFixed(2)}deg`);
            t.el.style.setProperty('--tile-scale', `${(lerp(0.64, t.baseScale, openP) * rippleScale).toFixed(4)}`);
            t.el.style.setProperty('--tile-op', clamp(openP * 1.15).toFixed(3));
          }
        }
      }

      /* 3. KLANG & FLOW (#erleben): Full Sticky Horizontal Portal & Velocity Vinyl on Mobile + Desktop! */
      if (listenStory && listenTrack && lr) {
        const enterTarget = smooth(clamp((vh * 0.94 - lr.top) / (vh * 0.78)));
        const exitTarget = smooth(clamp((vh * 0.92 - lr.bottom) / (vh * 0.68)));
        anim.listenEnter = lerp(anim.listenEnter, enterTarget, scrubSilky);
        anim.listenExit = lerp(anim.listenExit, exitTarget, scrubSilky);
        if (Math.abs(anim.listenEnter - enterTarget) > 0.001 || Math.abs(anim.listenExit - exitTarget) > 0.001) {
          needsMoreFrames = true;
        }
        listenStory.style.setProperty('--listen-enter', anim.listenEnter.toFixed(4));
        listenStory.style.setProperty('--listen-exit', anim.listenExit.toFixed(4));
        listenStory.style.setProperty('--vinyl-rise', easeOutCubic(clamp((vh * 0.88 - lr.top) / (vh * 0.72))).toFixed(4));

        if (listenPinned) {
          const scrollable = Math.max(1, lr.height - pinH);
          const lpTarget = clamp(-lr.top / scrollable);
          const prevP = anim.listenP;
          anim.listenP = lerp(anim.listenP, lpTarget, scrubFast);
          if (Math.abs(anim.listenP - lpTarget) > 0.0005) needsMoreFrames = true;

          listenTrack.style.setProperty('--listen-x', `${(-200 * anim.listenP).toFixed(3)}%`);

          const activePanel = anim.listenP < 0.34 ? 0 : anim.listenP < 0.68 ? 1 : 2;
          if (listenStory.dataset.panel !== String(activePanel)) {
            listenStory.dataset.panel = String(activePanel);
            listenDots.forEach((d, idx) => {
              const active = idx === activePanel;
              d.classList.toggle('is-active', active);
              d.setAttribute('aria-pressed', String(active));
            });
          }

          const panelPos = anim.listenP * 2;
          for (let i = 0; i < listenPanels.length; i++) {
            const dist = panelPos - i;
            const focus = smooth(clamp(1 - Math.abs(dist) * 1.12));
            listenPanels[i].style.setProperty('--p-focus', focus.toFixed(4));
            listenPanels[i].style.setProperty('--p-shift', clamp(dist, -1.2, 1.2).toFixed(4));
          }

          /* Continuous RGB aura interpolation across Emerald -> Cyan -> Amber */
          const seg = anim.listenP <= 0.5 ? 0 : 1;
          const segT = smooth(seg === 0 ? anim.listenP * 2 : (anim.listenP - 0.5) * 2);
          const cA = auraStops[seg];
          const cB = auraStops[seg + 1];
          listenStory.style.setProperty('--aura-r', Math.round(lerp(cA[0], cB[0], segT)));
          listenStory.style.setProperty('--aura-g', Math.round(lerp(cA[1], cB[1], segT)));
          listenStory.style.setProperty('--aura-b', Math.round(lerp(cA[2], cB[2], segT)));

          if (listenVisible && !document.hidden) {
            const slideBoost = Math.abs(anim.listenP - prevP) * 2600;
            const velBoost = Math.min(240, Math.abs(anim.scrollVel) * 4.2);
            anim.vinylDeg = (anim.vinylDeg + dt * (22 + slideBoost + velBoost)) % 360;
            listenStory.style.setProperty('--vinyl-deg', `${anim.vinylDeg.toFixed(2)}deg`);
            needsMoreFrames = true;
          }
        } else {
          /* Short landscape fallback: smooth stacked aura interpolation + spinning vinyl */
          listenTrack.style.removeProperty('--listen-x');
          const stackP = clamp((vh * 0.5 - lr.top) / Math.max(1, lr.height));
          const activePanel = stackP < 0.34 ? 0 : stackP < 0.68 ? 1 : 2;
          if (listenStory.dataset.panel !== String(activePanel)) {
            listenStory.dataset.panel = String(activePanel);
          }
          const seg = stackP <= 0.5 ? 0 : 1;
          const segT = smooth(seg === 0 ? stackP * 2 : (stackP - 0.5) * 2);
          const cA = auraStops[seg];
          const cB = auraStops[seg + 1];
          listenStory.style.setProperty('--aura-r', Math.round(lerp(cA[0], cB[0], segT)));
          listenStory.style.setProperty('--aura-g', Math.round(lerp(cA[1], cB[1], segT)));
          listenStory.style.setProperty('--aura-b', Math.round(lerp(cA[2], cB[2], segT)));

          listenPanels.forEach(p => {
            p.style.setProperty('--p-focus', '1');
            p.style.setProperty('--p-shift', '0');
          });
          if (listenVisible && !document.hidden) {
            const velBoost = Math.min(180, Math.abs(anim.scrollVel) * 3.2);
            anim.vinylDeg = (anim.vinylDeg + dt * (20 + velBoost)) % 360;
            listenStory.style.setProperty('--vinyl-deg', `${anim.vinylDeg.toFixed(2)}deg`);
            needsMoreFrames = true;
          }
        }
      }

      /* 4. DEMO INTRO: Staggered sweeping headline words ("Entdecken. Hören. Formen.") */
      if (demoIntro && ir && demoWords.length) {
        const introP = clamp((vh * 0.94 - ir.top) / (vh * (isNarrow ? 0.48 : 0.58)));
        demo.style.setProperty('--demo-intro-p', smooth(introP).toFixed(4));
        const sweepX = isNarrow ? -44 : -78;
        for (let i = 0; i < demoWords.length; i++) {
          const delay = i * 0.16;
          const wp = easeOutCubic(clamp((introP - delay) / (1 - delay * 0.7)));
          demoWords[i].style.setProperty('--word-x', `${((1 - wp) * sweepX).toFixed(1)}px`);
          demoWords[i].style.setProperty('--word-y', `${((1 - wp) * 16).toFixed(1)}px`);
          demoWords[i].style.setProperty('--word-s', lerp(0.93, 1, wp).toFixed(4));
          demoWords[i].style.setProperty('--word-op', wp.toFixed(3));
        }
      }
    }

    /* 5. INTERACTIVE APP DEMO (#demo): Active chapter, mobile inline dual-phone motion, desktop sticky stage */
    const anchor = vh * (pinned ? 0.52 : 0.42);
    let activeIdx = 0;
    let sceneTarget = 0;

    for (let i = 0; i < rects.length; i++) {
      if (i > 0) {
        const delta = anchor - rects[i].top;
        if (delta >= 0) activeIdx = i;
        sceneTarget += smooth(clamp(0.5 + delta / (vh * 0.58)));
      }
      if (!isReduced) {
        const center = rects[i].top + rects[i].height * 0.5;
        const distNorm = Math.abs(center - anchor) / (vh * 0.62);
        const focus = pinned
          ? smooth(clamp(1 - distNorm * 0.95))
          : smooth(clamp((vh * 0.96 - rects[i].top) / (vh * 0.34)));
        chapters[i].article.style.setProperty('--ch-focus', focus.toFixed(4));

        /* Mobile / tablet dual-phone stage parallax & companion fan motion */
        if (mediaRects && mediaRects[i]) {
          const mr = mediaRects[i];
          if (mr.top < vh * 1.25 && mr.bottom > -vh * 0.25) {
            const mCenter = mr.top + mr.height * 0.5;
            const drift = clamp((vh * 0.54 - mCenter) / (vh * 0.58), -1, 1);
            const centered = smooth(clamp(1 - Math.abs(drift)));
            chapters[i].home.style.setProperty('--ch-drift', drift.toFixed(3));
            chapters[i].home.style.setProperty('--ch-center', centered.toFixed(3));
          }
        }
      }
    }

    showChapter(activeIdx);
    const demoProgress = clamp((anchor - rects[0].top) / Math.max(1, rects.at(-1).bottom - rects[0].top));
    demo.style.setProperty('--read', demoProgress.toFixed(4));

    /* Gracefully fade out floating chapter pill as Chapter 5 exits */
    if (chapterIndex) {
      const lastBottom = rects.at(-1).bottom;
      const fadeEnd = isNarrow ? 175 : 230;
      const navVis = isReduced ? 1 : smooth(clamp((lastBottom - fadeEnd) / 140));
      chapterIndex.style.setProperty('--nav-vis', navVis.toFixed(3));
      chapterIndex.classList.toggle('is-faded', navVis < 0.08);
    }

    if (!isReduced && pinned) {
      anim.sceneProgress = lerp(anim.sceneProgress, sceneTarget, scrubFast);
      const stageTarget = smooth(clamp((vh * 0.9 - rects[0].top) / (vh * 0.48)));
      anim.stageOpen = lerp(anim.stageOpen, stageTarget, scrubSilky);
      if (Math.abs(anim.sceneProgress - sceneTarget) > 0.001 || Math.abs(anim.stageOpen - stageTarget) > 0.001) {
        needsMoreFrames = true;
      }

      demo.style.setProperty('--stage-open', anim.stageOpen.toFixed(4));
      demo.style.setProperty('--stage-px', pointer.stageX.toFixed(4));
      demo.style.setProperty('--stage-py', pointer.stageY.toFixed(4));
      scenery.style.setProperty('--scene-offset', `${(-100 * anim.sceneProgress).toFixed(2)}%`);

      const chRect = rects[activeIdx];
      const localPhase = clamp((anchor - chRect.top) / Math.max(1, chRect.height), -0.5, 1.5);
      const centered = Math.sin(clamp(localPhase) * Math.PI);
      const drift = (localPhase - 0.5) * 2;

      demo.style.setProperty('--phone-x', `${(Math.sin(anim.sceneProgress * Math.PI) * -6).toFixed(1)}px`);
      demo.style.setProperty('--phone-y', `${(drift * -14).toFixed(1)}px`);
      demo.style.setProperty('--phone-ry', `${(drift * -4.2).toFixed(2)}deg`);
      demo.style.setProperty('--phone-s', (0.985 + centered * 0.028).toFixed(4));

      demo.style.setProperty('--comp-x', `${(centered * 16 - Math.abs(drift) * 14).toFixed(1)}px`);
      demo.style.setProperty('--comp-y', `${(drift * 26).toFixed(1)}px`);
      demo.style.setProperty('--comp-rot', `${(centered * 2.8 + drift * 2.2).toFixed(2)}deg`);
      demo.style.setProperty('--comp-s', (0.95 + centered * 0.06).toFixed(4));
      demo.style.setProperty('--comp-op', (0.68 + centered * 0.22).toFixed(3));
    }

    /* 6. DEEP-DIVE ACCORDION (#features) & FOOTER scroll reveals */
    if (!isReduced) {
      if (deepDive && dr) {
        const deepP = easeOutCubic(clamp((vh * 0.92 - dr.top) / (vh * 0.38)));
        deepDive.style.setProperty('--deep-p', deepP.toFixed(4));
        if (deepP > 0.3) deepDive.classList.add('is-seen');
      }
      if (accRects) {
        for (let i = 0; i < accItems.length; i++) {
          const itemP = easeOutCubic(clamp((vh * 0.96 - accRects[i].top) / (vh * 0.32)));
          accItems[i].style.setProperty('--item-p', itemP.toFixed(4));
        }
      }
      if (footer && fr) {
        const bottomBoost = clamp((sy - (docMax - 120)) / 90);
        const footP = Math.max(
          easeOutCubic(clamp((vh * 0.98 - fr.top) / (vh * 0.34))),
          bottomBoost
        );
        footer.style.setProperty('--foot-p', footP.toFixed(4));
      }
    } else if (deepDive) {
      deepDive.classList.add('is-seen');
    }

    /* 7. Main nav & mobile drawer active section highlight */
    let currentNav = '';
    for (let i = 0; i < sectionEls.length; i++) {
      if (sectionTops[i] <= vh * 0.38) currentNav = sectionEls[i].id;
    }
    const syncNavActive = links => {
      links.forEach(a => {
        const match = a.getAttribute('href') === `#${currentNav}`;
        if (match) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    };
    syncNavActive(mainNavLinks);
    syncNavActive(mobileNavLinks);

    return needsMoreFrames;
  }

  function tick(now) {
    tickerId = 0;
    const dt = Math.min(0.05, Math.max(0.004, (now - lastTickTime) / 1000));
    lastTickTime = now;
    const keepGoing = updateChoreography(dt, false);
    if (keepGoing && !document.hidden) {
      tickerId = requestAnimationFrame(tick);
    }
  }

  /* ---------------------------------------------------------------
   * Silky Grid Accordion (#features) with inert + mobile scroll anchoring
   * --------------------------------------------------------------- */
  for (const item of accItems) {
    const trigger = item.querySelector('.acc-trigger');
    const panel = item.querySelector('.acc-panel');
    trigger.addEventListener('click', () => {
      if (deepDive) deepDive.classList.add('is-seen');
      const willOpen = item.dataset.open !== 'true';
      const openIdx = accItems.findIndex(el => el.dataset.open === 'true');
      const targetIdx = accItems.indexOf(item);
      const collapsingAbove = willOpen && openIdx !== -1 && openIdx < targetIdx;

      accItems.forEach(other => {
        const isTarget = other === item && willOpen;
        const otherPanel = other.querySelector('.acc-panel');
        other.dataset.open = String(isTarget);
        other.querySelector('.acc-trigger').setAttribute('aria-expanded', String(isTarget));
        otherPanel.setAttribute('aria-hidden', String(!isTarget));
        otherPanel.inert = !isTarget;
      });

      /* Prevent layout jump on mobile when a tall panel above collapses */
      if (collapsingAbove && narrow.matches) {
        setTimeout(() => {
          const headerH = document.querySelector('.masthead')?.offsetHeight || 60;
          const rect = item.getBoundingClientRect();
          if (rect.top < headerH + 8 || rect.top > window.innerHeight * 0.65) {
            smoothScroll.scrollToY(window.scrollY + rect.top - headerH - 14);
          }
        }, 280);
      }

      setTimeout(() => {
        smoothScroll.refreshBounds();
        wakeTicker();
      }, 560);
    });
    panel.addEventListener('transitionend', event => {
      if (event.propertyName === 'grid-template-rows') {
        smoothScroll.refreshBounds();
        wakeTicker();
      }
    });
  }

  /* Mediennachweise Dialog (byware.de modal pattern) */
  const creditsDialog = document.querySelector('#credits-dialog');
  const openCreditsBtn = document.querySelector('#open-credits');
  const closeCreditsBtn = document.querySelector('#close-credits');

  if (creditsDialog && openCreditsBtn && closeCreditsBtn) {
    openCreditsBtn.addEventListener('click', () => creditsDialog.showModal());
    closeCreditsBtn.addEventListener('click', () => creditsDialog.close());
    creditsDialog.addEventListener('click', event => {
      if (event.target === creditsDialog) creditsDialog.close();
    });
  }

  /* Responsive & Reduced-Motion Layout Reconfiguration */
  function syncLayout() {
    const isReduced = reduce.matches;
    pinned = wide.matches && !isReduced;
    listenPinned = listenTall.matches && !isReduced;
    smoothScroll.setEnabled(!isReduced && finePointer.matches && !narrow.matches);

    if (!narrow.matches && menuOpen) {
      setMenuOpen(false);
    }

    for (const chapter of chapters) {
      chapter.pictureRequest++;
      if (!chapter.frameHome.contains(chapter.frame)) {
        chapter.frameHome.append(chapter.frame);
      }
      (narrow.matches ? chapter.home : chapter.copy).append(chapter.tools);
      chapter.screen.querySelector('.previous-surface')?.remove();
      chapter.visible = false;

      const pureVideoBtns = chapter.choices.filter(b => b.dataset.mode === 'video' && !b.dataset.picture);
      pureVideoBtns.forEach(b => { b.hidden = isReduced; });

      if (isReduced) {
        unloadVideo(chapter.video);
        chapter.still = true;
        const currentFile = chapter.photo.getAttribute('src')?.split('/').pop();
        const matchingStatic = chapter.choices.find(b => b.dataset.picture === currentFile)
          || chapter.choices.find(b => b.dataset.picture);
        if (matchingStatic) {
          setPressed(chapter.choices, matchingStatic);
          if (chapter === soundChapter) updatePresetReading(matchingStatic);
        }
      } else {
        chapter.still = false;
        const firstVideoBtn = chapter.choices.find(b => b.dataset.mode === 'video');
        if (firstVideoBtn) setPressed(chapter.choices, firstVideoBtn);
        if (chapter.video) {
          screenObserver.unobserve(chapter.screen);
          screenObserver.observe(chapter.screen);
        }
      }
      syncChapterVideo(chapter);
    }

    if (isReduced) {
      heroVideoWanted = false;
      unloadVideo(heroVideo);
      wordSpans.forEach(w => {
        w.style.setProperty('--w-op', '1');
        w.style.setProperty('--w-y', '0px');
      });
      if (lyricsChapter) {
        lyricsChapter.photo.src = 'assets/lyrics.jpg';
        lyricsChapter.photo.alt = 'Wortgenau synchronisierte Songtexte in ByFy';
      }
    } else {
      heroVideoWanted = true;
    }

    syncHeroVideo();
    configureSlider();
    currentChapter = -1;
    updateChoreography(0.016, true);
    wakeTicker();
  }

  docEl.classList.add('enhanced');
  wide.addEventListener('change', syncLayout);
  listenTall.addEventListener('change', syncLayout);
  narrow.addEventListener('change', syncLayout);
  reduce.addEventListener('change', syncLayout);
  finePointer.addEventListener('change', syncLayout);
  addEventListener('scroll', wakeTicker, { passive: true });
  addEventListener('resize', () => {
    smoothScroll.refreshBounds();
    const w = window.innerWidth;
    /* Ignore mobile browser URL-bar height-only resize events to prevent scroll snaps */
    if (Math.abs(w - lastResizeW) > 2) {
      lastResizeW = w;
      updateChoreography(0.016, true);
    }
    wakeTicker();
  });
  document.addEventListener('visibilitychange', () => {
    syncHeroVideo();
    chapters.forEach(syncChapterVideo);
    if (!document.hidden) wakeTicker();
  });

  syncLayout();

  /* Trigger cinematic staggered Hero intro on first painted frame */
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      docEl.classList.add('is-loaded');
    });
  });
})();
