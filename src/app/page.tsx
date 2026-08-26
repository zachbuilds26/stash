"use client";

import { useEffect, useRef, useState } from "react";

function HeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let animationId: number;
    let time = 0;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);
    const draw = () => {
      time += 0.005;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const maxRadius = Math.min(canvas.width, canvas.height) * 0.35;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const offset = (i * Math.PI * 2) / 3;
        for (let a = 0; a < Math.PI * 2; a += 0.01) {
          const noise = Math.sin(a * 3 + time + offset) * 0.15 + Math.sin(a * 5 - time * 0.7) * 0.1;
          const r = maxRadius * (0.6 + noise);
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxRadius);
        gradient.addColorStop(0, `rgba(230, 57, 70, ${0.08 - i * 0.02})`);
        gradient.addColorStop(1, "rgba(230, 57, 70, 0)");
        ctx.fillStyle = gradient;
        ctx.fill();
      }
      animationId = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(animationId); window.removeEventListener("resize", resize); };
  }, []);
  return <div className="hero-canvas-container"><canvas ref={canvasRef} /></div>;
}

const ShieldIcon = ({ style }: { style?: React.CSSProperties }) => (
  <svg style={{ width: 48, height: 48, color: "var(--text-heading)", ...style }} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M24 4L6 12v12c0 11.11 7.67 21.47 18 24 10.33-2.53 18-12.89 18-24V12L24 4z" />
    <path d="M18 24l4 4 8-8" />
  </svg>
);

const BotIcon = ({ style }: { style?: React.CSSProperties }) => (
  <svg style={{ width: 48, height: 48, color: "var(--text-heading)", ...style }} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5">
    <rect x="10" y="14" width="28" height="24" rx="4" />
    <circle cx="18" cy="26" r="3" />
    <circle cx="30" cy="26" r="3" />
    <path d="M18 34h12" />
    <path d="M24 4v10" />
    <circle cx="24" cy="4" r="2" />
  </svg>
);

const EyeOffIcon = ({ style }: { style?: React.CSSProperties }) => (
  <svg style={{ width: 48, height: 48, color: "var(--text-heading)", ...style }} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M6 6l36 36" />
    <path d="M20 8.5C14.58 11.34 10.18 16.28 6 24c5.82 10.72 14.32 16 24 16 4.18 0 8.14-.96 11.66-2.72" />
    <path d="M38.78 30.34A17.27 17.27 0 0042 24c-5.82-10.72-14.32-16-24-16-2.38 0-4.68.32-6.86.88" />
    <circle cx="24" cy="24" r="6" />
  </svg>
);

