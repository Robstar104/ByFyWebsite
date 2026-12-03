(() => {
  'use strict';

  const docEl = document.documentElement;
  const hero = document.querySelector('.hero');
  const heroPhoto = hero.querySelector('.hero-device-primary .screen img');
  const heroVideo = document.querySelector('#hero-video');
  const heroToggle = document.querySelector('.hero-clip-toggle');
  const vision = document.querySelector('.vision');
  const visionLead = document.querySelector('.js-words');
  const waveTiles = [...document.querySelectorAll('.wave-tile')];
  const listenStory = document.querySelector('.listen-story');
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
  const deepDive = document.querySelector('.deep-dive');
  const accItems = [...document.querySelectorAll('.acc-item')];
  const footer = document.querySelector('.site-footer');
  const slider = document.querySelector('#lyric-time');
  const timeLabel = document.querySelector('label[for="lyric-time"]');
  const timeOutput = document.querySelector('output[for="lyric-time"]');
  const lyricStills = ['lyrics-anfang.jpg', 'lyrics.jpg', 'lyrics-ende.jpg'];

  const wide = matchMedia('(min-width: 901px) and (min-height: 580px)');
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
   * Responsive, silky smooth mouse-wheel & anchor scrolling
   * Fixes async native-scroll cancellation + macOS wheel normalization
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
      if (!enabled || event.ctrlKey || event.metaKey) return;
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
        /* macOS USB/Bluetooth mice often emit tiny raw deltaY (4-20px) on first notches */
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
        /* Comfortable, brisk mouse wheel travel with progressive spin acceleration */
        const mult = 1.55 + streak * 0.14;
        stepDelta = clamp(dy * mult, -560, 560);
        dampRate = 12.5;
      } else {
        /* Trackpad / smooth wheel: crisp, responsive travel preserving natural momentum */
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
      /* Ignore async scroll events produced by our own window.scrollTo() calls */
      if (running && Math.abs(y - expectedY) <= 3.5) return;
      if (!running && now - lastProgrammaticTime < 110 && Math.abs(y - expectedY) <= 3.5) return;

      /* Genuine native scroll (scrollbar drag, keyboard, browser Find, touch) */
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
      const navH = parseFloat(getComputedStyle(docEl).getPropertyValue('--nav-h')) || 72;
      const chapH = parseFloat(getComputedStyle(docEl).getPropertyValue('--chapter-nav-h')) || 64;
      const navOffset = target.classList.contains('chapter')
        ? navH + chapH + 22
        : (parseFloat(getComputedStyle(target).scrollMarginTop) || navH);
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
      /* Release smooth-scroll if user grabs native scrollbar or middle-clicks */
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

    document.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link || !enabled) return;
      const hash = link.getAttribute('href');
      if (scrollToHash(hash)) {
        event.preventDefault();
        history.pushState(null, '', hash);
      }
    });

    return { setEnabled, scrollToHash, refreshBounds };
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

  const chapters = [...demo.querySelectorAll('.chapter')].map(article => ({
    article,
    id: article.id,
    home: article.querySelector('.inline-media'),
    copy: article.querySelector('.chapter-copy'),
    tools: article.querySelector('.chapter-tools'),
    frame: article.querySelector('.frame'),
    screen: article.querySelector('.screen'),
    photo: article.querySelector('.screen img'),
    video: article.querySelector('video'),
    defaultVideoSrc: article.querySelector('video')?.dataset.src || '',
    defaultPoster: article.querySelector('video')?.getAttribute('poster') || '',
    control: article.querySelector('.clip-control'),
    caption: article.querySelector('.caption-text'),
    defaultCaption: article.querySelector('.caption-text')?.textContent || '',
    secondarySrc: article.querySelector('.inline-media')?.dataset.secondary || '',
    choices: [...article.querySelectorAll('.view-picker button')],
    visible: false,
    paused: false,
    still: false,
    pendingTime: null,
    pictureRequest: 0
  }));

  const lyricsChapter = chapters.find(c => c.id === 'mitlesen');
  const soundChapter = chapters.find(c => c.id === 'sound');

  let currentChapter = -1;
  let pinned = false;
  let heroVisible = true;
  let visionVisible = false;
  let listenVisible = false;

  let heroVideoWanted = true;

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
        video.preload = 'metadata';
        video.src = cachedUrl;
        return false;
      }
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
      if (heroVideo && heroVideo.dataset.src === srcPath) {
        heroVideo.dataset.unavailable = 'true';
        heroVideo.dispatchEvent(new Event('error'));
      }
      for (const ch of chapters) {
        if (ch.video && ch.video.dataset.src === srcPath) {
          ch.video.dataset.unavailable = 'true';
          ch.video.dispatchEvent(new Event('error'));
        }
      }
    }
  }

  function unloadVideo(video) {
    if (!video) return;
    video.pause();
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    delete video.dataset.unavailable;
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
    if (chapter.pendingTime !== null && video.readyState >= 1) {
      video.currentTime = chapter.pendingTime;
      chapter.pendingTime = null;
    }
    if (chapter.paused) {
      video.pause();
    } else if (video.paused) {
      video.play().catch(() => updateClipButton(chapter));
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
    heroVideo.play().catch(() => {
      heroVideoWanted = false;
      syncHeroVideo();
    });
  }

  if (heroToggle && heroVideo) {
    heroToggle.addEventListener('click', () => {
      heroVideoWanted = !heroVideoWanted;
      if (heroVideoWanted && heroVideo.readyState >= 1) heroVideo.currentTime = 0;
      syncHeroVideo();
    });
    heroVideo.addEventListener('loadedmetadata', syncHeroVideo);
    heroVideo.addEventListener('error', () => { heroVideoWanted = false; syncHeroVideo(); });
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
      chapter.video.dataset.src = nextSrc;
      delete chapter.video.dataset.unavailable;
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
   * Pointer-reactive 3D tilt (hero + demo stage), smoothly damped
   * --------------------------------------------------------------- */
  const pointer = {
    heroTx: 0, heroTy: 0, heroX: 0, heroY: 0,
    stageTx: 0, stageTy: 0, stageX: 0, stageY: 0
  };

  hero.addEventListener('pointermove', event => {
    if (reduce.matches || !finePointer.matches) return;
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
   * Section & Screen IntersectionObservers (pauses offscreen motion)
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
  }, { rootMargin: '120px 0px' });

  [hero, vision, listenStory].forEach(el => el && ambientObserver.observe(el));

  const screenObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const ch = chapters.find(c => c.screen === entry.target);
      if (!ch) continue;
      ch.visible = entry.isIntersecting && entry.intersectionRatio >= 0.2;
      syncChapterVideo(ch);
    }
  }, { threshold: [0, 0.2] });

  chapters.forEach(c => c.video && screenObserver.observe(c.screen));

  /* Switch active chapter inside sticky desktop dual-phone stage */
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
      prev.home.prepend(prev.frame);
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
   * Unified Damped Scroll Choreography & Living Physics Ticker
   * (kernl.uk-inspired continuous scrubbing, expansion & momentum)
   * --------------------------------------------------------------- */
  const auraStops = [
    [48, 209, 88],   // 0: Emerald (Hören)
    [102, 217, 255], // 1: Electric Cyan (Klang)
    [243, 184, 104]  // 2: Warm Amber (Sammeln)
  ];

  const anim = {
    heroOut: 0,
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

  function wakeTicker() {
    if (tickerId) return;
    lastTickTime = performance.now();
    tickerId = requestAnimationFrame(tick);
  }

  function updateChoreography(dt, instant = false) {
    const vh = innerHeight || 900;
    const sy = window.scrollY;
    const docMax = Math.max(1, docEl.scrollHeight - vh);
    const scrubFast = instant ? 1 : 1 - Math.exp(-dt * 14);
    const scrubSilky = instant ? 1 : 1 - Math.exp(-dt * 9.5);
    const pointerLerp = instant ? 1 : 1 - Math.exp(-dt * 11);

    /* Instantaneous & smoothed scroll velocity (drives vinyl boost + wave ripple) */
    const rawVel = dt > 0 ? (sy - anim.lastScrollY) / (dt * 60) : 0;
    anim.lastScrollY = sy;
    anim.scrollVel = instant ? 0 : lerp(anim.scrollVel, rawVel, 1 - Math.exp(-dt * 10));
    if (Math.abs(anim.scrollVel) < 0.02) anim.scrollVel = 0;

    /* Global scrolled header & thin scroll progress bar */
    document.body.classList.toggle('is-scrolled', sy > 36);
    docEl.style.setProperty('--page-progress', clamp(sy / docMax).toFixed(4));

    /* Smooth pointer parallax lerping */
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

    if (!reduce.matches) {
      /* 1. HERO: Immediate depth separation + pointer 3D parallax */
      const heroTarget = smooth(clamp(sy / Math.max(1, hero.offsetHeight * 0.85)));
      anim.heroOut = lerp(anim.heroOut, heroTarget, scrubSilky);
      if (Math.abs(anim.heroOut - heroTarget) > 0.0008) needsMoreFrames = true;
      hero.style.setProperty('--hero-out', anim.heroOut.toFixed(4));
      hero.style.setProperty('--px', pointer.heroX.toFixed(4));
      hero.style.setProperty('--py', pointer.heroY.toFixed(4));

      /* 2. VISION: Word reveal + vertical drop line + expanding fan & continuous radial sine ripple */
      if (vision) {
        const vr = vision.getBoundingClientRect();
        const vEnter = smooth(clamp((vh * 0.96 - vr.top) / (vh * 0.55)));
        vision.style.setProperty('--vision-enter', vEnter.toFixed(4));

        if (wordSpans.length) {
          const wordProgress = clamp((vh * 0.86 - vr.top) / (vh * 0.58));
          const total = wordSpans.length;
          for (let i = 0; i < total; i++) {
            const wProg = clamp((wordProgress * total - i * 0.72) / 2.2);
            wordSpans[i].style.setProperty('--w-op', (0.12 + 0.88 * wProg).toFixed(3));
            wordSpans[i].style.setProperty('--w-y', `${((1 - wProg) * 12).toFixed(1)}px`);
          }
        }

        const waveEl = vision.querySelector('.vision-wave');
        const waveRect = waveEl ? waveEl.getBoundingClientRect() : vr;
        const dropP = easeOutCubic(clamp((vh * 0.92 - waveRect.top) / (vh * 0.34)));
        const dropDot = smooth(clamp((dropP - 0.55) / 0.45));
        const hubRaw = clamp((vh * 0.86 - waveRect.top) / (vh * 0.34));
        const hubScale = hubRaw <= 0 ? 0.45 : lerp(0.45, 1, easeOutBack(hubRaw));

        vision.style.setProperty('--drop-p', dropP.toFixed(4));
        vision.style.setProperty('--drop-dot', dropDot.toFixed(4));
        vision.style.setProperty('--hub-scale', hubScale.toFixed(4));
        vision.style.setProperty('--hub-op', smooth(hubRaw).toFixed(4));

        /* Continuous radial sine wave amplitude boosted while scrolling past Vision */
        const fanBase = clamp((vh * 0.9 - waveRect.top) / (vh * 0.48));
        if (visionVisible && !document.hidden) {
          anim.wavePhase += dt * (1.8 + Math.min(2.6, Math.abs(anim.scrollVel) * 0.08));
          needsMoreFrames = true;
        }
        const waveEnvelope = Math.sin(clamp((vh - waveRect.top) / (vh + waveRect.height)) * Math.PI);
        const rippleAmp = (3.8 + waveEnvelope * 6.5 + Math.min(9, Math.abs(anim.scrollVel) * 0.28)) * fanBase;

        for (const t of tileMeta) {
          /* Staggered radial unfold from behind center ByFy hub */
          const staggerDelay = (t.dist - 1) * 0.14;
          const openP = easeOutCubic(clamp((fanBase - staggerDelay) / (1 - staggerDelay * 0.85)));
          const collapseX = -t.offset * 64 * (1 - openP);
          const collapseY = (28 + t.dist * 10) * (1 - openP);

          const sine = Math.sin(anim.wavePhase - t.dist * 0.85);
          const rippleY = sine * rippleAmp;
          const rippleRot = sine * 1.45 * (t.offset > 0 ? 1 : -1) * fanBase;
          const rippleScale = 1 + sine * 0.018 * fanBase;

          t.el.style.setProperty('--tile-x', `${collapseX.toFixed(1)}px`);
          t.el.style.setProperty('--tile-y', `${(t.baseY + collapseY + rippleY).toFixed(1)}px`);
          t.el.style.setProperty('--tile-rot', `${(t.baseRot * openP + rippleRot).toFixed(2)}deg`);
          t.el.style.setProperty('--tile-scale', `${(lerp(0.64, t.baseScale, openP) * rippleScale).toFixed(4)}`);
          t.el.style.setProperty('--tile-op', clamp(openP * 1.15).toFixed(3));
        }
      }

      /* 3. KLANG & FLOW (#erleben): Expanding portal, damped horizontal track, continuous RGB aura & velocity vinyl */
      if (listenStory && listenTrack) {
        const lr = listenStory.getBoundingClientRect();
        const enterTarget = smooth(clamp((vh * 0.94 - lr.top) / (vh * 0.82)));
        const exitTarget = smooth(clamp((vh * 0.92 - lr.bottom) / (vh * 0.72)));
        anim.listenEnter = lerp(anim.listenEnter, enterTarget, scrubSilky);
        anim.listenExit = lerp(anim.listenExit, exitTarget, scrubSilky);
        if (Math.abs(anim.listenEnter - enterTarget) > 0.001 || Math.abs(anim.listenExit - exitTarget) > 0.001) {
          needsMoreFrames = true;
        }
        listenStory.style.setProperty('--listen-enter', anim.listenEnter.toFixed(4));
        listenStory.style.setProperty('--listen-exit', anim.listenExit.toFixed(4));
        listenStory.style.setProperty('--vinyl-rise', easeOutCubic(clamp((vh * 0.88 - lr.top) / (vh * 0.75))).toFixed(4));

        let lpTarget = 0;
        if (pinned) {
          const scrollable = Math.max(1, lr.height - vh);
          lpTarget = clamp(-lr.top / scrollable);
          const prevP = anim.listenP;
          anim.listenP = lerp(anim.listenP, lpTarget, scrubFast);
          if (Math.abs(anim.listenP - lpTarget) > 0.0005) needsMoreFrames = true;

          listenTrack.style.setProperty('--listen-x', `${(-200 * anim.listenP).toFixed(3)}%`);

          const activePanel = anim.listenP < 0.34 ? 0 : anim.listenP < 0.68 ? 1 : 2;
          if (listenStory.dataset.panel !== String(activePanel)) {
            listenStory.dataset.panel = String(activePanel);
            listenDots.forEach((d, idx) => d.classList.toggle('is-active', idx === activePanel));
          }

          /* Per-panel smooth focus & counter-parallax ghost wordmark */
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

          /* Vinyl spin physically reacts to horizontal travel speed + vertical scroll velocity */
          if (listenVisible && !document.hidden) {
            const slideBoost = Math.abs(anim.listenP - prevP) * 2600;
            const velBoost = Math.min(240, Math.abs(anim.scrollVel) * 4.2);
            anim.vinylDeg = (anim.vinylDeg + dt * (22 + slideBoost + velBoost)) % 360;
            listenStory.style.setProperty('--vinyl-deg', `${anim.vinylDeg.toFixed(2)}deg`);
            needsMoreFrames = true;
          }
        } else {
          listenTrack.style.removeProperty('--listen-x');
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
      if (demoIntro && demoWords.length) {
        const ir = demoIntro.getBoundingClientRect();
        const introP = clamp((vh * 0.94 - ir.top) / (vh * 0.58));
        demo.style.setProperty('--demo-intro-p', smooth(introP).toFixed(4));
        for (let i = 0; i < demoWords.length; i++) {
          const delay = i * 0.16;
          const wp = easeOutCubic(clamp((introP - delay) / (1 - delay * 0.7)));
          demoWords[i].style.setProperty('--word-x', `${((1 - wp) * -78).toFixed(1)}px`);
          demoWords[i].style.setProperty('--word-y', `${((1 - wp) * 18).toFixed(1)}px`);
          demoWords[i].style.setProperty('--word-s', lerp(0.93, 1, wp).toFixed(4));
          demoWords[i].style.setProperty('--word-op', wp.toFixed(3));
        }
      }
    }

    /* 5. DUAL-PHONE SCROLL-DRIVEN APP DEMO (#demo) */
    const anchor = vh * (pinned ? 0.52 : 0.44);
    const rects = chapters.map(c => c.article.getBoundingClientRect());
    let activeIdx = 0;
    let sceneTarget = 0;

    for (let i = 0; i < rects.length; i++) {
      if (i > 0) {
        const delta = anchor - rects[i].top;
        if (delta >= 0) activeIdx = i;
        sceneTarget += smooth(clamp(0.5 + delta / (vh * 0.58)));
      }
      if (!reduce.matches) {
        const center = rects[i].top + rects[i].height * 0.5;
        const distNorm = Math.abs(center - anchor) / (vh * 0.62);
        const focus = pinned ? smooth(clamp(1 - distNorm * 0.95)) : smooth(clamp((vh * 0.96 - rects[i].top) / (vh * 0.35)));
        chapters[i].article.style.setProperty('--ch-focus', focus.toFixed(4));
      }
    }

    showChapter(activeIdx);
    const demoProgress = clamp((anchor - rects[0].top) / Math.max(1, rects.at(-1).bottom - rects[0].top));
    demo.style.setProperty('--read', demoProgress.toFixed(4));

    /* Gracefully fade out floating chapter pill as Chapter 5 exits so it never overlaps buttons */
    if (chapterIndex) {
      const lastBottom = rects.at(-1).bottom;
      const navVis = reduce.matches ? 1 : smooth(clamp((lastBottom - 230) / 140));
      chapterIndex.style.setProperty('--nav-vis', navVis.toFixed(3));
      chapterIndex.classList.toggle('is-faded', navVis < 0.08);
    }

    if (!reduce.matches && pinned) {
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

      /* Dynamic dual-phone breathing, fanning & handoff motion across each chapter */
      const chRect = rects[activeIdx];
      const localPhase = clamp((anchor - chRect.top) / Math.max(1, chRect.height), -0.5, 1.5);
      const centered = Math.sin(clamp(localPhase) * Math.PI); // 0 at edges -> 1 at chapter center
      const drift = (localPhase - 0.5) * 2; // -1 -> +1 across chapter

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
    if (!reduce.matches) {
      if (deepDive) {
        const dr = deepDive.getBoundingClientRect();
        const deepP = easeOutCubic(clamp((vh * 0.92 - dr.top) / (vh * 0.42)));
        deepDive.style.setProperty('--deep-p', deepP.toFixed(4));
        if (deepP > 0.35) deepDive.classList.add('is-seen');
      }
      for (let i = 0; i < accItems.length; i++) {
        const ar = accItems[i].getBoundingClientRect();
        const itemP = easeOutCubic(clamp((vh * 0.96 - ar.top) / (vh * 0.34)));
        accItems[i].style.setProperty('--item-p', itemP.toFixed(4));
      }
      if (footer) {
        const fr = footer.getBoundingClientRect();
        const footP = easeOutCubic(clamp((vh * 0.98 - fr.top) / (vh * 0.36)));
        footer.style.setProperty('--foot-p', footP.toFixed(4));
      }
    } else if (deepDive) {
      deepDive.classList.add('is-seen');
    }

    /* 7. Main nav active section highlight */
    const sectionIds = ['ueberblick', 'erleben', 'demo', 'features'];
    let currentNav = '';
    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= vh * 0.38) currentNav = id;
    }
    mainNavLinks.forEach(a => {
      const match = a.getAttribute('href') === `#${currentNav}`;
      if (match) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });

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
   * Silky Grid Accordion (#features) with inert + scroll bounds sync
   * --------------------------------------------------------------- */
  for (const item of accItems) {
    const trigger = item.querySelector('.acc-trigger');
    const panel = item.querySelector('.acc-panel');
    trigger.addEventListener('click', () => {
      if (deepDive) deepDive.classList.add('is-seen');
      const willOpen = item.dataset.open !== 'true';
      accItems.forEach(other => {
        const isTarget = other === item && willOpen;
        const otherPanel = other.querySelector('.acc-panel');
        other.dataset.open = String(isTarget);
        other.querySelector('.acc-trigger').setAttribute('aria-expanded', String(isTarget));
        otherPanel.setAttribute('aria-hidden', String(!isTarget));
        otherPanel.inert = !isTarget;
      });
      /* Sync smoothScroll limits once CSS grid transition completes */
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
    smoothScroll.setEnabled(!isReduced && finePointer.matches);

    for (const chapter of chapters) {
      chapter.pictureRequest++;
      if (!chapter.home.contains(chapter.frame)) chapter.home.prepend(chapter.frame);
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
  narrow.addEventListener('change', syncLayout);
  reduce.addEventListener('change', syncLayout);
  finePointer.addEventListener('change', syncLayout);
  addEventListener('scroll', wakeTicker, { passive: true });
  addEventListener('resize', () => {
    smoothScroll.refreshBounds();
    updateChoreography(0.016, true);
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
