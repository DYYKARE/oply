import { $, esc, clamp, copyButton, motionScope } from "./common.js";
const curves = {
  ease: [0.25, 0.1, 0.25, 1],
  "ease-in": [0.42, 0, 1, 1],
  "ease-out": [0, 0, 0.58, 1],
  "ease-in-out": [0.42, 0, 0.58, 1],
  linear: [0, 0, 1, 1],
  easeOutBack: [0.34, 1.56, 0.64, 1],
  easeInOutCubic: [0.65, 0, 0.35, 1]
};
const curveOptions = Object.keys(curves).map((name) => `<option value="${name}">${name}</option>`).join("");
function bezierValue(t, a, b) {
  return 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
}
function easeAt(x, curve) {
  let lo = 0, hi = 1;
  for (let i = 0;i < 22; i++) {
    const t = (lo + hi) / 2;
    if (bezierValue(t, curve[0], curve[2]) < x)
      lo = t;
    else
      hi = t;
  }
  return bezierValue((lo + hi) / 2, curve[1], curve[3]);
}
function formatNumber(n) {
  return String(Number(n.toFixed(3)));
}
const easing = {
  id: "easing",
  name: "Cubic-bezier easing designer",
  desc: "Shape easing curves and compare their motion.",
  category: "Motion",
  icon: "⌒",
  render(root) {
    root.innerHTML = `<div class="stack"><p>Drag the handles or focus one and use the arrow keys. The horizontal coordinates stay between zero and one.</p><div class="grid-three"><div class="field"><label for="ease-preset">Preset</label><select id="ease-preset">${curveOptions}</select></div><div class="field"><label for="ease-compare">Compare with</label><select id="ease-compare">${curveOptions}</select></div><div class="field"><label for="ease-duration">Duration: <span id="ease-duration-label">2.0 s</span></label><input id="ease-duration" type="range" min="0.5" max="5" step="0.1" value="2"></div></div><div class="grid-two"><div class="field"><label for="ease-x1">x1</label><input type="number" id="ease-x1" min="0" max="1" step="0.01" value="0.25"></div><div class="field"><label for="ease-y1">y1</label><input type="number" id="ease-y1" min="-2" max="2" step="0.01" value="0.1"></div><div class="field"><label for="ease-x2">x2</label><input type="number" id="ease-x2" min="0" max="1" step="0.01" value="0.25"></div><div class="field"><label for="ease-y2">y2</label><input type="number" id="ease-y2" min="-2" max="2" step="0.01" value="1"></div></div><div class="simulation-stage"><svg id="ease-graph" viewBox="0 0 600 360" role="group" aria-label="Cubic bezier curve with two keyboard-accessible control points; numeric values are in the inputs"></svg></div><div class="field"><div class="output-head"><label for="ease-css">CSS easing</label>${copyButton("ease-css")}</div><input id="ease-css" class="mono" readonly></div><div class="button-group"><button type="button" id="ease-play" class="button primary">Pause preview</button><button type="button" id="ease-step" class="button">Step preview</button></div><div class="grid-two"><div><h3>Designed curve</h3><div class="motion-preview"><div class="preview-track"><span id="ease-ball"></span></div><div class="preview-track linear"><span id="ease-linear"></span></div><div class="hint">Green: curve · grey: linear</div></div></div><div><h3>Comparison curve</h3><div class="motion-preview"><div class="preview-track"><span id="ease-other"></span></div><div class="preview-track linear"><span id="ease-other-linear"></span></div><div class="hint" id="ease-comparison-text"></div></div></div></div><div id="ease-preview-text" class="hint"></div></div>`;
    const scope = motionScope(root), svg = $(root, "#ease-graph");
    const inputs = ["x1", "y1", "x2", "y2"].map((part) => $(root, `#ease-${part}`));
    let curve = [...curves.ease], phase = 0, playing = false, dragging = -1;
    $(root, "#ease-compare").value = "linear";
    function updateInputs() {
      inputs.forEach((input, i) => {
        input.value = formatNumber(curve[i]);
      });
    }
    function drawPreview() {
      const other = curves[$(root, "#ease-compare").value];
      $(root, "#ease-comparison-text").textContent = `${$(root, "#ease-compare").value} · grey: linear`;
      const position = (element, value) => {
        // Leave room for curves that overshoot their endpoints.
        const fraction = clamp((value + 0.25) / 1.5, 0, 1);
        element.style.left = `calc(${fraction * 100}% - ${fraction * 22}px)`;
      };
      const primary = easeAt(phase, curve), comparison = easeAt(phase, other);
      position($(root, "#ease-ball"), primary);
      position($(root, "#ease-linear"), phase);
      position($(root, "#ease-other"), comparison);
      position($(root, "#ease-other-linear"), phase);
      $(root, "#ease-preview-text").textContent = `Preview at ${(phase * 100).toFixed(0)}% time: curve ${(primary * 100).toFixed(0)}%, comparison ${(comparison * 100).toFixed(0)}%.`;
    }
    function draw() {
      const x = (v) => 80 + 420 * v, y = (v) => 260 - 160 * v;
      const [x1, y1, x2, y2] = curve;
      $(root, "#ease-css").value = `cubic-bezier(${curve.map(formatNumber).join(", ")})`;
      $(root, "#ease-duration-label").textContent = `${Number($(root, "#ease-duration").value).toFixed(1)} s`;
      drawPreview();
      const focusedHandle = svg.contains(document.activeElement) ? document.activeElement.dataset.handle : null;
      svg.innerHTML = `<line x1="80" y1="260" x2="500" y2="260" stroke="var(--line)"/><line x1="80" y1="260" x2="80" y2="100" stroke="var(--line)"/><line x1="80" y1="100" x2="500" y2="100" stroke="var(--line)" stroke-dasharray="4 5"/><path d="M80 260 L${x(x1)} ${y(y1)} M500 100 L${x(x2)} ${y(y2)}" fill="none" stroke="var(--muted)" stroke-width="2"/><path d="M80 260 C${x(x1)} ${y(y1)} ${x(x2)} ${y(y2)} 500 100" fill="none" stroke="var(--accent)" stroke-width="4"/><circle cx="80" cy="260" r="5" fill="var(--accent)"/><circle cx="500" cy="100" r="5" fill="var(--accent)"/><circle class="ease-handle" data-handle="0" tabindex="0" role="slider" aria-label="First control point; use arrow keys to move" aria-valuemin="0" aria-valuemax="1" aria-valuenow="${formatNumber(x1)}" aria-valuetext="x ${formatNumber(x1)}, y ${formatNumber(y1)}" cx="${x(x1)}" cy="${y(y1)}" r="11" fill="var(--accent)"/><circle class="ease-handle" data-handle="1" tabindex="0" role="slider" aria-label="Second control point; use arrow keys to move" aria-valuemin="0" aria-valuemax="1" aria-valuenow="${formatNumber(x2)}" aria-valuetext="x ${formatNumber(x2)}, y ${formatNumber(y2)}" cx="${x(x2)}" cy="${y(y2)}" r="11" fill="var(--accent)"/><text x="290" y="310" text-anchor="middle" class="muted">Time →</text><text x="22" y="180" class="muted">Value</text>`;
      if (focusedHandle != null)
        svg.querySelector(`[data-handle="${focusedHandle}"]`)?.focus({ preventScroll: true });
    }
    function pause() {
      playing = false;
      scope.stop();
      $(root, "#ease-play").textContent = scope.reduced ? "Step preview" : "Play preview";
    }
    function stepPreview() {
      phase = phase >= 1 ? 0 : Math.min(1, (Math.floor(phase * 4) + 1) / 4);
      draw();
    }
    function play() {
      if (playing)
        return pause();
      if (scope.reduced) {
        stepPreview();
        return;
      }
      playing = true;
      $(root, "#ease-play").textContent = "Pause preview";
      scope.start((dt) => {
        phase = (phase + dt / Number($(root, "#ease-duration").value)) % 1;
        drawPreview();
      });
    }
    function setPoint(event) {
      const rect = svg.getBoundingClientRect(), px = (event.clientX - rect.left) / rect.width * 600, py = (event.clientY - rect.top) / rect.height * 360;
      curve[dragging * 2] = clamp((px - 80) / 420, 0, 1);
      curve[dragging * 2 + 1] = clamp((260 - py) / 160, -2, 2);
      updateInputs();
      draw();
    }
    scope.listen(svg, "pointerdown", (event) => {
      const handle = event.target.closest("[data-handle]");
      if (!handle)
        return;
      dragging = Number(handle.dataset.handle);
      svg.setPointerCapture(event.pointerId);
      setPoint(event);
    });
    scope.listen(svg, "pointermove", (event) => {
      if (dragging >= 0)
        setPoint(event);
    });
    scope.listen(svg, "pointerup", () => {
      dragging = -1;
    });
    scope.listen(svg, "pointercancel", () => {
      dragging = -1;
    });
    scope.listen(svg, "keydown", (event) => {
      const handle = event.target.closest("[data-handle]");
      if (!handle || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key))
        return;
      event.preventDefault();
      const n = Number(handle.dataset.handle), component = event.key === "ArrowLeft" || event.key === "ArrowRight" ? 0 : 1;
      curve[n * 2 + component] = clamp(curve[n * 2 + component] + (["ArrowRight", "ArrowUp"].includes(event.key) ? 0.01 : -0.01), component ? -2 : 0, component ? 2 : 1);
      updateInputs();
      draw();
      svg.querySelector(`[data-handle="${n}"]`)?.focus();
    });
    inputs.forEach((input, i) => scope.listen(input, "input", () => {
      const value = Number(input.value);
      if (input.value !== "" && Number.isFinite(value)) {
        curve[i] = clamp(value, i % 2 ? -2 : 0, i % 2 ? 2 : 1);
        draw();
      }
    }));
    inputs.forEach((input) => scope.listen(input, "change", updateInputs));
    scope.listen($(root, "#ease-preset"), "change", (event) => {
      curve = [...curves[event.target.value]];
      updateInputs();
      draw();
    });
    ["#ease-compare", "#ease-duration"].forEach((selector) => scope.listen($(root, selector), "input", draw));
    scope.listen($(root, "#ease-play"), "click", play);
    scope.listen($(root, "#ease-step"), "click", () => {
      pause();
      stepPreview();
    });
    scope.listen(root, "keydown", (event) => {
      if (event.code === "Space" && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(event.target.tagName) && !event.target.closest("[data-handle]")) {
        event.preventDefault();
        play();
      }
    });
    scope.onReducedChange(() => {
      pause();
      draw();
    });
    updateInputs();
    draw();
    if (!scope.reduced)
      play();
    else
      pause();
    return () => scope.cleanup();
  }
};
const tone = {
  id: "tone",
  name: "Tone generator",
  desc: "Explore waveforms, pitch, and musical notes.",
  category: "Motion",
  icon: "∿",
  render(root) {
    root.innerHTML = `<div class="stack"><p>Audio starts only when you press Play. Begin at a low volume, especially at high frequencies.</p><div class="grid-three"><div class="field"><label for="tone-freq">Frequency in Hz</label><input id="tone-freq" type="number" min="20" max="20000" step="0.01" value="440"></div><div class="field"><label for="tone-slider">Frequency, logarithmic</label><input id="tone-slider" type="range" min="0" max="1000" value="447"></div><div class="field"><label for="tone-wave">Waveform</label><select id="tone-wave"><option value="sine">Sine</option><option value="square">Square</option><option value="sawtooth">Sawtooth</option><option value="triangle">Triangle</option></select></div><div class="field"><label for="tone-volume">Volume</label><input id="tone-volume" type="range" min="0" max="0.5" step="0.01" value="0.05"></div></div><div class="button-group"><button type="button" id="tone-play" class="button primary">Play</button><button type="button" id="tone-step" class="button">Step waveform</button></div><div class="metric-grid"><div class="metric"><span>Nearest note</span><strong id="tone-note">A4 +0 cents</strong></div><div class="metric"><span>Period</span><strong id="tone-period"></strong></div><div class="metric"><span>Wavelength in air</span><strong id="tone-wavelength"></strong></div></div><div class="simulation-stage"><canvas id="tone-canvas" role="img" aria-label="Waveform and live audio analyser; pitch, period, and wavelength are shown above"></canvas></div><div id="tone-status" class="hint" aria-live="polite">Waveform preview · audio stopped</div></div>`;
    const scope = motionScope(root), canvas = $(root, "#tone-canvas"), ctx = canvas.getContext("2d");
    let frequency = 440, phase = 0, audio = null, oscillator = null, gain = null, analyser = null, playing = false, starting = false, cssWidth = 600;
    const logPosition = (value) => 1000 * Math.log(value / 20) / Math.log(1000);
    function update() {
      const n = Math.round(69 + 12 * Math.log2(frequency / 440));
      const reference = 440 * 2 ** ((n - 69) / 12), cents = Math.round(1200 * Math.log2(frequency / reference));
      const notes = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
      $(root, "#tone-note").textContent = `${notes[(n % 12 + 12) % 12]}${Math.floor(n / 12) - 1} ${cents >= 0 ? "+" : ""}${cents} cents`;
      $(root, "#tone-period").textContent = `${(1000 / frequency).toFixed(2)} ms`;
      $(root, "#tone-wavelength").textContent = `${(343 / frequency).toFixed(3)} m`;
      $(root, "#tone-slider").value = logPosition(frequency);
      if (oscillator && audio)
        oscillator.frequency.setTargetAtTime(frequency, audio.currentTime, 0.01);
      draw();
    }
    function wave(x, type) {
      const p = (x % 1 + 1) % 1;
      if (type === "square")
        return p < 0.5 ? 1 : -1;
      if (type === "sawtooth")
        return 2 * p - 1;
      if (type === "triangle")
        return 1 - 4 * Math.abs(p - 0.5);
      return Math.sin(p * Math.PI * 2);
    }
    function resize() {
      cssWidth = Math.max(1, canvas.parentElement.clientWidth);
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(200 * dpr);
      canvas.style.height = "200px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }
    function draw() {
      const style = getComputedStyle(root), accent = style.getPropertyValue("--accent").trim(), muted = style.getPropertyValue("--muted").trim(), line = style.getPropertyValue("--line").trim();
      ctx.clearRect(0, 0, cssWidth, 200);
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 100);
      ctx.lineTo(cssWidth, 100);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0;i <= cssWidth; i++) {
        const yy = 100 - 63 * wave(i / cssWidth * 3 + phase, $(root, "#tone-wave").value);
        if (!i)
          ctx.moveTo(i, yy);
        else
          ctx.lineTo(i, yy);
      }
      ctx.stroke();
      if (playing && analyser) {
        const data = new Uint8Array(analyser.fftSize);
        analyser.getByteTimeDomainData(data);
        ctx.strokeStyle = muted;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        data.forEach((value, i) => {
          const xx = i / (data.length - 1) * cssWidth, yy = 100 - (value - 128) / 128 * 80;
          if (!i)
            ctx.moveTo(xx, yy);
          else
            ctx.lineTo(xx, yy);
        });
        ctx.stroke();
      }
    }
    function preview() {
      if (!scope.reduced)
        scope.start((dt) => {
          phase = (phase + dt * 0.8) % 1;
          draw();
        });
    }
    function stopAudio() {
      if (oscillator && audio && gain) {
        const now = audio.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0, now, 0.015);
        oscillator.stop(now + 0.08);
        oscillator = null;
        gain = null;
      }
      playing = false;
      $(root, "#tone-play").textContent = "Play";
      $(root, "#tone-status").textContent = "Waveform preview · audio stopped";
      draw();
    }
    async function toggle() {
      if (starting) return;
      if (playing) {
        stopAudio();
        return;
      }
      starting = true;
      try {
        audio ||= new (window.AudioContext || window.webkitAudioContext);
        if (audio.state === "suspended")
          await audio.resume();
        if (!root.isConnected)
          return;
        oscillator = audio.createOscillator();
        gain = audio.createGain();
        analyser = audio.createAnalyser();
        analyser.fftSize = 1024;
        oscillator.type = $(root, "#tone-wave").value;
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, audio.currentTime);
        const volume = Number($(root, "#tone-volume").value);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), audio.currentTime + 0.05);
        if (volume === 0) gain.gain.setValueAtTime(0, audio.currentTime + 0.05);
        oscillator.connect(gain);
        gain.connect(analyser);
        analyser.connect(audio.destination);
        oscillator.start();
        playing = true;
        $(root, "#tone-play").textContent = "Stop";
        $(root, "#tone-status").textContent = "Waveform preview · analyser active";
      } catch (error) {
        $(root, "#tone-status").textContent = "Audio could not be started in this browser.";
      } finally {
        starting = false;
      }
    }
    scope.listen($(root, "#tone-freq"), "input", (event) => {
      if (event.target.value === "")
        return;
      frequency = clamp(Number(event.target.value) || 440, 20, 20000);
      update();
    });
    scope.listen($(root, "#tone-freq"), "change", (event) => {
      event.target.value = frequency;
    });
    scope.listen($(root, "#tone-slider"), "input", (event) => {
      frequency = 20 * 1000 ** (Number(event.target.value) / 1000);
      $(root, "#tone-freq").value = frequency.toFixed(2);
      update();
    });
    scope.listen($(root, "#tone-wave"), "change", (event) => {
      if (oscillator)
        oscillator.type = event.target.value;
      draw();
    });
    scope.listen($(root, "#tone-volume"), "input", (event) => {
      if (gain && audio)
        gain.gain.setTargetAtTime(Number(event.target.value), audio.currentTime, 0.015);
    });
    scope.listen($(root, "#tone-play"), "click", toggle);
    scope.listen($(root, "#tone-step"), "click", () => {
      phase = (phase + 0.125) % 1;
      draw();
    });
    scope.listen(root, "keydown", (event) => {
      if (event.code === "Space" && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(event.target.tagName)) {
        event.preventDefault();
        toggle();
      }
    });
    scope.listen(document, "visibilitychange", () => {
      if (audio && playing) {
        const action = document.hidden ? audio.suspend() : audio.resume();
        action.catch(() => {});
      }
    });
    scope.onReducedChange((reduced) => {
      if (!reduced)
        preview();
      else
        draw();
    });
    scope.onCleanup(() => {
      if (audio && audio.state !== "closed")
        audio.close().catch(() => {});
    });
    scope.observe(canvas.parentElement, resize);
    resize();
    update();
    preview();
    return () => scope.cleanup();
  }
};
const breathe = {
  id: "breathe",
  name: "Breathing pacer",
  desc: "Follow a gentle breathing rhythm at your pace.",
  category: "Motion",
  icon: "◌",
  render(root) {
    root.innerHTML = `<div class="stack"><p>Choose a rhythm and follow the phase text. You can pause or adjust the pattern whenever you like.</p><div class="grid-three"><div class="field"><label for="breathe-pattern">Pattern</label><select id="breathe-pattern"><option value="box">Box · 4–4–4–4</option><option value="478">4–7–8</option><option value="coherent">Coherent · 5.5–5.5</option><option value="custom">Custom</option></select></div><div class="field"><label for="breathe-session">Session length in minutes</label><input id="breathe-session" type="number" min="0" max="120" value="2" step="1"><span class="hint">0 means no time limit.</span></div><div class="field"><span class="field-label">Sound</span><label class="check"><input id="breathe-chime" type="checkbox"> Soft phase chime</label><span id="breathe-sound-status" class="hint"></span></div></div><div id="breathe-custom" class="grid-two" hidden><div class="field"><label for="breathe-inhale">Inhale seconds</label><input id="breathe-inhale" type="number" min="1" max="60" step="0.5" value="4"></div><div class="field"><label for="breathe-hold1">Hold after inhale seconds</label><input id="breathe-hold1" type="number" min="0" max="60" step="0.5" value="4"></div><div class="field"><label for="breathe-exhale">Exhale seconds</label><input id="breathe-exhale" type="number" min="1" max="60" step="0.5" value="4"></div><div class="field"><label for="breathe-hold2">Hold after exhale seconds</label><input id="breathe-hold2" type="number" min="0" max="60" step="0.5" value="4"></div></div><div class="button-group"><button type="button" id="breathe-start" class="button primary">Start</button><button type="button" id="breathe-step" class="button">Step phase</button><button type="button" id="breathe-reset" class="button">Reset</button></div><div class="simulation-stage breath-stage" role="img" aria-label="Breathing circle; phase, countdown and completed cycles are also shown as text"><div id="breathe-circle" class="breath-circle"><div><strong id="breathe-phase">Inhale</strong><br><span id="breathe-countdown">4.0 s</span></div></div></div><div class="metric-grid"><div class="metric"><span>Cycles completed</span><strong id="breathe-cycles">0</strong></div><div class="metric"><span>Session elapsed</span><strong id="breathe-elapsed">0:00</strong></div><div class="metric"><span>Session length</span><strong id="breathe-length">2 min</strong></div></div><div id="breathe-announcement" class="visually-hidden" aria-live="polite" aria-atomic="true"></div></div>`;
    const scope = motionScope(root);
    let phases = [], index = 0, phaseTime = 0, elapsed = 0, cycles = 0, playing = false, started = false, completed = false, audio = null;
    function configuration() {
      const pattern = $(root, "#breathe-pattern").value;
      $(root, "#breathe-custom").hidden = pattern !== "custom";
      const values = pattern === "box" ? [4, 4, 4, 4] : pattern === "478" ? [4, 7, 8, 0] : pattern === "coherent" ? [5.5, 0, 5.5, 0] : ["#breathe-inhale", "#breathe-hold1", "#breathe-exhale", "#breathe-hold2"].map((selector, i) => clamp(Number($(root, selector).value) || (i % 2 ? 0 : 1), i % 2 ? 0 : 1, 60));
      return values.map((duration, i) => ({ name: ["Inhale", "Hold", "Exhale", "Hold"][i], duration })).filter((p) => p.duration > 0);
    }
    function announce(message) {
      $(root, "#breathe-announcement").textContent = message;
    }
    function chime() {
      if (!$(root, "#breathe-chime").checked)
        return;
      try {
        audio ||= new (window.AudioContext || window.webkitAudioContext);
        if (audio.state === "suspended")
          audio.resume().catch(() => {});
        const osc = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
        osc.frequency.value = 523.25;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.025, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
        osc.connect(gain);
        gain.connect(audio.destination);
        osc.start(now);
        osc.stop(now + 0.36);
        $(root, "#breathe-sound-status").textContent = "";
      } catch (error) {
        $(root, "#breathe-sound-status").textContent = "The chime is unavailable in this browser.";
      }
    }
    function advancePhase(sound = true) {
      index = (index + 1) % phases.length;
      if (index === 0) {
        cycles++;
        announce(`Cycle ${cycles} complete.`);
      }
      phaseTime = 0;
      if (sound)
        chime();
    }
    function draw() {
      const phase = phases[index], fraction = clamp(phaseTime / phase.duration, 0, 1);
      const prior = phases[(index + phases.length - 1) % phases.length].name;
      const scale = phase.name === "Inhale" ? 0.72 + 0.28 * fraction : phase.name === "Exhale" ? 1 - 0.28 * fraction : prior === "Inhale" ? 1 : 0.72;
      const circle = $(root, "#breathe-circle");
      circle.style.transform = scope.reduced ? "none" : `scale(${scale})`;
      circle.style.opacity = scope.reduced && phase.name === "Exhale" ? "0.65" : "1";
      $(root, "#breathe-phase").textContent = phase.name;
      $(root, "#breathe-countdown").textContent = `${Math.max(0, phase.duration - phaseTime).toFixed(1)} s`;
      $(root, "#breathe-cycles").textContent = cycles;
      $(root, "#breathe-elapsed").textContent = `${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, "0")}`;
      const minutes = clamp(Number($(root, "#breathe-session").value) || 0, 0, 120);
      $(root, "#breathe-length").textContent = minutes ? `${minutes} min` : "No limit";
    }
    function pause() {
      playing = false;
      scope.stop();
      $(root, "#breathe-start").textContent = started ? "Resume" : completed ? "Restart" : "Start";
    }
    function reset() {
      pause();
      phases = configuration();
      index = 0;
      phaseTime = elapsed = cycles = 0;
      started = completed = false;
      $(root, "#breathe-start").textContent = "Start";
      $(root, "#breathe-announcement").textContent = "";
      draw();
    }
    function start() {
      if (playing)
        return pause();
      if (completed)
        reset();
      if (scope.reduced) {
        if (!started) {
          started = true;
          announce("Session started.");
          chime();
        } else
          advancePhase();
        draw();
        $(root, "#breathe-start").textContent = "Resume";
        return;
      }
      if (!started) {
        started = true;
        announce("Session started.");
        chime();
      }
      playing = true;
      $(root, "#breathe-start").textContent = "Pause";
      scope.start((dt) => {
        const limit = clamp(Number($(root, "#breathe-session").value) || 0, 0, 120) * 60;
        const delta = limit ? Math.min(dt, Math.max(0, limit - elapsed)) : dt;
        elapsed += delta;
        phaseTime += delta;
        const previousCycles = cycles;
        let changed = false;
        while (phaseTime >= phases[index].duration) {
          const remainder = phaseTime - phases[index].duration;
          advancePhase(false);
          phaseTime = remainder;
          changed = true;
        }
        if (changed)
          chime();
        if (limit && elapsed >= limit) {
          started = false;
          completed = true;
          pause();
          announce(cycles > previousCycles ? `Cycle ${cycles} complete. Session complete.` : "Session complete.");
        }
        draw();
      });
    }
    scope.listen($(root, "#breathe-start"), "click", start);
    scope.listen($(root, "#breathe-step"), "click", () => {
      pause();
      if (completed)
        reset();
      if (!started) {
        started = true;
        announce("Session started.");
      }
      $(root, "#breathe-start").textContent = "Resume";
      advancePhase();
      draw();
    });
    scope.listen($(root, "#breathe-reset"), "click", reset);
    ["#breathe-pattern", "#breathe-session", "#breathe-inhale", "#breathe-hold1", "#breathe-exhale", "#breathe-hold2"].forEach((selector) => scope.listen($(root, selector), "change", reset));
    scope.listen(root, "keydown", (event) => {
      if (event.code === "Space" && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(event.target.tagName)) {
        event.preventDefault();
        start();
      }
    });
    scope.onReducedChange((reduced) => {
      if (reduced)
        pause();
      draw();
    });
    scope.onCleanup(() => {
      if (audio && audio.state !== "closed")
        audio.close().catch(() => {});
    });
    reset();
    return () => scope.cleanup();
  }
};
export const motionTools = [easing, tone, breathe];