const ArrowIcon = ({ style }: { style?: React.CSSProperties }) => (
  <svg style={{ width: 20, height: 20, ...style }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M5 12h14M12 5l7 7-7 7" />
  </svg>
);

const FEATURES = [
  { icon: ShieldIcon, title: "Shield Your Assets", desc: "Deposit tokens into a private vault. Your balance and strategy stay hidden from the public." },
  { icon: BotIcon, title: "Auto-Compound Rewards", desc: "A bot automatically reinvests your yield rewards back into the shielded pool. Set and forget." },
  { icon: EyeOffIcon, title: "Complete Privacy", desc: "Nobody can see your positions, earnings, or strategy. Your DeFi activity is yours alone." },
];

const STEPS = [
  { num: "01", title: "Connect Wallet", desc: "Connect your Starknet wallet. No sign-ups, no KYC, no personal data required." },
  { num: "02", title: "Shield Tokens", desc: "Choose an amount and shield your tokens into the private vault." },
  { num: "03", title: "Earn Automatically", desc: "The compounder bot harvests yield and reinvests it. Your balance grows." },
  { num: "04", title: "Withdraw Anytime", desc: "Unshield your tokens whenever you want. Full control, no lock-ups." },
];

const STATS = [
  { value: "3", label: "Mainnet Txns" },
  { value: "0", label: "Data Leaked" },
  { value: "100%", label: "Non-Custodial" },
  { value: "24/7", label: "Auto-Compound" },
];

const FAQ = [
  { q: "What is Stash?", a: "Stash is a private auto-compounder on Starknet. It lets you shield tokens into a hidden vault and automatically compounds yield rewards." },
  { q: "How does privacy work?", a: "Stash uses STRK20 privacy primitives on Starknet. Your vault balance, deposits, withdrawals, and compound activity are all shielded from public view." },
  { q: "Is my money safe?", a: "Yes. Stash is non-custodial. You hold the keys to your vault. The smart contracts are open source and the bot cannot move your funds without your withdrawal." },
  { q: "What tokens are supported?", a: "Stash supports any STRK20-compatible token on Starknet, including STRK, ETH, and USDC." },
];

export default function Page() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const wrap: React.CSSProperties = { maxWidth: "var(--max-width)", margin: "0 auto", padding: "0 1.5rem" };
  const sectionPad: React.CSSProperties = { padding: "6rem 0" };
  const sectionTitle: React.CSSProperties = { textAlign: "center", marginBottom: "3rem" };

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>

      {/* ─── Header ─── */}
      <header style={{
        position: "sticky", top: 0, zIndex: 50,
        background: scrolled ? "rgba(9,9,9,0.95)" : "transparent",
        backdropFilter: scrolled ? "blur(12px)" : "none",
        transition: "all 0.3s",
      }}>
        <div style={{ ...wrap, display: "flex", alignItems: "center", justifyContent: "space-between", height: "4rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" fill="#e63946" />
              <path d="M16 6L8 10v6c0 5.56 3.84 10.74 9 12 5.16-1.26 9-6.44 9-12v-6l-8-4z" fill="#fff" />
            </svg>
            <span style={{ fontSize: "1.125rem", fontWeight: 600, color: "var(--text-heading)" }}>STASH</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <a href="#features" className="button-secondary" style={{ height: "2.25rem", padding: "0 1rem", fontSize: "0.75rem" }}>
              Learn More
            </a>
            <a href="/dashboard" className="button-primary" style={{ height: "2.25rem", padding: "0 1rem", fontSize: "0.75rem" }}>
              <span className="text-label-200" style={{ fontSize: "0.6875rem" }}>Launch App</span>
            </a>
          </div>
        </div>
      </header>

      {/* ─── Hero ─── */}
      <section style={{ position: "relative", height: "calc(100dvh - 4rem)", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <HeroCanvas />
        <div style={{ position: "relative", zIndex: 1, maxWidth: "48rem", padding: "0 1.5rem" }}>
          <h1 className="text-heading-100" style={{ marginBottom: "1.5rem" }}>
            Private DeFi<br /><span style={{ color: "var(--surface-action)" }}>Auto-Compounder</span>
          </h1>
          <p className="text-paragraph-100" style={{ marginBottom: "2.5rem", maxWidth: "36rem", margin: "0 auto 2.5rem" }}>
            Shield your tokens. Earn yield. Nobody sees your strategy, positions, or earnings.
          </p>
          <a href="/dashboard" className="button-primary animate-pulse-glow" style={{ height: "3rem", padding: "0 2rem" }}>
            <span className="text-label-200">Launch App</span>
            <ArrowIcon />
          </a>
        </div>
      </section>

      {/* ─── Features ─── */}
      <section id="features" style={sectionPad}>
        <div style={wrap}>
          <div style={sectionTitle}>
            <p className="text-label-200" style={{ color: "var(--surface-action)", marginBottom: "0.75rem" }}>Features</p>
            <h2 className="text-heading-200" style={{ marginBottom: "1rem" }}>Why Stash?</h2>
            <p className="text-paragraph-100" style={{ maxWidth: "36rem", margin: "0 auto" }}>The first private auto-compounder on Starknet.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem" }}>
            {FEATURES.map((f, i) => (
              <div key={i} className="card">
                <f.icon />
                <h3 className="text-heading-400" style={{ marginTop: "0.5rem" }}>{f.title}</h3>
                <p className="text-paragraph-300">{f.desc}</p>
                <button className="button-primary" style={{ width: "100%", marginTop: "0.5rem" }}>
                  <span className="text-label-200">Learn More</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="separator" />

      {/* ─── How It Works ─── */}
      <section style={sectionPad}>
        <div style={wrap}>
          <div style={sectionTitle}>
            <p className="text-label-200" style={{ color: "var(--surface-action)", marginBottom: "0.75rem" }}>How It Works</p>
            <h2 className="text-heading-200" style={{ marginBottom: "1rem" }}>Four Steps to Private Yield</h2>
            <p className="text-paragraph-100" style={{ maxWidth: "36rem", margin: "0 auto" }}>From deposit to compound, your assets stay hidden.</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "2.5rem" }}>
            {STEPS.map((s, i) => (
              <div key={i}>
                <span style={{ fontSize: "2rem", fontWeight: 700, color: "var(--surface-action)", opacity: 0.4, display: "block", marginBottom: "0.75rem" }}>{s.num}</span>
                <h3 className="text-heading-400" style={{ marginBottom: "0.5rem" }}>{s.title}</h3>
                <p className="text-paragraph-300">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="separator" />

      {/* ─── Stats ─── */}
      <section style={sectionPad}>
        <div style={wrap}>
          <div style={sectionTitle}>
            <p className="text-label-200" style={{ color: "var(--surface-action)", marginBottom: "0.75rem" }}>By The Numbers</p>
            <h2 className="text-heading-200">Built for Privacy</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1.5rem", maxWidth: "48rem", margin: "0 auto" }}>
            {STATS.map((s, i) => (
              <div key={i} className="card" style={{ alignItems: "center", textAlign: "center" }}>
                <span style={{ fontSize: "2.5rem", fontWeight: 700, color: "var(--surface-action)", lineHeight: 1 }}>{s.value}</span>
                <span className="text-paragraph-300">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="separator" />

      {/* ─── Privacy ─── */}
      <section style={sectionPad}>
        <div style={wrap}>
          <div style={sectionTitle}>
            <p className="text-label-200" style={{ color: "var(--surface-action)", marginBottom: "0.75rem" }}>Privacy By Design</p>
            <h2 className="text-heading-200" style={{ marginBottom: "1rem" }}>Your Strategy. Hidden.</h2>
            <p className="text-paragraph-100" style={{ maxWidth: "40rem", margin: "0 auto" }}>
              On public blockchains, every transaction is visible. Stash changes that. Your vault, your compound activity, your earnings — all shielded.
            </p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem", maxWidth: "48rem", margin: "0 auto" }}>
            {["Balance Hidden", "Strategy Hidden", "Earnings Hidden", "Activity Hidden"].map((item, i) => (
              <div key={i} className="card" style={{ alignItems: "center", textAlign: "center", padding: "1.25rem" }}>
                <svg style={{ width: 32, height: 32, color: "var(--surface-action)" }} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="10" y="22" width="28" height="20" rx="4" />
                  <path d="M16 22V14a8 8 0 1116 0v8" />
                  <circle cx="24" cy="32" r="3" />
                </svg>
                <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-heading)" }}>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="separator" />

      {/* ─── FAQ ─── */}
      <section style={sectionPad}>
        <div style={wrap}>
          <div style={sectionTitle}>
            <p className="text-label-200" style={{ color: "var(--surface-action)", marginBottom: "0.75rem" }}>FAQ</p>
            <h2 className="text-heading-200">Questions & Answers</h2>
          </div>
          <div style={{ maxWidth: "48rem", margin: "0 auto", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {FAQ.map((f, i) => (
              <div key={i} className="card" style={{ padding: "1.25rem 1.5rem", cursor: "pointer" }} onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="text-heading-400" style={{ fontSize: "0.9375rem" }}>{f.q}</span>
                  <span style={{ color: "var(--text-muted)", fontSize: "1.25rem", transition: "transform 0.2s", transform: openFaq === i ? "rotate(45deg)" : "rotate(0)" }}>+</span>
                </div>
                {openFaq === i && <p className="text-paragraph-300" style={{ marginTop: "0.75rem" }}>{f.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer style={{ borderTop: "1px solid var(--border-color-default)", padding: "3rem 0" }}>
        <div style={wrap}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "3rem" }}>
            <div style={{ maxWidth: "20rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
                <svg width="20" height="20" viewBox="0 0 32 32" fill="none">
                  <rect width="32" height="32" fill="#e63946" />
                  <path d="M16 6L8 10v6c0 5.56 3.84 10.74 9 12 5.16-1.26 9-6.44 9-12v-6l-8-4z" fill="#fff" />
                </svg>
                <span style={{ fontWeight: 600, color: "var(--text-heading)" }}>STASH</span>
              </div>
              <p className="text-paragraph-300" style={{ marginBottom: "1rem" }}>Private DeFi auto-compounding on Starknet. Your vault, your strategy, nobody sees.</p>
              <div style={{ display: "flex", gap: "1rem" }}>
                {["GitHub", "Twitter", "Discord"].map((s) => (
                  <a key={s} href="#" style={{ color: "var(--text-muted)", fontSize: "0.8125rem" }}>{s}</a>
                ))}
              </div>
            </div>
            <div style={{ display: "flex", gap: "4rem", flexWrap: "wrap" }}>
              <div>
                <span className="text-label-200" style={{ color: "var(--text-heading)", display: "block", marginBottom: "0.75rem" }}>Product</span>
                {["Features", "How It Works", "FAQ", "Docs"].map((l) => (
                  <a key={l} href="#" className="text-paragraph-300" style={{ display: "block", marginBottom: "0.5rem" }}>{l}</a>
                ))}
              </div>
              <div>
                <span className="text-label-200" style={{ color: "var(--text-heading)", display: "block", marginBottom: "0.75rem" }}>Resources</span>
                {["GitHub", "STRK20 Docs", "Starknet", "Hackathon"].map((l) => (
                  <a key={l} href="#" className="text-paragraph-300" style={{ display: "block", marginBottom: "0.5rem" }}>{l}</a>
                ))}
              </div>
            </div>
          </div>
          <div className="separator" style={{ margin: "2rem 0" }} />
          <p style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "0.75rem" }}>2026 Stash. Built for the STRK20 Private Sprint Hackathon.</p>
        </div>
      </footer>
    </div>
  );
}