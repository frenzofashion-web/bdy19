const SECRET_CODE = "RIVA19";
const WHATSAPP_NUMBER = "917483127027";

const LYRICS = [
  { time: 0, text: "Hey Riva! Something special for you! / Yeah! Are you ready? Let's go!" },
  { time: 5, text: "Nineteen aaytu, drama queen-u neenu! / Nagu naguta iru Riva, nodu nanna chhaahike!" },
  { time: 9, text: "Yes or no andu keluvaga, cutie nee! / Ninna jote jagala aade nanna life-u!" },
  { time: 14, text: "Naguta naguta balu ninu nooru varusha! / Aadi naguta, marry-ye maadbeku nine!" },
  { time: 18, text: "Nooru varusha kooda ninnanne naanu saaku! / Janma janmaku nannane hudugi nine!" },
  { time: 23, text: "No dark room, bidi full-u bright-u! / Cake slice thinnu, treat kodo birthday!" },
  { time: 28, text: "Cute bears excitement-u nodi neenu! / I love you andu nanna mana helo!" },
  { time: 41, text: "Naguta naguta balu ninu nooru varusha! / Aadi naguta, marry-ye maadbeku nine!" },
  { time: 46, text: "Nooru varusha kooda ninnanne naanu saaku! / Janma janmaku nannane hudugi nine!" },
  { time: 50, text: "Wish processing... Make a wish now! / Candle blow! Three, two, one, go!" },
  { time: 55, text: "Happy Birthday, Riva! Cake cutting time! / Stay happy always, Riva!" }
];

const NO_LABELS = ["Are you sure?", "Really?!", "Think again!", "Last chance!"];
const YES_SCALES = [1.35, 1.8, 2.4, 3.2];
const NO_SHIFTS = [24, 48, 75, 105];
const CHOICE_GAPS = [22, 34, 48, 64];

const WISH_STAGES = [
  "Connecting to birthday wish servers...",
  "Checking 19-year-old drama queen quota...",
  "Wish locked in & approved! ✅"
];

