/* ==========================================================================
   Café Câlin — version minimale
   - 3 roulettes (glisser, molette, flèches, clavier, clic sur l'option voisine)
   - illustration SVG + intitulé synchronisés
   - mot avec amour + envoi d'une carte illustrée (1080 × 1350)
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     Données
     ------------------------------------------------------------------------ */
  const DIMENSIONS = ['temp', 'art', 'cream'];

  const CATALOG = {
    temp: [
      { id: 'hot', label: 'Chaud' },
      { id: 'iced', label: 'Glacé' },
    ],
    art: [
      { id: 'heart', label: 'Cœur' },
      { id: 'leaf', label: 'Feuille' },
    ],
    cream: [
      { id: 'mint', label: 'Canne de bonbons à la menthe de Noël' },
      { id: 'vanilla', label: 'Vanille' },
      { id: 'baileys', label: 'Baileys' },
      { id: 'erable', label: "Liqueur à la crème et sirop d'érable" },
    ],
  };

  // L'univers (et donc le décor de l'illustration) découle de la saveur choisie.
  const WORLD_BY_CREAM = {
    mint: { id: 'noel', label: 'Noël menthe & canne de bonbons' },
    vanilla: { id: 'vanilla', label: 'Maison vanille' },
    baileys: { id: 'baileys', label: 'Bar à Baileys' },
    erable: { id: 'erable', label: 'Cabane à sucre' },
  };

  const RECIPE_NAMES = {
    'hot-heart-mint': 'Cœur de Noël',
    'hot-heart-vanilla': 'Cœur vanille',
    'hot-leaf-mint': 'Feuille givrée',
    'hot-leaf-vanilla': 'Nuage de vanille',
    'iced-heart-mint': 'Cœur des neiges',
    'iced-heart-vanilla': 'Cœur glacé vanille',
    'iced-leaf-mint': 'Rosée de givre',
    'iced-leaf-vanilla': 'Flocon vanille',
    'hot-heart-baileys': 'Cœur irlandais',
    'hot-leaf-baileys': 'Feuille café',
    'iced-heart-baileys': 'Cœur glacé Baileys',
    'iced-leaf-baileys': 'Rosée irlandaise',
    'hot-heart-erable': "Cœur d'érable",
    'hot-leaf-erable': "Feuille d'érable",
    'iced-heart-erable': "Cœur glacé d'érable",
    'iced-leaf-erable': "Rosée d'érable",
  };

  const RECIPE_KEYS = Object.keys(RECIPE_NAMES);
  const IMAGE_BASE = 'assets/images/coffee/';
  const IMAGE_EXT = '.svg';
  const ASSET_VERSION = '12';
  const CACHE_BUST = /^https?:$/.test(window.location.protocol) ? `?v=${ASSET_VERSION}` : '';
  const imageUrl = (key) => `${IMAGE_BASE}${key}${IMAGE_EXT}${CACHE_BUST}`;
  const STORAGE_KEY = 'cafe-calin-v3';
  const WEATHER_KEY = 'cafe-calin-weather';
  const WEATHER_URL =
    'https://api.open-meteo.com/v1/forecast?latitude=46.0497&longitude=-73.7167&current=temperature_2m&timezone=America%2FToronto';
  const MAX_PHRASE = 140;
  const WHEEL = { itemHeight: 56, repeats: 11, centerCopy: 5 };
  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');
  const COARSE_POINTER = window.matchMedia('(pointer: coarse)');

  /* ------------------------------------------------------------------------
     État
     ------------------------------------------------------------------------ */
  const state = { temp: 0, art: 0, cream: 0 };
  let pendingPhrase = '';
  let renderedKey = '';
  let activeLayer = 0;
  let isSpinning = false;
  let isPreparing = false;
  let currentShare = null;
  let toastTimer = null;
  let successTimer = null;
  let lastFocusedBeforeModal = null;

  const wheels = {};
  const layers = [];

  /* ------------------------------------------------------------------------
     Utilitaires
     ------------------------------------------------------------------------ */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function keyFromIndices(indices) {
    return DIMENSIONS.map((dim, i) => CATALOG[dim][indices[i]].id).join('-');
  }

  function currentKey() {
    return keyFromIndices(DIMENSIONS.map((dim) => state[dim]));
  }

  function currentIds() {
    return DIMENSIONS.map((dim) => CATALOG[dim][state[dim]].id);
  }

  function currentLabels() {
    return DIMENSIONS.map((dim) => CATALOG[dim][state[dim]].label);
  }

  function altFor(indices) {
    const temp = CATALOG.temp[indices.temp].id;
    const art = CATALOG.art[indices.art].id;
    const cream = CATALOG.cream[indices.cream].id;
    const world = WORLD_BY_CREAM[cream].id;
    const tempText = temp === 'hot' ? 'chaud' : 'glacé';
    const artText = art === 'heart' ? 'un dessin de cœur' : 'un dessin de feuille';
    const creamText =
      {
        mint: 'une canne de bonbons à la menthe de Noël',
        vanilla: 'une saveur vanille',
        baileys: 'une touche de Baileys',
        erable: "une liqueur à la crème et sirop d'érable",
      }[cream] || 'une saveur vanille';
    const worldText =
      {
        noel: 'dans un décor de Noël',
        vanilla: 'dans une maison vanille',
        baileys: 'dans un bar à Baileys',
        erable: 'dans une cabane à sucre',
      }[world] || 'dans un décor de Noël';
    return `Illustration d'un café ${tempText} avec ${artText} sur la mousse, ${creamText}, ${worldText}.`;
  }

  function slugify(text) {
    return text
      .replace(/œ/g, 'oe')
      .replace(/æ/g, 'ae')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /* ------------------------------------------------------------------------
     Sauvegarde locale
     ------------------------------------------------------------------------ */
  let phraseInput;

  function save() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          temp: state.temp,
          art: state.art,
          cream: state.cream,
          phrase: phraseInput ? phraseInput.value : '',
        })
      );
    } catch (error) {
      /* stockage indisponible : la page fonctionne quand même */
    }
  }

  function restore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return;
      DIMENSIONS.forEach((dim) => {
        const index = Number(data[dim]);
        if (Number.isInteger(index) && index >= 0 && index < CATALOG[dim].length) {
          state[dim] = index;
        }
      });
      if (typeof data.phrase === 'string') pendingPhrase = data.phrase.slice(0, MAX_PHRASE);
    } catch (error) {
      /* données illisibles : valeurs par défaut */
    }
  }

  /* ------------------------------------------------------------------------
     Références DOM
     ------------------------------------------------------------------------ */
  const randomBtn = $('#randomBtn');
  const weatherTemp = $('#weatherTemp');
  const wheelLive = $('#wheelLive');
  const creationImgA = $('#creationImgA');
  const creationImgB = $('#creationImgB');
  const previewCaption = $('.preview__caption');
  const comboName = $('#comboName');
  const phraseCount = $('#phraseCount');
  const clearPhrase = $('#clearPhrase');
  const shareBtn = $('#shareBtn');
  const shareBtnText = $('#shareBtnText');
  const shareModal = $('#shareModal');
  const modalDialog = $('.modal__dialog', shareModal);
  const modalClose = $('#modalClose');
  const sharePreview = $('#sharePreview');
  const nativeShareBtn = $('#nativeShareBtn');
  const downloadCard = $('#downloadCard');
  const toast = $('#toast');

  layers.push(creationImgA, creationImgB);

  /* ------------------------------------------------------------------------
     Roulette infinie
     ------------------------------------------------------------------------ */
  class Wheel {
    constructor(element, key, options, initialIndex, onChange) {
      this.el = element;
      this.key = key;
      this.options = options;
      this.n = options.length;
      this.onChange = onChange;
      this.viewport = $('.wheel__viewport', element);
      this.index = initialIndex;
      this.itemCount = this.n * WHEEL.repeats;
      this.maxK = this.itemCount - 1;
      this.items = [];
      this.spinning = false;
      this.dragging = false;
      this.normalizing = false;
      this.scrollRaf = null;
      this.spinRaf = null;
      this.settleTimer = null;
      this.drag = null;
      this.lastScrollAt = 0;
      this.suppressClickUntil = 0;
      this.lastSpinK = -1;

      this.build();
      this.bind();
      this.jumpToCenter(this.index);
      this.updateActive(this.index);
    }

    build() {
      const reel = document.createElement('div');
      reel.className = 'wheel__reel';
      const fragment = document.createDocumentFragment();

      for (let copy = 0; copy < WHEEL.repeats; copy += 1) {
        for (let i = 0; i < this.n; i += 1) {
          const item = document.createElement('div');
          item.className = 'wheel__item';
          if (this.options[i].label.length > 16) item.classList.add('is-long');
          item.dataset.index = String(i);
          item.textContent = this.options[i].label;
          item.setAttribute('aria-hidden', 'true');
          fragment.appendChild(item);
          this.items.push(item);
        }
      }

      reel.appendChild(fragment);
      this.viewport.replaceChildren(reel);
      this.reel = reel;
    }

    centerK(index) {
      return WHEEL.centerCopy * this.n + index;
    }

    jumpToCenter(index) {
      this.normalizing = true;
      this.viewport.scrollTop = this.centerK(index) * WHEEL.itemHeight;
      this.normalizing = false;
    }

    updateActive(index) {
      const n = this.n;
      for (let k = 0; k < this.items.length; k += 1) {
        this.items[k].classList.toggle('is-active', k % n === index);
      }
    }

    applyK(k, notify) {
      const boundedK = clamp(k, 0, this.maxK);
      const index = ((boundedK % this.n) + this.n) % this.n;
      const changed = index !== this.index;
      this.index = index;
      this.updateActive(index);
      if (changed && notify) this.onChange(index, this.key);
    }

    onScroll() {
      if (this.spinning || this.dragging) return;
      this.lastScrollAt = performance.now();
      if (this.normalizing || this.scrollRaf) return;

      this.scrollRaf = requestAnimationFrame(() => {
        this.scrollRaf = null;
        if (this.spinning || this.dragging) return;
        const k = Math.round(this.viewport.scrollTop / WHEEL.itemHeight);
        this.applyK(k, true);
        this.scheduleSettle();
      });
    }

    scheduleSettle(delay = 120) {
      if (this.spinning || this.dragging) return;
      window.clearTimeout(this.settleTimer);
      this.settleTimer = window.setTimeout(() => this.settle(), delay);
    }

    settle() {
      if (this.spinning || this.dragging) return;
      const k = clamp(Math.round(this.viewport.scrollTop / WHEEL.itemHeight), 0, this.maxK);
      const target = this.centerK(this.index);
      if (k !== target) {
        this.normalizing = true;
        this.viewport.scrollTop = target * WHEEL.itemHeight;
        requestAnimationFrame(() => {
          this.normalizing = false;
        });
      }
    }

    scrollToK(k, behavior = 'smooth') {
      const top = clamp(k, 0, this.maxK) * WHEEL.itemHeight;
      const mode = behavior === 'smooth' && !REDUCED_MOTION.matches ? 'smooth' : 'auto';
      this.viewport.scrollTo({ top, behavior: mode });
      this.lastScrollAt = performance.now();
      if (mode === 'auto') this.applyK(k, true);
      this.scheduleSettle(mode === 'auto' ? 40 : 170);
    }

    step(direction) {
      if (this.spinning) return;
      const currentK = clamp(Math.round(this.viewport.scrollTop / WHEEL.itemHeight), 0, this.maxK);
      let targetK = currentK + direction;

      if (targetK < 0 || targetK > this.maxK) {
        const centered = this.centerK(this.index);
        this.normalizing = true;
        this.viewport.scrollTop = centered * WHEEL.itemHeight;
        this.normalizing = false;
        targetK = centered + direction;
      }

      this.scrollToK(targetK, 'smooth');
    }

    bind() {
      this.viewport.addEventListener('scroll', () => this.onScroll(), { passive: true });

      $$('.wheel__nav', this.el).forEach((button) => {
        button.addEventListener('click', () => this.step(Number(button.dataset.dir)));
      });

      this.viewport.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          this.step(1);
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          this.step(-1);
        }
      });

      // Clic ou tap sur une option voisine.
      this.reel.addEventListener('click', (event) => {
        const item = event.target.closest('.wheel__item');
        if (!item) return;
        if (this.spinning || this.dragging) return;
        if (performance.now() < this.suppressClickUntil) return;
        if (performance.now() - this.lastScrollAt < 220 && !COARSE_POINTER.matches) return;
        const targetK = this.items.indexOf(item);
        if (targetK < 0) return;
        const currentK = Math.round(this.viewport.scrollTop / WHEEL.itemHeight);
        if (targetK !== currentK) this.scrollToK(targetK, 'smooth');
      });

      // Glisser-déposer à la souris (le tactile utilise le scroll natif).
      this.viewport.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'mouse' || event.button !== 0 || this.spinning) return;
        // On ne capture le pointeur qu'au premier vrai déplacement : un simple
        // clic doit continuer à cibler l'option voisine pour la sélectionner.
        this.drag = {
          pointerId: event.pointerId,
          startY: event.clientY,
          startScroll: this.viewport.scrollTop,
          moved: false,
        };
        this.dragging = true;
        this.el.classList.add('is-dragging');
        window.clearTimeout(this.settleTimer);
      });

      this.viewport.addEventListener('pointermove', (event) => {
        if (!this.drag || event.pointerId !== this.drag.pointerId) return;
        const dy = event.clientY - this.drag.startY;
        if (!this.drag.moved && Math.abs(dy) > 3) {
          this.drag.moved = true;
          try {
            this.viewport.setPointerCapture(event.pointerId);
          } catch (error) {
            /* capture facultative */
          }
        }
        if (!this.drag.moved) return;
        const next = clamp(this.drag.startScroll - dy, 0, this.maxK * WHEEL.itemHeight);
        this.viewport.scrollTop = next;
        this.applyK(Math.round(next / WHEEL.itemHeight), true);
      });

      const endDrag = (event) => {
        if (!this.drag || event.pointerId !== this.drag.pointerId) return;
        const wasMoved = this.drag.moved;
        this.drag = null;
        this.dragging = false;
        this.el.classList.remove('is-dragging');
        if (!wasMoved) return; // simple clic : on laisse l'événement click choisir l'option voisine
        this.suppressClickUntil = performance.now() + 140;
        const k = clamp(Math.round(this.viewport.scrollTop / WHEEL.itemHeight), 0, this.maxK);
        this.scrollToK(k, 'smooth');
      };

      this.viewport.addEventListener('pointerup', endDrag);
      this.viewport.addEventListener('pointercancel', endDrag);
      this.viewport.addEventListener('lostpointercapture', endDrag);
    }

    /**
     * Fait tourner la roulette et s'arrête sur l'option demandée.
     * @returns {Promise<void>}
     */
    spinTo(targetIndex, { duration = 1300, delay = 0 } = {}) {
      if (this.spinning) return Promise.resolve();

      this.spinning = true;
      this.el.classList.add('is-spinning');
      window.clearTimeout(this.settleTimer);
      if (this.scrollRaf) {
        cancelAnimationFrame(this.scrollRaf);
        this.scrollRaf = null;
      }

      const startIndex = this.index;
      this.jumpToCenter(startIndex);
      const startK = this.centerK(startIndex);
      const cycles = Math.max(2, Math.ceil(8 / this.n));
      const delta = ((targetIndex - startIndex) % this.n + this.n) % this.n;
      let endK = startK + cycles * this.n + delta;
      if (endK > this.maxK) endK = this.maxK - (((this.maxK - targetIndex) % this.n) + this.n) % this.n;

      const startScroll = startK * WHEEL.itemHeight;
      const endScroll = endK * WHEEL.itemHeight;
      const distance = endScroll - startScroll;
      const reduce = REDUCED_MOTION.matches;
      const realDuration = reduce ? 1 : duration;
      const realDelay = reduce ? 0 : delay;
      this.lastSpinK = startK;

      return new Promise((resolve) => {
        const begin = performance.now() + realDelay;

        const tick = (now) => {
          if (!this.spinning) {
            resolve();
            return;
          }
          const t = clamp((now - begin) / realDuration, 0, 1);
          const eased = 1 - Math.pow(1 - t, 4);
          const y = startScroll + distance * eased;

          this.normalizing = true;
          this.viewport.scrollTop = y;
          this.normalizing = false;

          const k = clamp(Math.round(y / WHEEL.itemHeight), 0, this.maxK);
          if (k !== this.lastSpinK) {
            this.lastSpinK = k;
            this.updateActive(((k % this.n) + this.n) % this.n);
          }

          if (t < 1) {
            this.spinRaf = requestAnimationFrame(tick);
            return;
          }

          this.spinRaf = null;
          this.index = targetIndex;
          this.updateActive(targetIndex);
          this.spinning = false;
          this.el.classList.remove('is-spinning');
          this.jumpToCenter(targetIndex);
          this.lastScrollAt = performance.now();
          this.onChange(targetIndex, this.key, { source: 'spin' });
          resolve();
        };

        this.spinRaf = requestAnimationFrame(tick);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Interface : combinaison et illustration
     ------------------------------------------------------------------------ */
  function handleWheelChange(index, key) {
    if (isSpinning) return;
    state[key] = index;
    renderCombo();
    save();
  }

  function preloadImages() {
    RECIPE_KEYS.forEach((key) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = imageUrl(key);
    });
  }

  function swapImage(key, indices) {
    const nextSrc = imageUrl(key);
    const alt = altFor(indices);
    const outgoing = layers[activeLayer];
    const incoming = layers[1 - activeLayer];

    // Les gestionnaires de l'ancienne image ne doivent plus jamais s'exécuter.
    outgoing.onload = null;
    outgoing.onerror = null;

    if (outgoing.getAttribute('src') === nextSrc) {
      outgoing.alt = alt;
      return;
    }

    let revealed = false;
    const reveal = () => {
      // Un seul basculement par changement : sinon l'image affichée et la
      // couche active se désynchronisent (l'univers ne suit plus la saveur).
      if (revealed) return;
      if (incoming.getAttribute('src') !== nextSrc) return;
      revealed = true;
      incoming.onload = null;
      incoming.onerror = null;
      incoming.classList.add('is-active');
      outgoing.classList.remove('is-active');
      activeLayer = layers.indexOf(incoming);
    };

    incoming.onload = reveal;
    incoming.onerror = () => {
      incoming.onload = null;
    };
    incoming.alt = alt;
    incoming.removeAttribute('aria-hidden');
    outgoing.setAttribute('aria-hidden', 'true');
    incoming.src = nextSrc;

    if (incoming.complete && incoming.naturalWidth > 0) reveal();
  }

  const THEMES = {
    mint: { color: '#F2F7F3', accent: '#2F6B52' },
    vanilla: { color: '#FBF4E9', accent: '#B27A3E' },
    baileys: { color: '#F7EEE3', accent: '#8B5A2B' },
    erable: { color: '#FBEAE0', accent: '#D45524' },
  };

  function applyTheme(theme) {
    if (document.documentElement.dataset.theme === theme) return;
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEMES[theme].color);
  }

  function retriggerAnimation(element, className) {
    if (!element) return;
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
  }

  function renderCombo({ animate = true } = {}) {
    const key = currentKey();
    if (key === renderedKey) return;
    renderedKey = key;

    const name = RECIPE_NAMES[key];
    const labels = currentLabels();
    const indices = { temp: state.temp, art: state.art, cream: state.cream };
    const theme = CATALOG.cream[indices.cream].id;

    applyTheme(theme);
    swapImage(key, indices);

    comboName.textContent = name;
    wheelLive.textContent = labels.join(' · ');

    if (animate && !REDUCED_MOTION.matches) {
      retriggerAnimation(previewCaption, 'is-swapping');
    }

    save();
  }

  /* ------------------------------------------------------------------------
     Mot doux
     ------------------------------------------------------------------------ */
  function getTrimmedPhrase() {
    return phraseInput.value.replace(/\s+/g, ' ').trim();
  }

  function autoGrowPhrase() {
    phraseInput.style.height = 'auto';
    const next = Math.min(phraseInput.scrollHeight, 200);
    phraseInput.style.height = `${next}px`;
    phraseInput.style.overflowY = phraseInput.scrollHeight > 200 ? 'auto' : 'hidden';
  }

  function refreshPhraseUI() {
    if (phraseInput.value.length > MAX_PHRASE) {
      phraseInput.value = phraseInput.value.slice(0, MAX_PHRASE);
    }
    const trimmed = getTrimmedPhrase();
    const length = phraseInput.value.length;
    const valid = trimmed.length >= 2;

    phraseCount.textContent = `${length}/${MAX_PHRASE}`;
    clearPhrase.hidden = length === 0;

    autoGrowPhrase();
    refreshShareButton();
  }

  function refreshShareButton() {
    const valid = getTrimmedPhrase().length >= 2;
    const isSuccess = shareBtn.classList.contains('is-success');

    shareBtn.disabled = !valid || isPreparing;
    shareBtn.classList.toggle('is-busy', isPreparing);

    if (isPreparing) {
      shareBtnText.textContent = 'Un instant…';
    } else if (!isSuccess) {
      shareBtnText.textContent = 'Demander avec amour';
    }
  }

  function clearSuccessState() {
    window.clearTimeout(successTimer);
    if (shareBtn.classList.contains('is-success')) {
      shareBtn.classList.remove('is-success');
      refreshShareButton();
    }
  }

  function clearMessage({ focus = false, keepSuccess = false } = {}) {
    phraseInput.value = '';
    save();
    if (keepSuccess) {
      // Le bouton garde quelques instants son état "Demandé avec amour !".
      phraseCount.textContent = `0/${MAX_PHRASE}`;
      clearPhrase.hidden = true;
      autoGrowPhrase();
      shareBtn.disabled = true;
      return;
    }
    clearSuccessState();
    refreshPhraseUI();
    if (focus) phraseInput.focus();
  }

  /* ------------------------------------------------------------------------
     Au hasard
     ------------------------------------------------------------------------ */
  async function randomize() {
    if (isSpinning) return;
    isSpinning = true;
    randomBtn.disabled = true;
    randomBtn.classList.add('is-spinning');
    const label = $('.shuffle__label', randomBtn);
    label.textContent = 'Un instant…';

    const before = currentKey();
    let picks;
    do {
      picks = DIMENSIONS.map((dim) => Math.floor(Math.random() * CATALOG[dim].length));
    } while (keyFromIndices(picks) === before);

    const spins = DIMENSIONS.map((dim, i) =>
      wheels[dim].spinTo(picks[i], { duration: 1250 + i * 120, delay: 30 + i * 110 })
    );

    try {
      await Promise.all(spins);
      DIMENSIONS.forEach((dim, i) => {
        state[dim] = picks[i];
      });
    } finally {
      isSpinning = false;
      randomBtn.disabled = false;
      randomBtn.classList.remove('is-spinning');
      label.textContent = 'Au hasard';
    }

    renderCombo();
    save();
  }

  /* ------------------------------------------------------------------------
     Température actuelle à Rawdon
     ------------------------------------------------------------------------ */
  function showWeatherTemp(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return;
    weatherTemp.textContent = `${Math.round(value)} °C`;
  }

  function readCachedWeather() {
    try {
      const cached = JSON.parse(localStorage.getItem(WEATHER_KEY) || 'null');
      if (cached && typeof cached.temp === 'number') showWeatherTemp(cached.temp);
    } catch (error) {
      /* cache illisible : on garde le tiret */
    }
  }

  async function loadWeather() {
    readCachedWeather();
    try {
      const response = await fetch(WEATHER_URL);
      if (!response.ok) throw new Error('Météo indisponible');
      const data = await response.json();
      const temp = data && data.current ? data.current.temperature_2m : null;
      if (typeof temp !== 'number' || !Number.isFinite(temp)) throw new Error('Température indisponible');
      showWeatherTemp(temp);
      try {
        localStorage.setItem(WEATHER_KEY, JSON.stringify({ temp, at: Date.now() }));
      } catch (error) {
        /* stockage indisponible : l'affichage reste correct */
      }
    } catch (error) {
      /* hors ligne : la dernière température connue reste affichée */
    }
  }

  /* ------------------------------------------------------------------------
     Toast & célébration discrète
     ------------------------------------------------------------------------ */
  function showToast(message, duration = 3000) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), duration);
  }

  function celebrateShare() {
    window.clearTimeout(successTimer);
    shareBtn.classList.remove('is-busy');
    shareBtn.classList.add('is-success');
    shareBtn.disabled = true;
    shareBtnText.textContent = 'Demandé avec amour !';
    // Le message est effacé pour la commande suivante.
    clearMessage({ keepSuccess: true });
    showToast("C'est demandé avec amour.");

    successTimer = window.setTimeout(() => {
      shareBtn.classList.remove('is-success');
      refreshPhraseUI();
    }, 3600);
  }

  /* ------------------------------------------------------------------------
     Illustration pour la carte (y compris en file://)
     ------------------------------------------------------------------------ */
  let embeddedPromise = null;

  function loadEmbeddedImages() {
    if (window.CAFE_IMAGE_DATA) return Promise.resolve(window.CAFE_IMAGE_DATA);
    if (!embeddedPromise) {
      embeddedPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'assets/coffee-data.js';
        script.async = true;
        script.onload = () => {
          if (window.CAFE_IMAGE_DATA) resolve(window.CAFE_IMAGE_DATA);
          else reject(new Error('Illustrations embarquées indisponibles'));
        };
        script.onerror = () => reject(new Error('Illustrations embarquées indisponibles'));
        document.head.appendChild(script);
      });
    }
    return embeddedPromise;
  }

  function loadCanvasImage(src, useCors) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      if (useCors) img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Illustration introuvable'));
      img.src = src;
      if (img.complete && img.naturalWidth > 0) resolve(img);
    });
  }

  async function ensureCanvasFonts() {
    if (!document.fonts || !document.fonts.load) return;
    try {
      await Promise.all([
        document.fonts.load('600 42px "Fraunces"', 'Café Câlin'),
        document.fonts.load('italic 500 40px "Fraunces"', '« Un mot doux »'),
        document.fonts.load('600 40px "DM Sans"', 'Chaud · Cœur · Menthe'),
      ]);
      await document.fonts.ready;
    } catch (error) {
      /* polices de repli */
    }
  }

  /* ------------------------------------------------------------------------
     Carte illustrée (Canvas 1080 × 1350)
     ------------------------------------------------------------------------ */
  const CARD = { width: 1080, height: 1350 };
  const CARD_INK = '#2C211B';
  const CARD_ACCENT = '#C46B52';

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawCover(ctx, img, x, y, w, h, focusY = 0.3) {
    const ir = img.naturalWidth / img.naturalHeight;
    const tr = w / h;
    let sw;
    let sh;
    let sx;
    let sy;
    if (ir > tr) {
      sh = img.naturalHeight;
      sw = sh * tr;
      sx = (img.naturalWidth - sw) / 2;
      sy = 0;
    } else {
      sw = img.naturalWidth;
      sh = sw / tr;
      sx = 0;
      sy = (img.naturalHeight - sh) * focusY;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }

  function drawHeart(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-2.2, 6.4, -11, 1.6, -11, -3.8);
    ctx.bezierCurveTo(-11, -7.8, -8, -10.4, -4.8, -10.4);
    ctx.bezierCurveTo(-2.4, -10.4, -0.7, -9.1, 0, -7.4);
    ctx.bezierCurveTo(0.7, -9.1, 2.4, -10.4, 4.8, -10.4);
    ctx.bezierCurveTo(8, -10.4, 11, -7.8, 11, -3.8);
    ctx.bezierCurveTo(11, 1.6, 2.2, 6.4, 0, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBrandMark(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = CARD_INK;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF9F1';
    ctx.strokeStyle = '#FFF9F1';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    roundRectPath(ctx, -13, -1, 21, 13, 5.5);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(9.5, 4.5, 5, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(-17, 16.5);
    ctx.lineTo(15, 16.5);
    ctx.stroke();
    ctx.globalAlpha = 1;

    drawHeart(ctx, -1.5, -12.5, 13, '#E08A6C');
    ctx.restore();
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const words = text.split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';

    const breakWord = (word) => {
      let chunk = '';
      for (const char of word) {
        if (ctx.measureText(chunk + char).width > maxWidth && chunk) {
          lines.push(chunk);
          chunk = char;
        } else {
          chunk += char;
        }
      }
      return chunk;
    };

    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) {
        lines.push(line);
        line = '';
      }
      line = ctx.measureText(word).width > maxWidth ? breakWord(word) : word;
    }
    if (line) lines.push(line);
    return lines;
  }

  function fitPhraseLines(ctx, text, maxWidth, maxLines) {
    let lastLines = [];
    let lastSize = 28;
    for (let size = 43; size >= 25; size -= 1) {
      ctx.font = `italic 500 ${size}px "Fraunces", Georgia, serif`;
      const lines = wrapCanvasText(ctx, text, maxWidth);
      lastLines = lines;
      lastSize = size;
      if (lines.length <= maxLines) return { lines, size };
    }
    const lines = lastLines.slice(0, maxLines);
    let last = lines[maxLines - 1] || '';
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last.replace(/\s+$/, '')}…`;
    return { lines, size: lastSize };
  }

  function drawShareCard(canvas, img, data) {
    const ctx = canvas.getContext('2d');
    const W = CARD.width;
    const H = CARD.height;
    const { selection, phrase } = data;
    const accent = data.accent || CARD_ACCENT;

    ctx.save();

    // ---- Fond ----
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#FBF7F1');
    bg.addColorStop(1, '#F6F0E8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // ---- En-tête ----
    drawBrandMark(ctx, 104, 102);

    ctx.fillStyle = CARD_INK;
    ctx.font = '600 42px "Fraunces", Georgia, serif';
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillText('Café Câlin', 148, 114);

    // ---- Illustration ----
    const px = 72;
    const py = 168;
    const pw = 936;
    const ph = 700;

    ctx.save();
    ctx.shadowColor = 'rgba(44, 33, 27, 0.16)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 18;
    roundRectPath(ctx, px, py, pw, ph, 36);
    ctx.fillStyle = '#F1EAE1';
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, px, py, pw, ph, 36);
    ctx.clip();
    drawCover(ctx, img, px, py, pw, ph, 0.3);
    ctx.restore();

    roundRectPath(ctx, px + 1, py + 1, pw - 2, ph - 2, 35);
    ctx.strokeStyle = 'rgba(44, 33, 27, 0.1)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // ---- Les 3 sélections, sur une seule ligne ----
    const contentWidth = W - 144;
    let selectionSize = 40;
    ctx.font = `600 ${selectionSize}px "DM Sans", system-ui, sans-serif`;
    while (ctx.measureText(selection).width > contentWidth && selectionSize > 26) {
      selectionSize -= 1;
      ctx.font = `600 ${selectionSize}px "DM Sans", system-ui, sans-serif`;
    }
    ctx.fillStyle = CARD_INK;
    ctx.fillText(selection, px, 964);

    // ---- Mot avec amour ----
    const areaTop = 1014;
    const areaHeight = 208;
    const textX = px + 32;
    const maxTextWidth = W - px - textX;
    const fitted = fitPhraseLines(ctx, `« ${phrase} »`, maxTextWidth, 3);
    const lineHeight = fitted.size * 1.3;
    const totalHeight = fitted.lines.length * lineHeight;
    const top = areaTop + (areaHeight - totalHeight) / 2;

    roundRectPath(ctx, px, top + 4, 4, totalHeight - 8, 2);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.fillStyle = CARD_INK;
    ctx.font = `italic 500 ${fitted.size}px "Fraunces", Georgia, serif`;
    ctx.textBaseline = 'middle';
    fitted.lines.forEach((line, index) => {
      ctx.fillText(line, textX, top + lineHeight * (index + 0.5) + 1);
    });
    ctx.textBaseline = 'alphabetic';

    ctx.restore();
  }

  function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
      try {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Export de la carte impossible'));
        }, type, quality);
      } catch (error) {
        reject(error);
      }
    });
  }

  async function buildShareCard({ useEmbedded = location.protocol === 'file:' } = {}) {
    const key = currentKey();
    const labels = currentLabels();
    const selection = labels.join(' · ');
    const phrase = getTrimmedPhrase();
    const theme = currentIds()[2];
    const accent = THEMES[theme].accent;

    await ensureCanvasFonts();

    let source;
    if (useEmbedded) {
      const data = await loadEmbeddedImages();
      source = data[key];
      if (!source) throw new Error('Illustration embarquée manquante');
    } else {
      source = imageUrl(key);
    }

    let img;
    try {
      img = await loadCanvasImage(source, !useEmbedded);
    } catch (error) {
      if (!useEmbedded) return buildShareCard({ useEmbedded: true });
      throw error;
    }

    const canvas = document.createElement('canvas');
    canvas.width = CARD.width;
    canvas.height = CARD.height;
    drawShareCard(canvas, img, { selection, phrase, accent });

    let blob;
    try {
      blob = await canvasToBlob(canvas, 'image/jpeg', 0.93);
    } catch (error) {
      if (!useEmbedded) return buildShareCard({ useEmbedded: true });
      throw error;
    }

    const filename = `demande-cafe-calin-${slugify(labels.join(' '))}.jpg`;
    const file = new File([blob], filename, { type: 'image/jpeg', lastModified: Date.now() });
    const url = URL.createObjectURL(blob);
    const text = `Ma demande chez Café Câlin : ${selection}.\n« ${phrase} »`;

    return { blob, file, url, filename, text };
  }

  /* ------------------------------------------------------------------------
     Partage
     ------------------------------------------------------------------------ */
  function canNativeShareFile(file) {
    try {
      return (
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      );
    } catch (error) {
      return false;
    }
  }

  function setPreparing(value) {
    isPreparing = value;
    refreshShareButton();
  }

  async function handleShareClick() {
    if (isPreparing) return;
    if (getTrimmedPhrase().length < 2) {
      phraseInput.focus();
      return;
    }

    window.clearTimeout(successTimer);
    if (shareBtn.classList.contains('is-success')) shareBtn.classList.remove('is-success');
    setPreparing(true);

    try {
      const card = await buildShareCard();
      if (currentShare && currentShare.url) URL.revokeObjectURL(currentShare.url);
      currentShare = card;

      if (canNativeShareFile(card.file)) {
        try {
          await navigator.share({ files: [card.file], title: 'Ma demande — Café Câlin', text: card.text });
          celebrateShare();
        } catch (error) {
          if (!error || error.name !== 'AbortError') openShareModal(card);
        }
      } else {
        openShareModal(card);
      }
    } catch (error) {
      console.error('Création de la carte impossible :', error);
      showToast("La demande n'a pas pu être créée. Réessaie dans un instant.");
    } finally {
      setPreparing(false);
    }
  }

  function openShareModal(card) {
    sharePreview.src = card.url;
    sharePreview.alt = `Aperçu de ta carte : ${comboName.textContent}`;
    downloadCard.href = card.url;
    downloadCard.download = card.filename;

    nativeShareBtn.hidden = !canNativeShareFile(card.file);

    lastFocusedBeforeModal =
      document.activeElement && document.activeElement !== document.body ? document.activeElement : shareBtn;

    shareModal.hidden = false;
    document.body.classList.add('modal-open');
    document.addEventListener('keydown', onModalKeydown);
    requestAnimationFrame(() => modalClose.focus());
  }

  function closeShareModal() {
    if (shareModal.hidden) return;
    shareModal.hidden = true;
    document.body.classList.remove('modal-open');
    document.removeEventListener('keydown', onModalKeydown);
    const focusTarget = shareBtn.disabled ? phraseInput : lastFocusedBeforeModal || shareBtn;
    if (focusTarget && typeof focusTarget.focus === 'function') focusTarget.focus();
  }

  function onModalKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeShareModal();
      return;
    }
    if (event.key !== 'Tab') return;

    const focusable = $$('button:not([hidden]):not([disabled]), a[href]', modalDialog).filter(
      (el) => el.offsetParent !== null
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  async function shareFromModal() {
    if (!currentShare) return;
    try {
      await navigator.share({ files: [currentShare.file], title: 'Ma demande — Café Câlin', text: currentShare.text });
      closeShareModal();
      celebrateShare();
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      showToast("L'envoi n'a pas abouti. Tu peux télécharger l'image.");
    }
  }

  /* ------------------------------------------------------------------------
     Initialisation
     ------------------------------------------------------------------------ */
  function bindUI() {
    randomBtn.addEventListener('click', randomize);

    phraseInput.addEventListener('input', () => {
      refreshPhraseUI();
      clearSuccessState();
      save();
    });

    shareBtn.addEventListener('click', handleShareClick);

    clearPhrase.addEventListener('click', () => {
      if (!phraseInput.value) return;
      clearMessage({ focus: true });
    });

    modalClose.addEventListener('click', closeShareModal);
    $$('[data-close-modal]', shareModal).forEach((el) => el.addEventListener('click', closeShareModal));
    nativeShareBtn.addEventListener('click', shareFromModal);
    downloadCard.addEventListener('click', () => {
      // La carte est déjà générée : on vide le message pour la commande suivante.
      clearMessage();
      window.setTimeout(() => showToast('Image téléchargée.', 2200), 250);
    });
  }

  function clearLegacyPwaCache() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
        .catch(() => {});
    }
    if ('caches' in window) {
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys.filter((key) => key.startsWith('cafe-calin-')).map((key) => caches.delete(key))
          )
        )
        .catch(() => {});
    }
  }

  function init() {
    clearLegacyPwaCache();
    restore();
    phraseInput = $('#phrase');

    DIMENSIONS.forEach((dim) => {
      const el = $(`.wheel[data-wheel="${dim}"]`);
      wheels[dim] = new Wheel(el, dim, CATALOG[dim], state[dim], handleWheelChange);
    });

    phraseInput.value = pendingPhrase;
    bindUI();
    refreshPhraseUI();
    renderCombo();
    loadWeather();

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(preloadImages, { timeout: 2200 });
    } else {
      window.setTimeout(preloadImages, 1000);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        DIMENSIONS.forEach((dim) => {
          if (!wheels[dim].spinning && !wheels[dim].dragging) wheels[dim].jumpToCenter(wheels[dim].index);
        });
      });
    }

  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
