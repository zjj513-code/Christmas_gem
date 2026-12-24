(() => {
  'use strict';

  /* ========================================================================
     1. Personalization & Content
     ======================================================================== */
  const DEFAULTS = {
    to: '亲爱的',
    from: '解晴',
    msg: '恭喜你，成功浪费了人生宝贵的 15 秒钟来追一只像素狗。\n看在你这么执着的份上，勉为其难祝你圣诞快乐吧！\n新的一年少内耗、多开心、钱包鼓鼓——对了，有空记得多找我玩。'
  };

  // Mischievous 5-tap puppy chase script (0 = initial, 1..4 = dodges, 5 = caught!)
  const CHASE_STEPS = [
    {
      narrator: '圣诞礼物在我这，有本事点我一下呀',
      tag: '来点我',
      mood: 'normal',
      poof: ''
    },
    {
      narrator: '就这手速？大耳朵一甩就躲过去了',
      tag: '略略略',
      mood: 'cheeky',
      poof: '咻!'
    },
    {
      narrator: '不是吧，这都抓不到，你平时抢红包也这样？',
      tag: '慢死了~',
      mood: 'cheeky',
      poof: '溜了!'
    },
    {
      narrator: '行吧看你怪可怜的，这次我真不跑了，来吧',
      tag: '我不跑',
      mood: 'cheeky',
      poof: '哒哒哒!'
    },
    {
      narrator: '哈哈骗你的！小狗说话本来就不算数，最后一下！',
      tag: '急了急了',
      mood: 'nervous',
      poof: '骗你的!'
    },
    {
      narrator: '好好好别戳了别戳了，耳朵都要被你薅秃了，给你行了吧！',
      tag: '我投降',
      mood: 'caught',
      poof: '抓住了!'
    }
  ];

  // Distinct arena spots (% coordinates keeping puppy safely inside walls)
  const ARENA_SPOTS = [
    { x: 50, y: 52 }, // 0: center start
    { x: 75, y: 26 }, // 1: top-right
    { x: 25, y: 74 }, // 2: bottom-left
    { x: 26, y: 27 }, // 3: top-left
    { x: 74, y: 73 }, // 4: bottom-right
    { x: 50, y: 50 }  // 5: center caught!
  ];

  const MISS_QUIPS = [
    '戳空气呢？狗在那边，眼神不太好使啊',
    '屏幕都要被你戳穿了，小狗毫发无伤',
    '空军咯～瞄准那只白团子行不行'
  ];

  const PET_QUIPS = [
    '别乱摸，圣诞帽要歪了，摸一下收你两块钱',
    '行了行了，看在过节的份上给你蹭两下 ♥',
    '摸够没？祝你明年暴富，富了别忘了我（重点）',
    '汪！圣诞快乐啦，不准欺负小狗！'
  ];

  const COOL_PET_QUIPS = [
    '墨镜一戴，谁都不爱。摸一下依然收你 50',
    '大佬小狗现在只接受奶茶贿赂，不接受白嫖',
    '行吧随便你摸，狗生就这样了… 躺平'
  ];

  const STAR_EGG_QUIPS = [
    '星星都要被你点冒烟了，放心，2026 的愿望包灵的！',
    '再点树顶星星就要申请工伤赔偿了 ★',
    '好了好了愿望已加急置顶，保真！'
  ];

  const GIFTS = [
    {
      tag: '暖冬限定券',
      title: '请你喝奶茶兑换券',
      desc: '下次见面凭截图领取一杯奶茶。'
    },
    {
      tag: '小狗预约',
      title: '暴富沾光预约券',
      desc: '祝你明年发大财，本券持有者明年需自觉请我吃顿好的。'
    },
    {
      tag: '尊贵特权',
      title: '地球氧气畅吸年卡',
      desc: '凭本券可在 2026 年免费呼吸空气，不限次数、不限流量，先吸先得。'
    },
    {
      tag: '权威认证',
      title: '明天准时到来保证书',
      desc: '经大耳朵小狗精密测算：不出意外的话，今天过完明天就会来。不用谢。'
    },
    {
      tag: '黑科技',
      title: '物理黑屏体验券',
      desc: '觉得屏幕太刺眼？现在把眼睛闭上，画面瞬间变黑。最终解释权归小狗所有。'
    },
    {
      tag: '养生秘籍',
      title: '口渴解决方案指南',
      desc: '当你觉得口渴的时候，喝一口水通常就不那么渴了。剩下的靠你自己悟。'
    },
    {
      tag: '情绪价值',
      title: '假装中了 100 万券',
      desc: '虽然这张券什么也换不了，但你可以闭眼假装自己中了 100 万，先爽三秒再说。'
    },
    {
      tag: '法务免责',
      title: '本券无效声明书',
      desc: '恭喜抽中全池最稀有卡片！它的唯一作用就是郑重通知你——你的抽奖次数已用完。'
    }
  ];

  const state = {
    to: DEFAULTS.to,
    from: DEFAULTS.from,
    msg: DEFAULTS.msg,
    cardId: '',
    chaseHits: 0,
    chaseLocked: false,
    missIndex: 0,
    consecutiveMisses: 0,
    petIndex: 0,
    petCount: 0,
    starEggIndex: 0,
    brandTaps: 0,
    snowstorm: false,
    litOrnaments: new Set(),
    starLit: false,
    giftDrawn: false,
    giftCheatTaps: 0,
    foundEggs: new Set(),
    lastGiftIndex: -1
  };

  function readQueryParams() {
    try {
      const injected = window.__CARD_DATA__;
      if (injected && typeof injected === 'object') {
        const to = typeof injected.to === 'string' ? injected.to.trim().slice(0, 24) : '';
        const from = typeof injected.from === 'string' ? injected.from.trim().slice(0, 24) : '';
        const msg = typeof injected.msg === 'string' ? injected.msg.trim().slice(0, 160) : '';
        const id = typeof injected.cardId === 'string' ? injected.cardId : '';
        if (to) state.to = to;
        if (from) state.from = from;
        if (msg) state.msg = msg;
        if (/^[a-z0-9]{6,24}$/.test(id)) state.cardId = id;
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const to = (params.get('to') || '').trim().slice(0, 24);
      const from = (params.get('from') || '').trim().slice(0, 24);
      const msg = (params.get('msg') || '').trim().slice(0, 160);
      if (to) state.to = to;
      if (from) state.from = from;
      if (msg) state.msg = msg;
      const id = params.get('card');
      if (/^[a-z0-9]{6,24}$/.test(id || '')) state.cardId = id;
    } catch {}
  }

  function applyPersonalization() {
    document.getElementById('chase-recipient').textContent = state.to;
    document.getElementById('card-recipient').textContent = state.to;
    document.getElementById('card-message').textContent = state.msg;
    document.getElementById('card-sender').textContent = state.from;
    document.title = `Merry Christmas · 给 ${state.to} 的像素圣诞贺卡`;
  }

  /* ========================================================================
     2. Soft 8-bit Chiptune Synth (Web Audio API — zero external audio files)
     ======================================================================== */
  class PixelSynth {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.userMuted = false;
      this.timer = null;
      this.step = 0;
      this.isPlaying = false;
      this.melody = [
        [392.0, 1], [523.25, 1], [523.25, 0.5], [587.33, 0.5], [523.25, 0.5], [493.88, 0.5],
        [440.0, 1], [440.0, 1], [440.0, 1],
        [587.33, 1], [587.33, 0.5], [659.25, 0.5], [587.33, 0.5], [523.25, 0.5],
        [493.88, 1], [392.0, 1], [392.0, 1],
        [659.25, 1], [659.25, 0.5], [698.46, 0.5], [659.25, 0.5], [587.33, 0.5],
        [523.25, 1], [440.0, 1], [392.0, 0.5], [392.0, 0.5],
        [440.0, 1], [587.33, 1], [493.88, 1], [523.25, 2.2]
      ];
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try { this.ctx = new AudioCtx(); } catch { return null; }
        this.output = this.ctx.createGain();
        this.output.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    playTone(freq, type = 'triangle', volume = 0.06, duration = 0.25) {
      if (!this.enabled || document.hidden) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.output);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playDodge(hitCount) {
      const base = [392, 440, 523.25, 659.25, 783.99][hitCount];
      this.playTone(base, 'square', 0.032, 0.08);
      setTimeout(() => this.playTone(base * 1.45, 'square', 0.03, 0.11), 55);
    }

    playMiss() {
      this.playTone(230, 'triangle', 0.045, 0.12);
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 'square', 0.035, 0.18), idx * 80);
      });
    }

    playPixelTick(progress) {
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
      const idx = Math.min(scale.length - 1, Math.floor(progress * scale.length));
      this.playTone(scale[idx], 'triangle', 0.032, 0.075);
    }

    playEasterEgg() {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      notes.forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 'square', 0.032, 0.14), idx * 65);
      });
    }

    playMercy() {
      this.playTone(130.81, 'square', 0.06, 0.16);
      setTimeout(() => this.playTone(98.0, 'square', 0.055, 0.22), 90);
      setTimeout(() => this.playTone(261.63, 'triangle', 0.055, 0.16), 210);
      setTimeout(() => this.playTone(392.0, 'square', 0.04, 0.2), 310);
    }

    startBgm() {
      if (this.isPlaying || !this.enabled) return;
      if (!this.ensureContext()) return;
      if (this.output) this.output.gain.value = 1;
      this.isPlaying = true;
      this.scheduleNext();
    }

    scheduleNext() {
      if (!this.isPlaying) return;
      const [freq, beats] = this.melody[this.step % this.melody.length];
      this.playTone(freq, 'triangle', 0.055, 0.36);
      this.step += 1;
      this.timer = setTimeout(() => this.scheduleNext(), beats * 380);
    }

    stopBgm() {
      this.isPlaying = false;
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
      }
    }

    setSound(enabled, fromUser = true) {
      if (fromUser) this.userMuted = !enabled;
      this.enabled = enabled ? !!this.ensureContext() : false;
      if (this.output) this.output.gain.value = this.enabled ? 1 : 0;
      if (this.enabled) this.startBgm();
      else this.stopBgm();
      return this.enabled;
    }
  }

  const synth = new PixelSynth();

  /* ========================================================================
     3. Square Pixel Snowfall & Pixel Confetti Canvas
     ======================================================================== */
  const canvas = document.getElementById('pixel-canvas');
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const snowPixels = [];
  const bursts = [];
  const SNOW_COUNT = 44;
  const SNOWSTORM_COUNT = 165;

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createSnowPixel(randomY = true, storm = state.snowstorm) {
    const sizes = storm ? [3, 4, 5, 6] : [3, 4];
    const size = sizes[Math.floor(Math.random() * sizes.length)];
    const stormPalette = [
      '#7ca7c7',
      '#a8c9e0',
      'rgba(217, 104, 70, 0.72)',
      'rgba(230, 180, 80, 0.8)',
      'rgba(54, 112, 88, 0.65)'
    ];
    const isOutlinedFlake = storm && Math.random() < 0.42;
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -10,
      size,
      flake: isOutlinedFlake,
      vy: storm ? 1.45 + size * 0.36 : 0.38 + size * 0.12,
      vx: storm ? -1.05 - Math.random() * 1.45 : (Math.random() - 0.5) * 0.24,
      color: storm
        ? stormPalette[Math.floor(Math.random() * stormPalette.length)]
        : (Math.random() > 0.3 ? 'rgba(214, 200, 182, 0.65)' : 'rgba(217, 104, 70, 0.22)')
    };
  }

  function initSnow() {
    snowPixels.length = 0;
    const count = state.snowstorm ? SNOWSTORM_COUNT : SNOW_COUNT;
    for (let i = 0; i < count; i++) {
      snowPixels.push(createSnowPixel(true, state.snowstorm));
    }
  }

  function spawnPixelBurst(x, y, count = 14) {
    if (reducedMotion.matches) return;
    const palette = ['#d96846', '#e6b450', '#2e5e4e', '#ffffff', '#26221e'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 1.4 + Math.random() * 2.8;
      bursts.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: Math.random() > 0.45 ? 5 : 4,
        alpha: 1,
        decay: 0.024 + Math.random() * 0.018,
        color: palette[i % palette.length]
      });
    }
  }

  function animateCanvas() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < snowPixels.length; i++) {
      const p = snowPixels[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.y > height + 10) {
        p.y = -8;
        p.x = Math.random() * width;
      }
      if (p.x > width + 10) p.x = -8;
      if (p.x < -10) p.x = width + 8;
      const rx = Math.round(p.x);
      const ry = Math.round(p.y);
      if (p.flake) {
        // Crisp outlined pixel snowflake that stays vivid on both cream & white paper
        ctx.fillStyle = '#6c95b5';
        ctx.fillRect(rx - 1, ry - 1, p.size + 2, p.size + 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx, ry, p.size, p.size);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(rx, ry, p.size, p.size);
      }
    }

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.09;
      b.alpha -= b.decay;
      if (b.alpha <= 0) {
        bursts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = b.alpha;
      ctx.fillStyle = b.color;
      ctx.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size);
      ctx.restore();
    }

    requestAnimationFrame(animateCanvas);
  }

  /* ========================================================================
     4. ACT 1: Mischievous 5-Tap White Big-Eared Puppy Chase
     ======================================================================== */
  const eggToast = document.getElementById('egg-toast');
  const eggToastTitle = document.getElementById('egg-toast-title');
  const eggToastSub = document.getElementById('egg-toast-sub');
  const TOTAL_EGGS = 5;
  let eggToastHideTimer = null;
  let eggToastCleanupTimer = null;

  function showEggToast(eggId, eggName) {
    const isNew = !state.foundEggs.has(eggId);
    state.foundEggs.add(eggId);
    const count = state.foundEggs.size;

    if (count === TOTAL_EGGS && isNew) {
      eggToastTitle.textContent = '找到彩蛋啦！全 5 个隐藏彩蛋已集齐！';
      eggToastSub.textContent = `解锁最后一个「${eggName}」(${count}/${TOTAL_EGGS})`;
    } else if (isNew) {
      eggToastTitle.textContent = `找到彩蛋啦！（${count}/${TOTAL_EGGS}）`;
      eggToastSub.textContent = `解锁隐藏彩蛋：${eggName}`;
    } else {
      eggToastTitle.textContent = '找到彩蛋啦！';
      eggToastSub.textContent = `${eggName} · 已解锁 ${count}/${TOTAL_EGGS}`;
    }

    clearTimeout(eggToastHideTimer);
    clearTimeout(eggToastCleanupTimer);

    eggToast.classList.remove('show', 'leaving');
    eggToast.setAttribute('aria-hidden', 'false');
    void eggToast.offsetWidth;
    eggToast.classList.add('show');

    eggToastHideTimer = setTimeout(() => {
      eggToast.classList.remove('show');
      eggToast.classList.add('leaving');
      eggToastCleanupTimer = setTimeout(() => {
        eggToast.classList.remove('leaving');
        eggToast.setAttribute('aria-hidden', 'true');
      }, 360);
    }, 2500);
  }

  const brandChip = document.getElementById('brand-chip');
  const brandText = document.getElementById('brand-text');
  const musicToggleBtn = document.getElementById('music-toggle');

  function setSnowstormMode(active) {
    state.snowstorm = active;
    document.body.classList.toggle('snowstorm-active', active);
    brandChip.classList.toggle('snowstorm', active);
    brandText.textContent = active ? 'DEC 25 · SNOWSTORM!!' : 'DEC 25 · PIXEL XMAS';
    initSnow();
    if (active) {
      const rect = brandChip.getBoundingClientRect();
      spawnPixelBurst(rect.left + rect.width / 2, rect.bottom + 8, 26);
      synth.playEasterEgg();
      showEggToast('snowstorm', '像素暴风雪模式');
    } else {
      synth.playTone(523.25, 'triangle', 0.04, 0.12);
    }
  }

  brandChip.addEventListener('click', (e) => {
    e.stopPropagation();
    if (state.snowstorm) {
      state.brandTaps = 0;
      setSnowstormMode(false);
      return;
    }
    state.brandTaps += 1;
    if (state.brandTaps >= 5) {
      state.brandTaps = 0;
      setSnowstormMode(true);
    } else {
      synth.playTone(440 + state.brandTaps * 60, 'triangle', 0.025, 0.06);
    }
  });
  const chaseStage = document.getElementById('chase-stage');
  const chaseArena = document.getElementById('chase-arena');
  const arenaFxLayer = document.getElementById('arena-fx-layer');
  const chasePuppyBtn = document.getElementById('chase-puppy-btn');
  const puppySpeechTag = document.getElementById('puppy-speech-tag');
  const narratorBox = document.getElementById('narrator-box');
  const narratorText = document.getElementById('narrator-text');
  const pawSlots = Array.from(document.querySelectorAll('.paw-slot'));
  const pawCount = document.getElementById('paw-count');
  const pawProgress = document.getElementById('paw-progress');

  const cardStage = document.getElementById('card-stage');

  function updateMusicBtn(playing) {
    musicToggleBtn.classList.toggle('playing', playing);
    musicToggleBtn.setAttribute('aria-pressed', String(playing));
  }

  function tryAutoStartAudio() {
    if (!synth.enabled || synth.userMuted || document.hidden) return false;
    const ctx = synth.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'running') {
      if (!synth.isPlaying) synth.startBgm();
      updateMusicBtn(true);
      return true;
    }
    ctx.resume().then(() => {
      if (ctx.state === 'running' && synth.enabled && !synth.userMuted && !document.hidden) {
        if (!synth.isPlaying) synth.startBgm();
        updateMusicBtn(true);
        removeAudioUnlockListeners();
      }
    }).catch(() => {});
    return false;
  }

  function removeAudioUnlockListeners() {
    document.removeEventListener('pointerdown', unlockAudioOnGesture, true);
    document.removeEventListener('touchstart', unlockAudioOnGesture, true);
    document.removeEventListener('keydown', unlockAudioOnGesture, true);
  }

  function unlockAudioOnGesture(e) {
    if (synth.userMuted || !synth.enabled) {
      removeAudioUnlockListeners();
      return;
    }
    if (e.target && e.target.closest && e.target.closest('#music-toggle')) return;
    if (tryAutoStartAudio()) removeAudioUnlockListeners();
  }

  document.addEventListener('pointerdown', unlockAudioOnGesture, true);
  document.addEventListener('touchstart', unlockAudioOnGesture, true);
  document.addEventListener('keydown', unlockAudioOnGesture, true);

  musicToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const nextEnabled = !synth.enabled;
    updateMusicBtn(synth.setSound(nextEnabled, true));
    if (synth.userMuted) removeAudioUnlockListeners();
  });

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const spokenLine = document.getElementById('spoken-line');
  let typingTimer;
  function finishLine() {
    clearInterval(typingTimer);
    narratorText.textContent = spokenLine.textContent;
    narratorBox.classList.remove('typing');
  }
  narratorBox.addEventListener('click', finishLine);
  narratorBox.addEventListener('keydown', event => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      finishLine();
    }
  });

  function bumpNarrator(text) {
    clearInterval(typingTimer);
    spokenLine.textContent = text;
    narratorBox.classList.remove('bump');
    void narratorBox.offsetWidth;
    narratorBox.classList.add('bump');
    if (reducedMotion.matches || state.chaseHits === 5) return finishLine();
    narratorBox.classList.add('typing');
    let i = 1;
    narratorText.textContent = text[0];
    typingTimer = setInterval(() => {
      narratorText.textContent = text.slice(0, ++i);
      if (i >= text.length) finishLine();
    }, 33);
  }

  function spawnArenaPoof(xPct, yPct, text) {
    if (!text) return;
    const el = document.createElement('span');
    el.className = 'poof-tag';
    el.style.left = `${xPct}%`;
    el.style.top = `${yPct}%`;
    el.textContent = text;
    arenaFxLayer.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  function renderChaseStep(stepIdx, animateHop = false) {
    const info = CHASE_STEPS[stepIdx];
    const spot = ARENA_SPOTS[stepIdx];

    // Add tiny playful jitter on dodge spots (1..4) while staying well inside bounds
    let targetX = spot.x;
    let targetY = spot.y;
    if (stepIdx >= 1 && stepIdx <= 4) {
      targetX += Math.round((Math.random() - 0.5) * 10);
      targetY += Math.round((Math.random() - 0.5) * 8);
    }

    chasePuppyBtn.style.left = `clamp(58px, ${targetX}%, 100% - 58px)`;
    chasePuppyBtn.style.top = `clamp(100px, ${targetY}%, 100% - 88px)`;
    chasePuppyBtn.dataset.mood = stepIdx === 3 ? 'normal' : info.mood;
    chasePuppyBtn.dataset.step = stepIdx;
    puppySpeechTag.textContent = info.tag;

    if (animateHop) {
      chasePuppyBtn.classList.remove('hopping');
      void chasePuppyBtn.offsetWidth;
      chasePuppyBtn.classList.add('hopping');
    }

    bumpNarrator(info.narrator);
    pawSlots.forEach((slot, idx) => slot.classList.toggle('filled', idx < stepIdx));
    pawCount.textContent = `${stepIdx}/5`;
    pawProgress.setAttribute('aria-label', `抓捕进度 ${stepIdx}/5`);
  }

  /* ========================================================================
     4b. Pixel-by-Pixel "MERRY CHRISTMAS" Assembly Engine
     ======================================================================== */
  const pixelBannerCard = document.getElementById('pixel-banner-card');
  const merryCanvasBtn = document.getElementById('merry-canvas-btn');
  const merryCanvas = document.getElementById('merry-canvas');
  const merryCtx = merryCanvas.getContext('2d');
  const skipLabel = document.getElementById('skip');
  const cardRevealBody = document.getElementById('card-reveal-body');

  const PIXEL_FONT = {
    M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
    H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    I: ['111', '010', '010', '010', '010', '010', '111'],
    S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001']
  };

  class MerryPixelBanner {
    constructor(canvasEl, context2d) {
      this.canvas = canvasEl;
      this.ctx = context2d;
      this.gridW = 69;
      this.gridH = 33;
      this.cell = 5;
      this.canvas.width = this.gridW * this.cell;
      this.canvas.height = this.gridH * this.cell;
      this.ctx.imageSmoothingEnabled = false;

      this.pixels = [];
      this.rafId = null;
      this.startTime = 0;
      this.lastTickSound = 0;
      this.completed = false;
      this.isPlaying = false;
      this.onComplete = null;
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    buildTargets() {
      const list = [];

      const addWord = (word, startX, startY, mainColor, hiColor, baseDelay, letterStep) => {
        let cursorX = startX;
        for (let cIdx = 0; cIdx < word.length; cIdx++) {
          const ch = word[cIdx];
          const glyph = PIXEL_FONT[ch];
          if (!glyph) continue;
          const w = glyph[0].length;
          for (let row = 0; row < glyph.length; row++) {
            for (let col = 0; col < w; col++) {
              if (glyph[row][col] !== '1') continue;
              const isTopEdge = row === 0 || glyph[row - 1][col] !== '1';
              list.push({
                tx: cursorX + col,
                ty: startY + row,
                color: isTopEdge ? hiColor : mainColor,
                shadow: true,
                twinkle: false,
                twinkleParity: 0,
                delay: baseDelay + cIdx * letterStep + Math.random() * 210
              });
            }
          }
          // 2px inter-letter gap keeps 1px pixel drop-shadows cleanly separated
          cursorX += w + 2;
        }
      };

      // Row 1: MERRY (width 33, centered at x=18, y=5)
      addWord('MERRY', 18, 5, '#d96846', '#f09576', 160, 175);
      // Row 2: CHRISTMAS (width 59, centered at x=5, y=17)
      addWord('CHRISTMAS', 5, 17, '#367058', '#589c80', 980, 145);

      // Decorative pixel stars & holly accents flanking MERRY
      const addStar = (cx, cy, delayBase, parity) => {
        const pts = [
          [0, -2, '#e6b450'], [0, -1, '#e6b450'],
          [-2, 0, '#e6b450'], [-1, 0, '#e6b450'],
          [0, 0, '#fff2b2'],
          [1, 0, '#e6b450'], [2, 0, '#e6b450'],
          [0, 1, '#e6b450'], [0, 2, '#e6b450']
        ];
        pts.forEach(([dx, dy, color], i) => {
          list.push({
            tx: cx + dx,
            ty: cy + dy,
            color,
            altColor: dx === 0 && dy === 0 ? '#e6b450' : '#f4cf7a',
            shadow: false,
            twinkle: true,
            twinkleParity: parity,
            delay: delayBase + i * 24 + Math.random() * 70
          });
        });
      };

      addStar(9, 8, 2260, 0);
      addStar(59, 8, 2320, 1);

      // Tiny holly dots & bottom pixel garland (alternating marquee twinkle)
      const accents = [
        [14, 11, '#367058', '#589c80', false], [15, 11, '#d96846', '#f09576', true],
        [53, 11, '#d96846', '#f09576', true], [54, 11, '#367058', '#589c80', false],
        [20, 28, '#d96846', '#e6b450', true], [27, 28, '#e6b450', '#d96846', true],
        [34, 28, '#367058', '#e6b450', true], [41, 28, '#e6b450', '#367058', true],
        [48, 28, '#d96846', '#e6b450', true]
      ];
      accents.forEach(([tx, ty, color, altColor, twinkle], idx) => {
        list.push({
          tx,
          ty,
          color,
          altColor,
          shadow: false,
          twinkle,
          twinkleParity: idx % 2,
          delay: 2360 + idx * 35
        });
      });

      // Assign scattered initial pixel positions inside the paper grid
      return list.map((p) => ({
        ...p,
        sx: Math.floor(2 + Math.random() * (this.gridW - 4)),
        sy: Math.floor(2 + Math.random() * (this.gridH - 4)),
        arc: (Math.random() - 0.5) * 6,
        duration: 430 + Math.random() * 110,
        landed: false,
        flashUntil: 0
      }));
    }

    drawBackdrop() {
      const { ctx, gridW, gridH, cell } = this;
      const W = gridW * cell;
      const H = gridH * cell;
      ctx.fillStyle = '#faf5ec';
      ctx.fillRect(0, 0, W, H);

      // Subtle warm editorial pixel grid
      ctx.fillStyle = 'rgba(38, 34, 30, 0.045)';
      for (let x = 0; x <= gridW; x += 2) {
        ctx.fillRect(x * cell, 0, 1, H);
      }
      for (let y = 0; y <= gridH; y += 2) {
        ctx.fillRect(0, y * cell, W, 1);
      }
    }

    stop() {
      clearTimeout(this.twinkleTimer);
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.isPlaying = false;
    }

    play(options = {}) {
      this.stop();
      this.pixels = this.buildTargets();
      this.completed = false;
      this.isPlaying = true;
      this.onComplete = options.onComplete || null;
      this.startTime = performance.now();
      this.lastTickSound = 0;

      merryCanvasBtn.setAttribute('aria-label', '跳过拼字动画');
      skipLabel.hidden = false;
      if (this.reducedMotion) return this.skip();

      const step = (now) => {
        this.renderFrame(now);
        if (this.isPlaying) this.rafId = requestAnimationFrame(step);
      };
      this.rafId = requestAnimationFrame(step);
    }

    skip() {
      if (!this.isPlaying) return;
      for (const pixel of this.pixels) {
        pixel.landed = true;
        pixel.flashUntil = 0;
      }
      this.renderFrame(performance.now());
    }

    finishAssembly() {
      if (this.completed) return;
      this.completed = true;
      this.stop();
      merryCanvasBtn.setAttribute('aria-label', '重播 MERRY CHRISTMAS 像素拼装动画');
      skipLabel.hidden = true;
      if (!this.reducedMotion) {
        const twinkle = () => {
          this.renderFrame(performance.now());
          this.twinkleTimer = setTimeout(twinkle, 520);
        };
        this.twinkleTimer = setTimeout(twinkle, 120);
      }

      const rect = merryCanvas.getBoundingClientRect();
      if (rect.width > 0) {
        spawnPixelBurst(rect.left + rect.width * 0.2, rect.top + rect.height * 0.45, 14);
        spawnPixelBurst(rect.left + rect.width * 0.8, rect.top + rect.height * 0.45, 14);
      }

      if (typeof this.onComplete === 'function') {
        const cb = this.onComplete;
        this.onComplete = null;
        cb();
      }
    }

    renderFrame(now) {
      const { ctx, cell, pixels } = this;
      const elapsed = now - this.startTime;
      this.drawBackdrop();

      let landedCount = 0;
      let newlyLanded = false;
      const twinklePhase = Math.floor(now / 520) % 2 === 1;

      // Pass 1: hard pixel shadows for landed letter pixels
      ctx.fillStyle = '#26221e';
      for (let i = 0; i < pixels.length; i++) {
        const p = pixels[i];
        if (!p.landed && elapsed >= p.delay + p.duration) {
          p.landed = true;
          p.flashUntil = now + 115;
          newlyLanded = true;
        }
        if (p.landed) {
          landedCount += 1;
          if (p.shadow) {
            ctx.fillRect((p.tx + 1) * cell, (p.ty + 1) * cell, cell, cell);
          }
        }
      }

      // Pass 2: draw waiting scattered dust, flying pixel blocks, and landed pixels
      for (let i = 0; i < pixels.length; i++) {
        const p = pixels[i];
        if (p.landed) {
          let fill = p.color;
          if (now < p.flashUntil) {
            fill = '#fff4c4';
          } else if (this.completed && p.twinkle && p.altColor && ((twinklePhase ? 1 : 0) === p.twinkleParity)) {
            fill = p.altColor;
          }
          ctx.fillStyle = fill;
          ctx.fillRect(p.tx * cell, p.ty * cell, cell, cell);
        } else if (elapsed < p.delay) {
          // Scattered loose pixel tile waiting to fly into position
          ctx.globalAlpha = 0.34;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.sx * cell, p.sy * cell, cell, cell);
          ctx.globalAlpha = 1;
        } else {
          // Ease-out cubic movement quantized strictly to integer pixel cells
          const t = Math.min(1, (elapsed - p.delay) / p.duration);
          const ease = 1 - Math.pow(1 - t, 3);
          const cx = Math.round(p.sx + (p.tx - p.sx) * ease);
          const cy = Math.round(p.sy + (p.ty - p.sy) * ease - Math.sin(t * Math.PI) * Math.abs(p.arc));
          ctx.fillStyle = t > 0.86 ? '#fff4c4' : p.color;
          ctx.fillRect(cx * cell, cy * cell, cell, cell);
        }
      }

      if (!this.completed) {
        if (newlyLanded && now - this.lastTickSound > 72) {
          this.lastTickSound = now;
          synth.playPixelTick(landedCount / pixels.length);
        }

        if (landedCount === pixels.length) {
          this.finishAssembly();
        }
      }
    }
  }

  const merryBanner = new MerryPixelBanner(merryCanvas, merryCtx);

  function playGreeting() {
    merryBanner.play({
      onComplete() {
        synth.playVictory();
        const firstReveal = cardRevealBody.hidden;
        cardRevealBody.hidden = false;
        pixelBannerCard.classList.add('joined');
        if (firstReveal && document.activeElement === merryCanvasBtn) {
          document.getElementById('card-message').focus({ preventScroll: true });
        }
        cardRevealBody.classList.add('revealed');
        if (firstReveal && synth.enabled && !synth.userMuted && !synth.isPlaying) {
          setTimeout(() => {
            if (synth.enabled && !synth.userMuted && !synth.isPlaying && !document.hidden) {
              synth.startBgm();
              updateMusicBtn(true);
            }
          }, 320);
        }
      }
    });
  }

  merryCanvasBtn.addEventListener('click', () => {
    if (merryBanner.isPlaying) merryBanner.skip();
    else playGreeting();
  });

  function enterCardStage() {
    chaseStage.classList.add('leaving');
    setTimeout(() => {
      chaseStage.hidden = true;
      pixelBannerCard.classList.remove('joined');
      cardStage.classList.add('visible');
      cardStage.setAttribute('aria-hidden', 'false');
      window.scrollTo(0, 0);
      requestAnimationFrame(() => {
        cardStage.classList.add('entered');
        playGreeting();
      });
    }, reducedMotion.matches ? 0 : 120);
  }

  function resetChaseStage() {
    state.chaseHits = 0;
    state.chaseLocked = false;
    state.consecutiveMisses = 0;
    chasePuppyBtn.classList.remove('mercy-mode');
    chaseArena.classList.remove('mercy-active');
    merryBanner.stop();
    pixelBannerCard.classList.remove('joined');
    cardRevealBody.hidden = true;
    cardRevealBody.classList.remove('revealed');
    chasePuppyBtn.classList.remove('hopping');
    arenaFxLayer.replaceChildren();
    cardStage.classList.remove('entered', 'visible');
    cardStage.setAttribute('aria-hidden', 'true');
    chaseStage.hidden = false;
    chaseStage.classList.remove('leaving');
    renderChaseStep(0, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  chasePuppyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (state.chaseLocked) return;

    state.consecutiveMisses = 0;
    chasePuppyBtn.classList.remove('mercy-mode');
    chaseArena.classList.remove('mercy-active');

    const rect = chasePuppyBtn.getBoundingClientRect();
    const field = chaseArena.getBoundingClientRect();
    const prevLeft = 100 * (rect.left + rect.width / 2 - field.left) / field.width;
    const prevTop = 100 * (rect.top + rect.height / 2 - field.top) / field.height;
    state.chaseHits += 1;
    const stepInfo = CHASE_STEPS[state.chaseHits];

    const cx = e.clientX || rect.left + rect.width / 2;
    const cy = e.clientY || rect.top + rect.height / 2;

    spawnArenaPoof(prevLeft, prevTop, stepInfo.poof);
    spawnPixelBurst(cx, cy, state.chaseHits === 5 ? 28 : 12);

    renderChaseStep(state.chaseHits, true);

    if (state.chaseHits < 5) {
      synth.playDodge(state.chaseHits);
    } else {
      state.chaseLocked = true;
      synth.playVictory();
      setTimeout(enterCardStage, reducedMotion.matches ? 0 : 480);
    }
  });

  // Mischievous quip if user taps empty space inside the arena (+ 5-miss giant boss mercy Easter egg)
  chaseArena.addEventListener('click', (e) => {
    if (state.chaseLocked || e.target.closest('#chase-puppy-btn')) return;
    state.consecutiveMisses += 1;

    if (state.consecutiveMisses === 5) {
      chasePuppyBtn.style.left = '50%';
      chasePuppyBtn.style.top = '52%';
      chasePuppyBtn.classList.remove('mercy-mode');
      chaseArena.classList.remove('mercy-active');
      void chaseArena.offsetWidth;
      chasePuppyBtn.classList.add('mercy-mode');
      chaseArena.classList.add('mercy-active');
      puppySpeechTag.textContent = '这么大总点得中了吧！！';
      bumpNarrator('已为你自动开启「超级巨无霸防手残保护模式」…');
      const arenaRect = chaseArena.getBoundingClientRect();
      spawnPixelBurst(arenaRect.left + arenaRect.width / 2, arenaRect.top + arenaRect.height / 2, 36);
      synth.playMercy();
      showEggToast('mercy', '巨无霸防手残模式');
      return;
    }

    synth.playMiss();
    bumpNarrator(MISS_QUIPS[state.missIndex % MISS_QUIPS.length]);
    state.missIndex += 1;
  });

  /* ========================================================================
     5. ACT 2: Pixel Tree, Companion Puppy, Gift Box & Customizer
     ======================================================================== */
  const sceneStage = document.getElementById('scene-stage');
  const wishBanner = document.getElementById('wish-banner');
  const treeStar = document.getElementById('tree-star');
  const ornaments = Array.from(document.querySelectorAll('.ornament'));
  const pixelBulbs = Array.from(document.querySelectorAll('.p-bulb'));
  const treeStatus = document.getElementById('tree-status');
  const lightAllBtn = document.getElementById('light-all-btn');
  const petPuppyBtn = document.getElementById('pet-puppy-btn');
  const petLabel = document.getElementById('pet-label');

  function setWishBanner(text, highlight = true) {
    wishBanner.textContent = `✦ ${text}`;
    wishBanner.classList.toggle('flash', highlight);
  }

  function updateTreeProgress() {
    const litCount = state.litOrnaments.size;
    const total = ornaments.length;
    const allLit = litCount === total;
    const bulbsOn = allLit
      ? pixelBulbs.length
      : Math.ceil((litCount / total) * pixelBulbs.length);

    pixelBulbs.forEach((b, idx) => b.classList.toggle('on', idx < bulbsOn));

    if (allLit) {
      state.starLit = true;
      sceneStage.classList.add('lit-full');
      treeStar.classList.add('lit');
      treeStatus.textContent = '6/6 · 树顶星已亮 ★';
      lightAllBtn.textContent = '戳星星看彩蛋 ★';
      lightAllBtn.classList.add('done');
    } else {
      const remaining = total - litCount;
      treeStatus.textContent = `愿望进度 ${litCount}/${total}`;
      lightAllBtn.textContent = `还差 ${remaining} 颗亮星星 ★`;
      lightAllBtn.classList.remove('done');
    }
  }

  function activateOrnament(orn, event) {
    const id = orn.dataset.id;
    const wish = orn.dataset.wish;
    const note = parseFloat(orn.dataset.note || '523.25');
    const wasAll = state.litOrnaments.size === ornaments.length;

    state.litOrnaments.add(id);
    orn.classList.add('lit');
    synth.playTone(note, 'triangle', 0.08, 0.35);
    setWishBanner(wish, true);
    updateTreeProgress();

    const rect = orn.getBoundingClientRect();
    spawnPixelBurst(
      event && event.clientX ? event.clientX : rect.left + rect.width / 2,
      event && event.clientY ? event.clientY : rect.top + rect.height / 2,
      12
    );

    if (!wasAll && state.litOrnaments.size === ornaments.length) {
      const starRect = treeStar.getBoundingClientRect();
      setTimeout(() => {
        synth.playVictory();
        spawnPixelBurst(starRect.left + starRect.width / 2, starRect.top + starRect.height / 2, 22);
        setWishBanner('6 颗彩球全亮啦！树顶星星亮起来了，快戳一下星星看彩蛋！', true);
      }, 240);
    }
  }

  ornaments.forEach((orn) => {
    orn.addEventListener('click', (e) => {
      e.stopPropagation();
      activateOrnament(orn, e);
    });
    orn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activateOrnament(orn);
      }
    });
  });

  function triggerStarFireworks() {
    treeStar.classList.remove('overheated');
    void treeStar.offsetWidth;
    treeStar.classList.add('overheated');

    const rect = treeStar.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    spawnPixelBurst(cx, cy, 20);
    setTimeout(() => spawnPixelBurst(cx - 46, cy + 16, 16), 150);
    setTimeout(() => spawnPixelBurst(cx + 46, cy + 16, 16), 300);

    synth.playEasterEgg();
    const quip = STAR_EGG_QUIPS[state.starEggIndex % STAR_EGG_QUIPS.length];
    state.starEggIndex += 1;
    setWishBanner(quip, true);
    showEggToast('star', '树顶像素烟花');
  }

  function handleStarTap(fromStar = true) {
    const remaining = ornaments.length - state.litOrnaments.size;
    if (remaining > 0) {
      synth.playMiss();
      treeStar.classList.remove('overheated');
      void treeStar.offsetWidth;
      treeStar.classList.add('overheated');
      setWishBanner(
        fromStar
          ? `想偷懒直接点星星？先把下面 ${remaining} 颗彩球一颗颗点完再说！`
          : `不能偷懒哦！还差 ${remaining} 颗彩球没点亮呢`,
        true
      );
      return;
    }
    triggerStarFireworks();
  }

  treeStar.addEventListener('click', (e) => { e.stopPropagation(); handleStarTap(true); });
  treeStar.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleStarTap(true);
    }
  });
  lightAllBtn.addEventListener('click', (e) => { e.stopPropagation(); handleStarTap(false); });

  // Pet the companion white big-eared puppy (+ 5-pet cool sunglasses Easter egg)
  petPuppyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    state.petCount += 1;

    petPuppyBtn.classList.remove('loved');
    void petPuppyBtn.offsetWidth;
    petPuppyBtn.classList.add('loved');

    const rect = petPuppyBtn.getBoundingClientRect();

    if (state.petCount === 5) {
      petPuppyBtn.classList.add('cool');
      petLabel.textContent = '大佬小狗';
      setWishBanner('够了！再摸按秒收费，微信转账 50 块谢谢', true);
      spawnPixelBurst(rect.left + rect.width / 2, rect.top + 18, 24);
      synth.playEasterEgg();
      showEggToast('shades', '大佬小狗墨镜');
      return;
    }

    if (state.petCount > 5) {
      const coolQuip = COOL_PET_QUIPS[(state.petCount - 6) % COOL_PET_QUIPS.length];
      setWishBanner(coolQuip, true);
      spawnPixelBurst(rect.left + rect.width / 2, rect.top + 20, 12);
      synth.playTone(587.33, 'square', 0.03, 0.09);
      setTimeout(() => synth.playTone(783.99, 'square', 0.03, 0.14), 75);
      return;
    }

    const quip = PET_QUIPS[state.petIndex % PET_QUIPS.length];
    state.petIndex += 1;
    setWishBanner(quip, true);

    synth.playTone(659.25, 'square', 0.03, 0.09);
    setTimeout(() => synth.playTone(880, 'square', 0.03, 0.14), 75);
    spawnPixelBurst(rect.left + rect.width / 2, rect.top + 20, 10);
  });

  // Pixel Mystery Gift Box (one-time draw per card + weighted milk tea + busted Easter egg)
  const giftBoxStage = document.getElementById('gift-box-stage');
  const giftBoxBtn = document.getElementById('gift-box-btn');
  const giftResult = document.getElementById('gift-result');
  const giftTag = document.getElementById('gift-tag');
  const giftTitle = document.getElementById('gift-title');
  const giftDesc = document.getElementById('gift-desc');
  const giftOnceNote = document.getElementById('gift-once-note');

  const initialNote = giftOnceNote.textContent;
  function getGiftStorageKey() {
    // Old links have no card ID. Distinguish them by all three fields.
    const id = state.cardId || JSON.stringify([state.to, state.from, state.msg]);
    return 'christmas_gem_gift_v3:' + id;
  }

  function resetGift() {
    state.giftDrawn = false;
    state.giftCheatTaps = 0;
    state.lastGiftIndex = -1;
    giftBoxBtn.disabled = false;
    giftBoxStage.hidden = false;
    sceneStage.classList.remove('unwrapped');
    giftResult.hidden = true;
    giftTag.textContent = giftTitle.textContent = giftDesc.textContent = '';
    giftOnceNote.textContent = initialNote;
    giftOnceNote.classList.remove('busted');
  }

  function renderGiftTicket(idx) {
    const gift = GIFTS[idx];
    if (!gift) return;
    state.giftDrawn = true;
    state.lastGiftIndex = idx;
    giftTag.textContent = gift.tag;
    giftTitle.textContent = gift.title;
    giftDesc.textContent = gift.desc;
    giftBoxBtn.disabled = true;
    giftBoxStage.hidden = true;
    sceneStage.classList.add('unwrapped');
    setWishBanner('礼盒已拆开，点点彩球或摸摸小狗吧', false);
    giftResult.hidden = false;
  }

  function restoreSavedGift() {
    try {
      const saved = window.localStorage.getItem(getGiftStorageKey());
      if (saved === null) return;
      const idx = Number.parseInt(saved, 10);
      if (Number.isInteger(idx) && idx >= 0 && idx < GIFTS.length) {
        renderGiftTicket(idx);
      }
    } catch {}
  }

  function pickGiftIndex() {
    // 28% chance for milk tea voucher, 72% evenly spread across the remaining tickets
    if (Math.random() < 0.28) return 0;
    return 1 + Math.floor(Math.random() * (GIFTS.length - 1));
  }

  function drawGift(event) {
    if (state.giftDrawn) return;
    restoreSavedGift();
    if (state.giftDrawn) return;
    const idx = pickGiftIndex();
    renderGiftTicket(idx);

    try {
      window.localStorage.setItem(getGiftStorageKey(), String(idx));
    } catch {}

    giftResult.focus({ preventScroll: true });
    giftResult.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    const rect = giftResult.getBoundingClientRect();
    spawnPixelBurst(
      event && event.clientX ? event.clientX : rect.left + rect.width / 2,
      event && event.clientY ? event.clientY : rect.top + 30,
      20
    );
    synth.playVictory();
  }

  giftBoxBtn.addEventListener('click', drawGift);

  // Easter egg: tapping "限抽一次" 5 times busts the user trying to re-roll
  giftOnceNote.addEventListener('click', (e) => {
    e.stopPropagation();
    state.giftCheatTaps += 1;
    const rect = giftOnceNote.getBoundingClientRect();
    if (state.giftCheatTaps === 5) {
      giftOnceNote.classList.add('busted');
      giftOnceNote.textContent = '哟，想卡 Bug 重抽呢？被小狗抓包了吧！惩罚：祝你圣诞快乐 × 100';
      spawnPixelBurst(rect.left + rect.width / 2, rect.top + 8, 24);
      synth.playEasterEgg();
      showEggToast('busted', '卡 Bug 重抽抓包');
    } else if (state.giftCheatTaps > 5) {
      giftOnceNote.textContent = '还点呢？真没第二次机会了略略略，圣诞快乐';
      spawnPixelBurst(rect.left + rect.width / 2, rect.top + 8, 10);
      synth.playDodge(2);
    } else {
      synth.playTone(300 + state.giftCheatTaps * 45, 'triangle', 0.025, 0.06);
    }
  });

  // Replay puppy chase button
  document.getElementById('replay-chase-btn').addEventListener('click', resetChaseStage);

  // Customizer Bottom Sheet
  const openCustomizerBtn = document.getElementById('open-customizer-btn');
  const customizerBackdrop = document.getElementById('customizer-backdrop');
  const closeCustomizerBtn = document.getElementById('close-customizer-btn');
  const customizerForm = document.getElementById('customizer-form');
  const inputTo = document.getElementById('input-to');
  const inputMsg = document.getElementById('input-msg');
  const inputFrom = document.getElementById('input-from');
  const shareFeedback = document.getElementById('share-feedback');

  const manualUrl = document.getElementById('manual-url');
  const submitBtn = customizerForm.querySelector('button[type="submit"]');
  const isFileProtocol = !/^https?:$/.test(location.protocol);
  if (isFileProtocol) submitBtn.textContent = '保存并预览贺卡';
  let closeTimer;
  function openCustomizer() {
    clearTimeout(closeTimer);
    manualUrl.hidden = true;
    inputTo.value = state.to;
    inputMsg.value = state.msg;
    inputFrom.value = state.from;
    shareFeedback.textContent = '';
    customizerBackdrop.hidden = false;
    cardStage.inert = true;
    document.querySelector('.top-bar').inert = true;
    closeCustomizerBtn.focus();
  }

  function closeCustomizer() {
    clearTimeout(closeTimer);
    customizerBackdrop.hidden = true;
    cardStage.inert = false;
    document.querySelector('.top-bar').inert = false;
    openCustomizerBtn.focus({ preventScroll: true });
  }

  openCustomizerBtn.addEventListener('click', openCustomizer);
  closeCustomizerBtn.addEventListener('click', closeCustomizer);
  customizerBackdrop.addEventListener('click', (e) => {
    if (e.target === customizerBackdrop) closeCustomizer();
  });

  async function createShortCard(payload) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch('/api/cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && typeof data.id === 'string' && /^[a-z0-9]{6,12}$/.test(data.id)) {
        return data.id;
      }
      return null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  customizerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitBtn.disabled) return;

    const to = inputTo.value.trim() || DEFAULTS.to;
    const msg = inputMsg.value.trim() || DEFAULTS.msg;
    const from = inputFrom.value.trim() || DEFAULTS.from;

    manualUrl.hidden = true;
    clearTimeout(closeTimer);

    const prevBtnText = submitBtn.textContent;
    let shortId = null;
    if (!isFileProtocol) {
      submitBtn.disabled = true;
      submitBtn.textContent = '生成专属短链中…';
      shareFeedback.textContent = '';
      shortId = await createShortCard({ to, from, msg });
      submitBtn.disabled = false;
      submitBtn.textContent = prevBtnText;
    }

    const fallbackId = Array.from(crypto.getRandomValues(new Uint8Array(12)),
      n => n.toString(16).padStart(2, '0')).join('');
    const cardId = shortId || fallbackId;

    Object.assign(state, { to, from, msg, cardId });
    applyPersonalization();
    resetGift();

    let shareHref = '';
    if (!isFileProtocol) {
      if (shortId) {
        shareHref = new URL(`/c/${shortId}`, location.origin).href;
      } else {
        const fallbackUrl = new URL('/', location.origin);
        fallbackUrl.search = new URLSearchParams({ to, from, msg, card: fallbackId }).toString();
        shareHref = fallbackUrl.href;
      }
      try { history.replaceState(null, '', shareHref); } catch {}
      try {
        await navigator.clipboard.writeText(shareHref);
        shareFeedback.textContent = shortId ? '已生成并复制专属短链' : '已复制专属链接';
      } catch {
        manualUrl.value = shareHref;
        manualUrl.hidden = false;
        manualUrl.select();
        shareFeedback.textContent = '请长按上方链接，手动复制。';
        return;
      }
    }
    closeTimer = setTimeout(() => {
      closeCustomizer();
      setWishBanner(`已更新给「${state.to}」的圣诞贺卡`, true);
      window.scrollTo(0, 0);
    }, isFileProtocol ? 0 : 850);
  });
  customizerForm.addEventListener('input', () => {
    clearTimeout(closeTimer);
    manualUrl.hidden = true;
    shareFeedback.textContent = '';
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !customizerBackdrop.hidden) closeCustomizer();
  });

  /* ========================================================================
     6. Bootstrap
     ======================================================================== */
  readQueryParams();
  applyPersonalization();
  restoreSavedGift();
  renderChaseStep(0, false);
  updateMusicBtn(synth.enabled);
  if (tryAutoStartAudio()) removeAudioUnlockListeners();
  resizeCanvas();
  initSnow();
  window.addEventListener('resize', resizeCanvas);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (synth.isPlaying) synth.stopBgm();
    } else if (synth.enabled && !synth.userMuted && !synth.isPlaying) {
      tryAutoStartAudio();
    }
  });
  if (!reducedMotion.matches) animateCanvas();
})();
