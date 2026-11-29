/* Lance les Dés ! – logique du lanceur */
(() => {
  "use strict";

  const MAX_DICE = 20;
  const MIN_FACES = 2;
  const MAX_FACES = 1000;
  const HISTORY_SIZE = 15;

  const PALETTES = {
    fete:     ["#ff006e", "#8338ec", "#3a86ff", "#fb5607", "#06a77d", "#e09f00"],
    neon:     ["#ff00e5", "#00b8d9", "#7b2ff7", "#00a86b", "#ff6d00", "#e4007c"],
    tropical: ["#fb6f50", "#0096c7", "#e76f51", "#2a9d8f", "#d68c00", "#8338ec"],
  };

  // Positions des points pour un D6 (grille 3x3, index 0..8)
  const PIP_LAYOUT = {
    1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8],
  };

  const $ = (sel) => document.querySelector(sel);
  const form = $("#dice-form");
  const countInput = $("#dice-count");
  const facesInput = $("#dice-faces");
  const notation = $("#notation");
  const errorBox = $("#form-error");
  const tray = $("#tray");
  const summary = $("#summary");
  const historyList = $("#history");
  const presets = document.querySelectorAll(".preset");

  let theme = "fete";
  let history = [];

  /* ---------- Stockage local (protégé : peut être indisponible) ---------- */
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
      catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
    },
  };

  /* ---------- Hasard non biaisé ----------
     crypto.getRandomValues + rejet des valeurs hors plage pour éviter
     le biais du modulo : chaque face a la même probabilité. */
  function randomInt(max) {
    const range = 0x100000000; // 2^32
    const limit = range - (range % max);
    const buf = new Uint32Array(1);
    let x;
    do { crypto.getRandomValues(buf); x = buf[0]; } while (x >= limit);
    return (x % max) + 1;
  }

  /* ---------- Lecture / validation du formulaire ---------- */
  function readValues() {
    const count = parseInt(countInput.value, 10);
    const faces = parseInt(facesInput.value, 10);
    if (!Number.isInteger(count) || count < 1 || count > MAX_DICE) {
      return { error: `Le nombre de dés doit être compris entre 1 et ${MAX_DICE}.` };
    }
    if (!Number.isInteger(faces) || faces < MIN_FACES || faces > MAX_FACES) {
      return { error: `Le nombre de faces doit être compris entre ${MIN_FACES} et ${MAX_FACES}.` };
    }
    return { count, faces };
  }

  function updateNotation() {
    const c = parseInt(countInput.value, 10) || "?";
    const f = parseInt(facesInput.value, 10) || "?";
    notation.textContent = `${c}D${f}`;
    presets.forEach((btn) => {
      const active = Number(btn.dataset.faces) === Number(facesInput.value);
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    store.set("dice-settings", { count: countInput.value, faces: facesInput.value });
  }

  /* ---------- Rendu des dés ---------- */
  function createDie(value, faces, index, count) {
    const die = document.createElement("div");
    const palette = PALETTES[theme];
    die.className = "die";
    die.style.setProperty("--die-bg", palette[index % palette.length]);
    die.style.animationDelay = `${Math.min(index * 40, 400)}ms`;
    if (count > 8) die.classList.add("small");
    if (String(value).length >= 3) die.classList.add("long");
    if (faces > 1 && value === faces) die.classList.add("is-max");
    if (faces > 2 && value === 1) die.classList.add("is-min");

    if (faces === 6) {
      die.classList.add("pips");
      const on = PIP_LAYOUT[value];
      for (let i = 0; i < 9; i++) {
        const cell = document.createElement("span");
        if (on.includes(i)) cell.className = "pip";
        die.appendChild(cell);
      }
    } else {
      die.textContent = value;
    }
    return die;
  }

  function roll() {
    const values = readValues();
    if (values.error) {
      errorBox.textContent = values.error;
      errorBox.hidden = false;
      return;
    }
    errorBox.hidden = true;
    const { count, faces } = values;

    const results = Array.from({ length: count }, () => randomInt(faces));
    const total = results.reduce((a, b) => a + b, 0);
    const min = Math.min(...results);
    const max = Math.max(...results);
    const allMax = results.every((v) => v === faces);
    const allSame = count > 1 && results.every((v) => v === results[0]);

    // Animation du plateau
    tray.classList.remove("shake");
    void tray.offsetWidth; // relance l'animation
    tray.classList.add("shake");
    tray.replaceChildren(...results.map((v, i) => createDie(v, faces, i, count)));

    // Résumé (lu par les lecteurs d'écran grâce à aria-live)
    let message = "";
    if (allMax) message = count === 1 ? "🎉 Score maximum !" : "🎉 Incroyable, que des maximums !";
    else if (allSame) message = "✨ Tous identiques !";
    else if (faces === 20 && count === 1 && results[0] === 1) message = "😱 Échec critique…";

    summary.innerHTML = `
      <p class="total-label">Total ${count}D${faces}</p>
      <p class="total">${total}</p>
      <ul class="stats">
        <li>Détail : <strong>${results.join(" + ")}</strong></li>
        ${count > 1 ? `<li>Min : <strong>${min}</strong></li><li>Max : <strong>${max}</strong></li>` : ""}
      </ul>
      ${message ? `<p class="celebrate">${message}</p>` : ""}`;

    if (allMax || allSame) launchConfetti();

    // Sur mobile, le plateau est sous le bouton : on le fait apparaître
    if (window.matchMedia("(max-width: 799px)").matches) {
      const r = tray.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) {
        tray.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      }
    }

    addToHistory({ notation: `${count}D${faces}`, results, total });
  }

  /* ---------- Historique ---------- */
  function renderHistory() {
    historyList.replaceChildren(...history.map((h) => {
      const li = document.createElement("li");
      const detail = document.createElement("span");
      detail.className = "h-detail";
      detail.textContent = `${h.notation} : ${h.results.join(", ")}`;
      const tot = document.createElement("span");
      tot.className = "h-total";
      tot.textContent = `= ${h.total}`;
      li.append(detail, tot);
      return li;
    }));
  }

  function addToHistory(entry) {
    history = [entry, ...history].slice(0, HISTORY_SIZE);
    store.set("dice-history", history);
    renderHistory();
  }

  /* ---------- Confettis (canvas léger, sans dépendance) ---------- */
  const canvas = $("#confetti");
  const ctx = canvas.getContext("2d");
  let particles = [];
  let animating = false;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function launchConfetti() {
    if (reduceMotion) return;
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    const colors = PALETTES[theme].concat("#ffd60a", "#ffffff");
    for (let i = 0; i < 140; i++) {
      particles.push({
        x: innerWidth / 2, y: innerHeight / 3,
        vx: (Math.random() - 0.5) * 14, vy: Math.random() * -12 - 4,
        size: Math.random() * 7 + 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
        color: colors[i % colors.length], life: 120 + Math.random() * 60,
      });
    }
    if (!animating) { animating = true; requestAnimationFrame(tick); }
  }

  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter((p) => p.life > 0 && p.y < canvas.height + 20);
    for (const p of particles) {
      p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
    if (particles.length) requestAnimationFrame(tick);
    else { animating = false; ctx.clearRect(0, 0, canvas.width, canvas.height); }
  }

  /* ---------- Thèmes ---------- */
  const THEME_COLORS = { fete: "#7b2ff7", neon: "#0b0221", tropical: "#00b4d8" };
  function setTheme(name) {
    if (!PALETTES[name]) return;
    theme = name;
    document.documentElement.dataset.theme = name;
    document.querySelector('meta[name="theme-color"]').setAttribute("content", THEME_COLORS[name]);
    document.querySelectorAll(".theme-btn").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.themeChoice === name)));
    store.set("dice-theme", name);
  }

  /* ---------- Événements ---------- */
  form.addEventListener("submit", (e) => { e.preventDefault(); roll(); });

  document.querySelectorAll(".step").forEach((btn) =>
    btn.addEventListener("click", () => {
      const next = (parseInt(countInput.value, 10) || 1) + Number(btn.dataset.step);
      countInput.value = Math.max(1, Math.min(MAX_DICE, next));
      updateNotation();
    }));

  presets.forEach((btn) =>
    btn.addEventListener("click", () => { facesInput.value = btn.dataset.faces; updateNotation(); }));

  countInput.addEventListener("input", updateNotation);
  facesInput.addEventListener("input", updateNotation);

  document.querySelectorAll(".theme-btn").forEach((b) =>
    b.addEventListener("click", () => setTheme(b.dataset.themeChoice)));

  $("#clear-history").addEventListener("click", () => {
    history = [];
    store.set("dice-history", history);
    renderHistory();
  });

  // Barre d'espace = relancer (sauf si on est en train de saisir / sur un bouton)
  document.addEventListener("keydown", (e) => {
    if (e.code !== "Space") return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (["INPUT", "BUTTON", "TEXTAREA", "SELECT", "SUMMARY", "A"].includes(tag)) return;
    e.preventDefault();
    roll();
  });

  /* ---------- Initialisation ---------- */
  const saved = store.get("dice-settings", null);
  if (saved) { countInput.value = saved.count; facesInput.value = saved.faces; }
  history = store.get("dice-history", []);
  if (!Array.isArray(history)) history = [];
  setTheme(store.get("dice-theme", "fete"));
  updateNotation();
  renderHistory();
  $("#year").textContent = new Date().getFullYear();
})();
