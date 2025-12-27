"use client";

import { useEffect, useMemo, useRef, useState } from "react";

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export default function Page() {
  const fxCanvasRef = useRef(null);
  const starsCanvasRef = useRef(null);

  const rafFxRef = useRef(null);
  const rafStarsRef = useRef(null);

  const particlesRef = useRef([]);
  const starsRef = useRef([]);

  const lastFxTRef = useRef(0);
  const lastStarsTRef = useRef(0);

  // Audio refs
  const bgmRef = useRef(null);
  const sfxRef = useRef(null);

  const [boom, setBoom] = useState(false);

  // Random BGM
  const [bgmSrc, setBgmSrc] = useState("");

  // Hydration safe mount flag
  const [mounted, setMounted] = useState(false);

  // Because browsers block autoplay audio, we need a user gesture
  const [soundReady, setSoundReady] = useState(false);
  const [soundError, setSoundError] = useState("");

  const targetDate = useMemo(() => new Date("2026-01-01T00:00:00"), []);
  const [now, setNow] = useState(null); // IMPORTANT: null on server render

  // Pick random song AFTER mount
  useEffect(() => {
    setMounted(true);
    const tracks = ["/ny-1.mp3", "/ny-2.mp3", "/ny-3.mp3", "/ny-4.mp3"];
    const pick = tracks[Math.floor(Math.random() * tracks.length)];
    setBgmSrc(pick);

    // also set "now" after mount to avoid hydration mismatch
    setNow(Date.now());
  }, []);

  // Apply selected song to audio element
  useEffect(() => {
    const bgm = bgmRef.current;
    if (!bgm || !bgmSrc) return;
    bgm.src = bgmSrc;
    bgm.load();
  }, [bgmSrc]);

  // Update time only AFTER mounted (and now not null)
  useEffect(() => {
    if (!mounted) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [mounted]);

  const countdown = useMemo(() => {
    if (!now) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    const diff = Math.max(0, targetDate.getTime() - now);
    const s = Math.floor(diff / 1000);
    const days = Math.floor(s / 86400);
    const hours = Math.floor((s % 86400) / 3600);
    const minutes = Math.floor((s % 3600) / 60);
    const seconds = s % 60;
    return { days, hours, minutes, seconds };
  }, [now, targetDate]);

  function setupCanvas(canvas) {
    if (!canvas) return;
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initStars() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const count = Math.floor((w * h) / 18000);
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: rand(0, w),
        y: rand(0, h),
        r: rand(0.6, 1.8),
        a: rand(0.25, 1),
        tw: rand(0.005, 0.02),
        vx: rand(-0.08, 0.08),
        vy: rand(0.02, 0.12),
      });
    }
    starsRef.current = arr;
  }

  useEffect(() => {
    if (!mounted) return;

    setupCanvas(fxCanvasRef.current);
    setupCanvas(starsCanvasRef.current);
    initStars();

    const onResize = () => {
      setupCanvas(fxCanvasRef.current);
      setupCanvas(starsCanvasRef.current);
      initStars();
    };

    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mounted]);

  function spawnConfettiRain(durationMs = 6500) {
    const w = window.innerWidth;
    const start = performance.now();
    const particles = particlesRef.current;

    const tick = () => {
      const t = performance.now();
      const p = (t - start) / durationMs;
      if (p >= 1) return;

      const perFrame = 12;
      for (let i = 0; i < perFrame; i++) {
        const isGold = Math.random() < 0.55;
        particles.push({
          kind: "confetti",
          x: rand(0, w),
          y: rand(-40, 0),
          vx: rand(-1.2, 1.2),
          vy: rand(3.2, 7.8),
          g: rand(0.02, 0.08),
          size: rand(3, 7),
          rot: rand(0, Math.PI * 2),
          vr: rand(-0.35, 0.35),
          life: rand(240, 420),
          tone: isGold ? "gold" : "white",
        });
      }

      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }

  function spawnBurst(x, y, strength = 1) {
    const particles = particlesRef.current;

    const ringCount = Math.floor(220 * strength);
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2 + rand(-0.02, 0.02);
      const sp = rand(2.8, 9.6) * strength;
      const isGold = Math.random() < 0.6;

      particles.push({
        kind: "spark",
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        g: rand(0.05, 0.12),
        r: rand(1.6, 3.6) * strength,
        life: rand(70, 140),
        tone: isGold ? "gold" : "white",
      });
    }

    const confCount = Math.floor(260 * strength);
    for (let i = 0; i < confCount; i++) {
      const angle = rand(-Math.PI * 0.95, -Math.PI * 0.05);
      const speed = rand(5, 13) * strength;
      const isGold = Math.random() < 0.55;

      particles.push({
        kind: "confetti",
        x: x + rand(-20, 20),
        y: y + rand(-20, 20),
        vx: Math.cos(angle) * speed + rand(-1.5, 1.5),
        vy: Math.sin(angle) * speed - rand(1.5, 5.5),
        g: rand(0.12, 0.22),
        size: rand(3, 7) * strength,
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.35, 0.35),
        life: rand(170, 300),
        tone: isGold ? "gold" : "white",
      });
    }
  }

  function drawFx(t) {
    const canvas = fxCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const w = window.innerWidth;
    const h = window.innerHeight;

    const dt = Math.min(32, t - (lastFxTRef.current || t));
    lastFxTRef.current = t;

    ctx.clearRect(0, 0, w, h);

    const particles = particlesRef.current;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.kind !== "spark") continue;

      const fade = Math.min(1, p.life / 80);
      ctx.globalAlpha = 0.16 * fade;
      ctx.fillStyle = p.tone === "gold" ? "#f5c542" : "#ffffff";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];

      p.x += p.vx * (dt / 16);
      p.y += p.vy * (dt / 16);

      if (p.kind === "spark") p.vy += p.g * (dt / 16);
      if (p.kind === "confetti") {
        p.vy += p.g * (dt / 16);
        p.rot += p.vr * (dt / 16);
        p.vx += Math.sin((t + i) * 0.002) * 0.01;
      }

      p.life -= 1 * (dt / 16);

      if (p.life <= 0 || p.y > h + 120 || p.x < -120 || p.x > w + 120) {
        particles.splice(i, 1);
        continue;
      }

      const fade = Math.min(1, p.life / 70);
      ctx.save();
      ctx.globalAlpha = 0.95 * fade;

      const fill = p.tone === "gold" ? "#f5c542" : "#ffffff";
      ctx.fillStyle = fill;

      if (p.kind === "spark") {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size * 1.2, -p.size * 0.45, p.size * 2.4, p.size * 0.9);
      }

      ctx.restore();
    }

    if (particles.length > 0 || boom) {
      rafFxRef.current = requestAnimationFrame(drawFx);
    } else {
      ctx.clearRect(0, 0, w, h);
      rafFxRef.current = null;
    }
  }

  function drawStars(t) {
    const canvas = starsCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const w = window.innerWidth;
    const h = window.innerHeight;

    const dt = Math.min(32, t - (lastStarsTRef.current || t));
    lastStarsTRef.current = t;

    ctx.clearRect(0, 0, w, h);

    const stars = starsRef.current;

    const g = ctx.createRadialGradient(
      w * 0.5,
      h * 0.35,
      20,
      w * 0.5,
      h * 0.35,
      Math.max(w, h) * 0.75
    );
    g.addColorStop(0, "rgba(255,255,255,0.06)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];

      s.a += Math.sin((t + i * 13) * s.tw) * 0.006;
      s.a = clamp(s.a, 0.15, 1);

      s.x += s.vx * (dt / 16);
      s.y += s.vy * (dt / 16);

      if (s.y > h + 10) {
        s.y = -10;
        s.x = rand(0, w);
      }
      if (s.x < -10) s.x = w + 10;
      if (s.x > w + 10) s.x = -10;

      ctx.globalAlpha = s.a;
      ctx.fillStyle = "white";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    rafStarsRef.current = requestAnimationFrame(drawStars);
  }

  useEffect(() => {
    if (!mounted) return;
    cancelAnimationFrame(rafStarsRef.current);
    rafStarsRef.current = requestAnimationFrame(drawStars);
    return () => cancelAnimationFrame(rafStarsRef.current);
  }, [mounted]);

  async function enableSound() {
    try {
      setSoundError("");
      const bgm = bgmRef.current;
      const sfx = sfxRef.current;

      if (!bgm || !sfx) return;

      if (!bgm.src) bgm.src = bgmSrc || "/ny-1.mp3";

      bgm.volume = 0.55;
      bgm.loop = true;

      sfx.volume = 0.9;
      sfx.loop = false;

      await bgm.play();
      setSoundReady(true);
    } catch (e) {
      setSoundError("Audio could not start. Please tap again or check your browser sound settings.");
    }
  }

  function stopSfx() {
    const sfx = sfxRef.current;
    if (!sfx) return;
    sfx.pause();
    sfx.currentTime = 0;
  }

  async function startSfx() {
    try {
      const sfx = sfxRef.current;
      if (!sfx) return;
      sfx.currentTime = 0;
      await sfx.play();
    } catch {}
  }

  function pauseBgm() {
    const bgm = bgmRef.current;
    if (!bgm) return;
    bgm.pause();
  }

  async function resumeBgm() {
    try {
      const bgm = bgmRef.current;
      if (!bgm) return;
      await bgm.play();
    } catch {}
  }

  async function startBoom() {
    const w = window.innerWidth;
    const h = window.innerHeight;

    if (!soundReady) {
      setSoundError("Tap Enable Sound first, then click Make It Dhamaka.");
      return;
    }

    pauseBgm();
    await startSfx();

    setBoom(true);

    spawnBurst(w * 0.5, h * 0.22, 1.15);
    spawnConfettiRain(7200);

    for (let i = 0; i < 9; i++) {
      setTimeout(() => {
        spawnBurst(rand(w * 0.12, w * 0.88), rand(h * 0.08, h * 0.52), rand(0.8, 1.25));
        if (!rafFxRef.current) rafFxRef.current = requestAnimationFrame(drawFx);
      }, i * 240);
    }

    cancelAnimationFrame(rafFxRef.current);
    rafFxRef.current = requestAnimationFrame(drawFx);

    setTimeout(async () => {
      setBoom(false);
      stopSfx();
      await resumeBgm();
    }, 8200);
  }

  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafFxRef.current);
      cancelAnimationFrame(rafStarsRef.current);
    };
  }, []);

  const countdownItems = [
    ["Days", countdown.days],
    ["Hours", countdown.hours],
    ["Minutes", countdown.minutes],
    ["Seconds", countdown.seconds],
  ];

  return (
    <main className="min-h-screen relative overflow-hidden bg-[#070A12] text-white">
      {/* Put these files in /public with EXACT names:
          ny-1.mp3, ny-2.mp3, ny-3.mp3, ny-4.mp3
          fireworks.mp3
        */}
      <audio ref={bgmRef} preload="auto" />
      <audio ref={sfxRef} src="/fireworks.mp3" preload="auto" />

      <canvas ref={starsCanvasRef} className="pointer-events-none absolute inset-0 z-0" aria-hidden="true" />

      <div className="pointer-events-none absolute inset-0 z-[1]">
        <div className="absolute -top-44 left-1/2 -translate-x-1/2 h-[560px] w-[560px] rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-[-260px] right-[-180px] h-[560px] w-[560px] rounded-full bg-yellow-500/18 blur-3xl" />
        <div className="absolute top-[35%] left-[-220px] h-[480px] w-[480px] rounded-full bg-blue-500/12 blur-3xl" />
      </div>

      <canvas ref={fxCanvasRef} className="pointer-events-none absolute inset-0 z-40" aria-hidden="true" />

      {/* Top */}
      <div className="relative z-20 pt-8">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <div className="inline-block rounded-3xl border border-white/10 bg-white/5 px-6 py-3 backdrop-blur">
            <div className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              <span className="bg-gradient-to-r from-yellow-300 via-yellow-400 to-white bg-clip-text text-transparent">
                Sohaib Ahmad
              </span>
            </div>
            <div className="text-xs sm:text-sm text-white/60 mt-1">New Year Wish 2026</div>
          </div>

          <div className="mt-5 mx-auto max-w-3xl quoteBox">
            <p className="text-base sm:text-lg text-white/85 leading-relaxed">
              May this New Year bring peace to your heart, light to your path, and blessings to your home.
              <span className="block mt-2 text-white/70">
                If you are reading this, remember: you matter, your dreams matter, and better days are coming.
              </span>
            </p>
            <div className="mt-3 text-sm sm:text-base text-yellow-300/90 font-semibold">Happy New Year 2026</div>
          </div>
        </div>
      </div>

      {/* Sound overlay */}
      {!soundReady && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 px-4">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <div className="text-xl font-bold">Enable Sound</div>
            <p className="mt-2 text-white/70">
              Browser policy ki wajah se music tabhi chalega jab aap ek dafa tap karen.
            </p>

            {soundError ? (
              <div className="mt-3 rounded-2xl border border-white/10 bg-black/30 p-3 text-sm text-white/80">
                {soundError}
              </div>
            ) : null}

            <div className="mt-5 flex gap-3">
              <button
                onClick={enableSound}
                className="flex-1 rounded-2xl bg-yellow-400 px-4 py-3 font-semibold text-black hover:brightness-110 active:scale-[0.98] transition"
              >
                Tap To Start Music
              </button>

              <button
                onClick={() => {
                  setSoundReady(true);
                  setSoundError("");
                }}
                className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 font-semibold text-white hover:bg-white/10 active:scale-[0.98] transition"
              >
                No Sound
              </button>
            </div>

            <div className="mt-4 text-xs text-white/60">
              Current random track:{" "}
              <span className="text-yellow-300">{bgmSrc ? bgmSrc.replace("/", "") : "loading..."}</span>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 pt-8 pb-16">
        <div
          className={[
            "rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-10 shadow-2xl backdrop-blur",
            boom ? "animate-[shake_0.28s_ease-in-out_infinite]" : "",
          ].join(" ")}
        >
          <p className="text-white/70 text-center">Online New Year Wish Page</p>

          <h1 className="mt-3 text-center text-4xl sm:text-6xl font-extrabold tracking-tight">
            <span className="relative inline-block">
              <span className="bg-gradient-to-r from-yellow-300 via-yellow-400 to-white bg-clip-text text-transparent">
                2026
              </span>
              <span className="absolute inset-0 blur-xl opacity-30 bg-gradient-to-r from-yellow-300 via-yellow-400 to-white" />
            </span>{" "}
            <span className="text-white">Happy New Year</span>
          </h1>

          <p className="mt-3 text-center text-lg sm:text-xl text-white/80">
            Wishing you happiness, success, and peace in the year ahead.
          </p>

          {/* Countdown (hydration safe) */}
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {countdownItems.map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-black/30 p-4 text-center">
                <div className="text-2xl sm:text-3xl font-bold tabular-nums">
                  {!mounted || now === null ? "—" : String(value).padStart(2, "0")}
                </div>
                <div className="text-xs sm:text-sm text-white/60 mt-1">{label}</div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex justify-center">
            <button
              onClick={startBoom}
              className="rounded-2xl bg-yellow-400 px-7 py-3 font-semibold text-black hover:brightness-110 active:scale-[0.98] transition"
            >
              Touch me 
            </button>
          </div>

          <div className="mt-4 text-center text-xs sm:text-sm text-white/55">
            Music automatically pauses during dhamaka and resumes after it ends.
          </div>
        </div>
      </section>

      <style jsx global>{`
        @keyframes shake {
          0% { transform: translate(0, 0) rotate(0deg); }
          25% { transform: translate(2px, -1px) rotate(0.15deg); }
          50% { transform: translate(-2px, 1px) rotate(-0.15deg); }
          75% { transform: translate(2px, 1px) rotate(0.15deg); }
          100% { transform: translate(0, 0) rotate(0deg); }
        }

        .quoteBox {
          border-radius: 24px;
          border: 1px solid rgba(255,255,255,0.10);
          background: rgba(0,0,0,0.25);
          padding: 16px 18px;
          backdrop-filter: blur(10px);
          box-shadow: 0 0 35px rgba(245,197,66,0.10);
          animation: quoteFloat 3.2s ease-in-out infinite;
        }

        @keyframes quoteFloat {
          0% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
          100% { transform: translateY(0); }
        }
      `}</style>
    </main>
  );
}
