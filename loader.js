(() => {
  // =========================
  // STATE
  // =========================
  let typingDone = false;
  let pageLoaded = false;

  let audioCtx = null;
  let loopTimer = null;

  let isMuted = localStorage.getItem("musicMuted") === "true";
  let isPlaying = false;
  let shouldResumeMusic = false;

  // =========================
  // AUDIO ENGINE
  // =========================
  function playNote(ctx, freq) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.value = 0.08;

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  }

  function startMusic() {
    if (isMuted || isPlaying) return;

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();

    // browsers keep audio suspended until the first click/key press
    if (audioCtx.state === "suspended") {
      const wake = () => { if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {}); };
      document.addEventListener("pointerdown", wake, { once: true });
      document.addEventListener("keydown", wake, { once: true });
    }

    const melody = [
      392, 440, 523, 440,
      392, 330, 349, 392,
      440, 523, 659, 523,
      440, 392, 330, 392
    ];

    let i = 0;
    isPlaying = true;

    function loop() {
      if (isMuted || !isPlaying) return;

      playNote(audioCtx, melody[i]);
      i = (i + 1) % melody.length;

      loopTimer = setTimeout(loop, 300);
    }

    loop();
  }

  function stopMusic() {
    shouldResumeMusic = true;
    isPlaying = false;

    if (loopTimer) {
      clearTimeout(loopTimer);
      loopTimer = null;
    }

    if (audioCtx) {
      try { audioCtx.close(); } catch (e) {}
      audioCtx = null;
    }
  }

  function resumeMusic() {
    if (shouldResumeMusic && !isMuted) {
      shouldResumeMusic = false;
      startMusic();
    }
  }

  window.stopMusic = stopMusic;
  window.resumeMusic = resumeMusic;

  // =========================
  // SOUND TOGGLE (small button in the bottom-right corner)
  // =========================
  function createMuteButton() {
    if (document.getElementById("music-toggle")) return;

    const btn = document.createElement("button");
    btn.id = "music-toggle";
    btn.type = "button";
    const label = () => (btn.textContent = isMuted ? "Sound: off" : "Sound: on");
    label();

    btn.onclick = () => {
      isMuted = !isMuted;
      localStorage.setItem("musicMuted", isMuted);
      label();
      if (isMuted) stopMusic(); else startMusic();
    };

    Object.assign(btn.style, { position: "fixed", right: "12px", bottom: "12px", zIndex: "9000" });
    document.body.appendChild(btn);
  }

  // =========================
  // LOADER UI (a Windows 7 "please wait" window)
  // =========================
  const loader = document.createElement("div");
  loader.id = "global-loader";
  loader.className = "hd-wallpaper";

  loader.innerHTML = `
    <div class="window glass active">
      <div class="title-bar">
        <div class="title-bar-text">crappy flash games</div>
        <div class="title-bar-controls">
          <button aria-label="Minimize" disabled></button>
          <button aria-label="Maximize" disabled></button>
          <button aria-label="Close" disabled></button>
        </div>
      </div>
      <div class="window-body has-space">
        <p><code>&gt; <span id="cmd"></span><span class="cursor">_</span></code></p>
        <progress></progress>
        <p id="response" style="display:none;margin-bottom:0">Loading...</p>
      </div>
    </div>
  `;

  // =========================
  // LOADER LOGIC
  // =========================
  function tryUnlock() {
    if (typingDone && pageLoaded) {
      setTimeout(() => {
        loader.classList.add("hidden");

        setTimeout(() => {
          loader.remove();
          createMuteButton();
          startMusic();
        }, 400);

      }, 600);
    }
  }

  function startTyping() {
    const text = "initialize/mainsite.html";
    const cmd = loader.querySelector("#cmd");
    const response = loader.querySelector("#response");

    let i = 0;

    function type() {
      if (i < text.length) {
        cmd.textContent += text[i++];
        setTimeout(type, 45);
      } else {
        response.style.display = "block";
        typingDone = true;
        tryUnlock();
      }
    }

    setTimeout(type, 300);
  }

  function init() {
    document.body.appendChild(loader);
    startTyping();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.addEventListener("load", () => {
    pageLoaded = true;
    tryUnlock();
  });

})();