document.addEventListener("DOMContentLoaded", () => {
  const screens = Array.from(document.querySelectorAll(".screen"));
  const audio = document.getElementById("bg-audio");
  const musicToggle = document.getElementById("music-toggle");
  const musicIcon = document.getElementById("music-icon");
  const musicLabel = document.getElementById("music-label");

  let isMuted = false;
  let isUnlocked = false;
  let currentScreen = 0;
  let slideTimer = null;
  let currentSlide = 0;

  /* ---- Web Audio API Music Box ("Happy Birthday" for Screens 1-4 & 6) ---- */
  // Notes in Hz (C5 major / F5 pastel music-box register)
  const BIRTHDAY_MELODY = [
    [523.25, 0.36], [523.25, 0.24], [587.33, 0.58], [523.25, 0.58], [698.46, 0.58], [659.25, 1.05],
    [523.25, 0.36], [523.25, 0.24], [587.33, 0.58], [523.25, 0.58], [783.99, 0.58], [698.46, 1.05],
    [523.25, 0.36], [523.25, 0.24], [1046.5, 0.58], [880.0, 0.58], [698.46, 0.58], [659.25, 0.58], [587.33, 0.95],
    [932.33, 0.36], [932.33, 0.24], [880.0, 0.58], [698.46, 0.58], [783.99, 0.58], [698.46, 1.25]
  ];

  let audioCtx = null;
  let musicBoxMaster = null;
  let musicBoxTimer = null;
  let melodyIdx = 0;

  function ensureMusicBoxCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
      musicBoxMaster = audioCtx.createGain();
      musicBoxMaster.gain.value = isMuted ? 0 : 0.14;
      musicBoxMaster.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => { });
    }
    return audioCtx;
  }

  function playMusicBoxNote(freq, durationSec) {
    if (!audioCtx || !musicBoxMaster || isMuted) return;
    const now = audioCtx.currentTime;

    // Gentle sine bell + soft triangle overtone for kawaii music-box warmth
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const noteGain = audioCtx.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = audioCtx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, now);

    noteGain.gain.setValueAtTime(0.001, now);
    noteGain.gain.linearRampToValueAtTime(0.55, now + 0.018);
    noteGain.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.35, durationSec * 1.15));

    osc1.connect(noteGain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(noteGain);
    noteGain.connect(musicBoxMaster);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.2);
    osc2.stop(now + durationSec + 0.2);
  }

  function scheduleNextNote() {
    if (!isUnlocked || isMuted || currentScreen === 5 || currentScreen === 0) return;
    const [freq, dur] = BIRTHDAY_MELODY[melodyIdx];
    playMusicBoxNote(freq, dur);
    melodyIdx = (melodyIdx + 1) % BIRTHDAY_MELODY.length;
    musicBoxTimer = setTimeout(scheduleNextNote, dur * 1000);
  }

  function startMusicBox() {
    if (!isUnlocked || isMuted || currentScreen === 5 || currentScreen === 0) return;
    const ctx = ensureMusicBoxCtx();
    if (!ctx) return;
    if (musicBoxMaster) {
      musicBoxMaster.gain.setTargetAtTime(0.14, ctx.currentTime, 0.05);
    }
    if (!musicBoxTimer) {
      scheduleNextNote();
    }
  }

  function pauseMusicBox() {
    if (musicBoxTimer) {
      clearTimeout(musicBoxTimer);
      musicBoxTimer = null;
    }
    if (musicBoxMaster && audioCtx) {
      musicBoxMaster.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04);
    }
  }

  function fireConfetti(options = {}) {
    if (typeof confetti !== "function") return;
    confetti({
      particleCount: 85,
      spread: 75,
      origin: { y: 0.62 },
      colors: ["#ff5c93", "#ff9ec2", "#ffe066", "#ffffff", "#ffb3c6"],
      ...options
    });
  }

  function updateMusicPill() {
    musicIcon.textContent = isMuted ? "🔇" : "🔊";
    musicLabel.textContent = isMuted ? "Muted" : "Music On";
    musicToggle.classList.toggle("muted", isMuted);
    musicToggle.setAttribute("aria-pressed", String(isMuted));
    audio.muted = isMuted;
    if (musicBoxMaster && audioCtx) {
      musicBoxMaster.gain.setTargetAtTime(isMuted ? 0 : 0.14, audioCtx.currentTime, 0.04);
    }
  }

  function safePlayAudio() {
    if (!audio) return;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Ignore autoplay or missing-file rejections gracefully
      });
    }
  }

  musicToggle.addEventListener("click", () => {
    isMuted = !isMuted;
    updateMusicPill();

    if (currentScreen === 5) {
      if (!isMuted && audio.paused) {
        safePlayAudio();
      }
    } else if (isUnlocked) {
      if (isMuted) {
        pauseMusicBox();
      } else {
        startMusicBox();
      }
    }
  });

  function goToScreen(index) {
    currentScreen = index;
    screens.forEach((sc, i) => {
      sc.classList.toggle("active", i === index);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (index === 5) {
      // Pause gentle music box and play exclusive Screen 5 song
      pauseMusicBox();
      startLyricVideoMode();
    } else {
      // Stop & reset Screen 5 song whenever leaving Screen 5
      stopSlideRotation();
      if (!audio.paused) {
        audio.pause();
      }
      audio.currentTime = 0;
      if (isUnlocked && index !== 0 && !isMuted) {
        startMusicBox();
      }
    }
  }

  /* ---------------- SCREEN 0: Password Gate ---------------- */
  const gateForm = document.getElementById("gate-form");
  const secretInput = document.getElementById("secret-input");
  const gateError = document.getElementById("gate-error");
  const gateCard = document.querySelector(".gate-card");

  gateForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const entered = secretInput.value.trim().toUpperCase();
    if (entered === SECRET_CODE.toUpperCase()) {
      gateError.classList.add("hidden");
      isUnlocked = true;
      musicToggle.classList.remove("hidden");
      updateMusicPill();
      fireConfetti({ particleCount: 55, spread: 60 });
      goToScreen(1);
      startMusicBox();
    } else {
      gateError.classList.remove("hidden");
      gateCard.classList.remove("shake");
      void gateCard.offsetWidth;
      gateCard.classList.add("shake");
      secretInput.select();
    }
  });

  /* ---------------- SCREEN 1: 5-Click Escalation ---------------- */
  const s1MainView = document.getElementById("s1-main-view");
  const s1TrapView = document.getElementById("s1-trap-view");
  const choiceArena = document.querySelector(".choice-arena");
  const yesBtn = document.getElementById("yes-btn");
  const noBtn = document.getElementById("no-btn");
  const trapContinueBtn = document.getElementById("trap-continue-btn");

  let noClicks = 0;

  yesBtn.addEventListener("click", () => {
    fireConfetti({ particleCount: 65 });
    goToScreen(2);
  });

  noBtn.addEventListener("click", () => {
    noClicks += 1;
    if (noClicks <= 4) {
      const idx = noClicks - 1;
      const yesScale = YES_SCALES[idx];
      const noScale = Math.max(0.58, 1 - noClicks * 0.1);
      const arenaWidth = choiceArena.clientWidth || 320;
      const maxShift = Math.max(20, arenaWidth * 0.28);
      const shiftX = Math.min(NO_SHIFTS[idx], maxShift);

      choiceArena.style.gap = `${CHOICE_GAPS[idx]}px`;
      yesBtn.style.transform = `scale(${yesScale})`;
      noBtn.style.transform = `translateX(${shiftX}px) scale(${noScale})`;
      noBtn.textContent = NO_LABELS[idx];
    } else {
      s1MainView.classList.add("hidden");
      s1TrapView.classList.remove("hidden");
    }
  });

  trapContinueBtn.addEventListener("click", () => {
    fireConfetti({ particleCount: 65 });
    goToScreen(2);
  });

  /* ---------------- SCREEN 2: Blow the Candle ---------------- */
  const blowStage = document.getElementById("blow-stage");
  const candlesRow = document.getElementById("candles-row");
  const blowCakeBtn = document.getElementById("blow-cake-btn");
  const blowActionBtn = document.getElementById("blow-action-btn");
  const blowStatus = document.getElementById("blow-status");
  const toScreen3Btn = document.getElementById("to-screen-3-btn");

  let candlesBlown = false;

  function blowCandles() {
    if (candlesBlown) return;
    candlesBlown = true;
    candlesRow.classList.add("blown");
    blowStage.classList.add("celebrating");
    blowStatus.classList.remove("hidden");
    blowActionBtn.classList.add("hidden");
    toScreen3Btn.classList.remove("hidden");
    fireConfetti({ particleCount: 95, spread: 85 });
  }

  blowCakeBtn.addEventListener("click", blowCandles);
  blowActionBtn.addEventListener("click", blowCandles);
  toScreen3Btn.addEventListener("click", () => goToScreen(3));

  /* ---------------- SCREEN 3: Interactive Cake Cutting ---------------- */
  const sliceZone = document.getElementById("slice-zone");
  const sliceCake = document.getElementById("slice-cake");
  const sliceLine = document.getElementById("slice-line");
  const sliceKnife = document.getElementById("slice-knife");
  const sliceFunnyMsg = document.getElementById("slice-funny-msg");
  const toScreen4Btn = document.getElementById("to-screen-4-btn");

  let isDragging = false;
  let dragStartY = 0;
  let cakeSliced = false;

  function getClientY(e) {
    if (e.touches && e.touches.length > 0) {
      return e.touches[0].clientY;
    }
    return e.clientY;
  }

  function startSlice(e) {
    if (cakeSliced) return;
    isDragging = true;
    const rect = sliceZone.getBoundingClientRect();
    dragStartY = Math.max(0, getClientY(e) - rect.top);
    sliceKnife.style.opacity = "1";
    updateSliceProgress(e);
  }

  function updateSliceProgress(e) {
    if (!isDragging || cakeSliced) return;
    const rect = sliceZone.getBoundingClientRect();
    const cakeRect = sliceCake.getBoundingClientRect();
    const cakeTopY = cakeRect.top - rect.top;
    const cakeBottomY = cakeTopY + cakeRect.height * 0.88;

    const currentY = Math.min(rect.height, Math.max(0, getClientY(e) - rect.top));
    const clampedStart = Math.max(cakeTopY, Math.min(dragStartY, cakeBottomY));
    const clampedEnd = Math.min(cakeBottomY, Math.max(clampedStart, currentY));
    const lineHeight = Math.max(0, clampedEnd - clampedStart);

    sliceLine.style.top = `${clampedStart}px`;
    sliceLine.style.height = `${lineHeight}px`;
    sliceKnife.style.top = `${Math.max(4, Math.min(currentY, cakeBottomY) - 16)}px`;

    // Complete when swiped downward past 80% of the cake height (above the plate)
    const triggerY = cakeTopY + cakeRect.height * 0.8;
    if (currentY >= triggerY && currentY - dragStartY >= cakeRect.height * 0.35) {
      completeSlice();
    }
  }

  function endSlice() {
    if (!isDragging || cakeSliced) return;
    isDragging = false;
    sliceLine.style.height = "0px";
    sliceKnife.style.opacity = "0";
  }

  function completeSlice() {
    cakeSliced = true;
    isDragging = false;
    sliceLine.style.height = "0px";
    sliceCake.classList.add("sliced");
    sliceKnife.style.opacity = "0";
    sliceFunnyMsg.classList.remove("hidden");
    toScreen4Btn.classList.remove("hidden");
    fireConfetti({ particleCount: 100, spread: 80 });
  }

  sliceZone.addEventListener("mousedown", startSlice);
  window.addEventListener("mousemove", updateSliceProgress);
  window.addEventListener("mouseup", endSlice);

  sliceZone.addEventListener("touchstart", startSlice, { passive: true });
  window.addEventListener("touchmove", updateSliceProgress, { passive: true });
  window.addEventListener("touchend", endSlice);

  toScreen4Btn.addEventListener("click", () => goToScreen(4));

  /* ---------------- SCREEN 4: Type & Make a Wish ---------------- */
  const wishForm = document.getElementById("wish-form");
  const wishInput = document.getElementById("wish-input");
  const wishProcessing = document.getElementById("wish-processing");
  const wishStageText = document.getElementById("wish-stage-text");
  const toScreen5Btn = document.getElementById("to-screen-5-btn");

  let wishTimers = [];

  wishForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const wishText = wishInput.value.trim();
    if (!wishText) {
      wishInput.focus();
      return;
    }

    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(wishText)}`;
    window.open(whatsappUrl, "_blank", "noopener");

    wishForm.classList.add("hidden");
    wishProcessing.classList.remove("hidden");
    wishStageText.textContent = WISH_STAGES[0];

    wishTimers.forEach((t) => clearTimeout(t));
    wishTimers = [
      setTimeout(() => {
        wishStageText.textContent = WISH_STAGES[1];
      }, 1050),
      setTimeout(() => {
        wishStageText.textContent = WISH_STAGES[2];
        toScreen5Btn.classList.remove("hidden");
        fireConfetti({ particleCount: 70 });
      }, 2200)
    ];
  });

  toScreen5Btn.addEventListener("click", () => goToScreen(5));

  /* ---------------- SCREEN 5: Animated Lyric Video Player ---------------- */
  const videoFrame = document.getElementById("video-frame");
  const slides = Array.from(document.querySelectorAll(".video-bg-slide"));
  const lyricPrev = document.getElementById("lyric-prev");
  const lyricActive = document.getElementById("lyric-active");
  const lyricNext = document.getElementById("lyric-next");
  const playPauseBtn = document.getElementById("play-pause-btn");
  const scrubber = document.getElementById("audio-scrubber");
  const timeDisplay = document.getElementById("time-display");
  const toScreen6Btn = document.getElementById("to-screen-6-btn");

  let lastLyricIdx = -1;

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function startSlideRotation() {
    stopSlideRotation();
    slideTimer = setInterval(() => {
      slides[currentSlide].classList.remove("active");
      currentSlide = (currentSlide + 1) % slides.length;
      slides[currentSlide].classList.add("active");
    }, 4500);
  }

  function stopSlideRotation() {
    if (slideTimer) {
      clearInterval(slideTimer);
      slideTimer = null;
    }
  }

  function syncLyrics(currentTime) {
    let activeIdx = 0;
    for (let i = 0; i < LYRICS.length; i++) {
      if (currentTime >= LYRICS[i].time) {
        activeIdx = i;
      } else {
        break;
      }
    }

    if (activeIdx !== lastLyricIdx) {
      lastLyricIdx = activeIdx;
      lyricPrev.textContent = activeIdx > 0 ? LYRICS[activeIdx - 1].text : "";
      lyricActive.textContent = LYRICS[activeIdx].text;
      lyricNext.textContent =
        activeIdx < LYRICS.length - 1 ? LYRICS[activeIdx + 1].text : "";

      lyricActive.classList.remove("pop");
      void lyricActive.offsetWidth;
      lyricActive.classList.add("pop");
    }
  }

  function updatePlayStateUI() {
    const playing = !audio.paused;
    playPauseBtn.textContent = playing ? "⏸ Pause" : "▶ Play";
    videoFrame.classList.toggle("playing", playing);
  }

  function startLyricVideoMode() {
    lastLyricIdx = -1;
    audio.currentTime = 0;
    syncLyrics(0);
    startSlideRotation();
    safePlayAudio();
    updatePlayStateUI();
  }

  playPauseBtn.addEventListener("click", () => {
    if (audio.paused) {
      safePlayAudio();
    } else {
      audio.pause();
    }
    updatePlayStateUI();
  });

  audio.addEventListener("play", updatePlayStateUI);
  audio.addEventListener("pause", updatePlayStateUI);
  audio.addEventListener("ended", updatePlayStateUI);

  audio.addEventListener("timeupdate", () => {
    const duration = audio.duration || 65;
    scrubber.value = String((audio.currentTime / duration) * 100);
    timeDisplay.textContent = formatTime(audio.currentTime);
    syncLyrics(audio.currentTime);
  });

  scrubber.addEventListener("input", () => {
    const duration = audio.duration || 65;
    audio.currentTime = (Number(scrubber.value) / 100) * duration;
    syncLyrics(audio.currentTime);
  });

  toScreen6Btn.addEventListener("click", () => {
    fireConfetti({ particleCount: 90, spread: 85 });
    goToScreen(6);
  });

  /* ---------------- SCREEN 6: Finale & Replay ---------------- */
  const blastConfettiBtn = document.getElementById("blast-confetti-btn");
  const replayBtn = document.getElementById("replay-btn");

  blastConfettiBtn.addEventListener("click", () => {
    fireConfetti({ particleCount: 120, spread: 100 });
  });

  function resetExperience() {
    // Reset Screen 1
    noClicks = 0;
    choiceArena.style.gap = "14px";
    yesBtn.style.transform = "scale(1)";
    noBtn.style.transform = "translateX(0) scale(1)";
    noBtn.textContent = "No";
    s1MainView.classList.remove("hidden");
    s1TrapView.classList.add("hidden");

    // Reset Screen 2
    candlesBlown = false;
    candlesRow.classList.remove("blown");
    blowStage.classList.remove("celebrating");
    blowStatus.classList.add("hidden");
    blowActionBtn.classList.remove("hidden");
    toScreen3Btn.classList.add("hidden");

    // Reset Screen 3
    cakeSliced = false;
    isDragging = false;
    sliceCake.classList.remove("sliced");
    sliceLine.style.height = "0px";
    sliceKnife.style.opacity = "0";
    sliceFunnyMsg.classList.add("hidden");
    toScreen4Btn.classList.add("hidden");

    // Reset Screen 4
    wishTimers.forEach((t) => clearTimeout(t));
    wishTimers = [];
    wishInput.value = "";
    wishForm.classList.remove("hidden");
    wishProcessing.classList.add("hidden");
    toScreen5Btn.classList.add("hidden");

    // Reset Screen 5
    audio.pause();
    audio.currentTime = 0;
    scrubber.value = "0";
    timeDisplay.textContent = "0:00";
    lastLyricIdx = -1;
    updatePlayStateUI();

    goToScreen(1);
  }

  replayBtn.addEventListener("click", resetExperience);
});
