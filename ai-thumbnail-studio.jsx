import { useState, useRef, useEffect, useCallback } from "react";

// ─── Design Tokens ────────────────────────────────────────────────────────────
const COLORS = {
  bg: "#0a0a0f",
  surface: "#13131c",
  surfaceHover: "#1a1a28",
  border: "rgba(255,255,255,0.08)",
  borderHover: "rgba(255,255,255,0.16)",
  accent: "#7c6ff7",
  accentLight: "rgba(124,111,247,0.15)",
  text: "#e8e6ff",
  textMuted: "#8884aa",
  textDim: "#504e6a",
  success: "#4ade80",
  warning: "#fb923c",
  danger: "#f87171",
  gold: "#fbbf24",
};

const FONTS = {
  display: "'Space Grotesk', system-ui, sans-serif",
  body: "'DM Sans', system-ui, sans-serif",
  mono: "'JetBrains Mono', monospace",
};

// ─── Mock Templates ───────────────────────────────────────────────────────────
const TEMPLATES = [
  { id: "t1", name: "Bold Impact", bg: "linear-gradient(135deg,#1a0533,#3d1a6e)", titleColor: "#fff", accent: "#f0c040", emoji: "⚡" },
  { id: "t2", name: "Minimal Dark", bg: "linear-gradient(135deg,#0a0a0a,#1c1c1c)", titleColor: "#fff", accent: "#6ee7b7", emoji: "◼" },
  { id: "t3", name: "Sunset Burst", bg: "linear-gradient(135deg,#7f1d1d,#dc2626,#f97316)", titleColor: "#fff", accent: "#fde68a", emoji: "🔥" },
  { id: "t4", name: "Cyan Tech", bg: "linear-gradient(135deg,#042f4c,#0e7490)", titleColor: "#fff", accent: "#67e8f9", emoji: "🔬" },
  { id: "t5", name: "Purple Dream", bg: "linear-gradient(135deg,#2e1065,#7c3aed)", titleColor: "#fff", accent: "#e879f9", emoji: "✨" },
  { id: "t6", name: "Clean White", bg: "linear-gradient(135deg,#f8fafc,#e2e8f0)", titleColor: "#0f172a", accent: "#6366f1", emoji: "☁" },
];

const STYLE_PRESETS = ["Cinematic", "Minimal", "Bold", "Retro", "Neon", "Elegant"];

const ASPECT_RATIOS = [
  { label: "YouTube", w: 1280, h: 720, icon: "📺" },
  { label: "Shorts", w: 1080, h: 1920, icon: "📱" },
  { label: "Square", w: 1080, h: 1080, icon: "⬜" },
];

function contrastRatio(hex1, hex2) {
  function lum(hex) {
    hex = hex.replace("#","");
    if (hex.length === 3) hex = hex.split("").map(x=>x+x).join("");
    const [r,g,b] = [0,2,4].map(i => {
      const c = parseInt(hex.slice(i,i+2),16)/255;
      return c <= 0.03928 ? c/12.92 : Math.pow((c+0.055)/1.055, 2.4);
    });
    return 0.2126*r + 0.7152*g + 0.0722*b;
  }
  const l1 = lum(hex1), l2 = lum(hex2);
  const [hi,lo] = l1>l2 ? [l1,l2] : [l2,l1];
  return ((hi+0.05)/(lo+0.05)).toFixed(2);
}

// ─── Inline Styles ────────────────────────────────────────────────────────────
const css = {
  app: {
    minHeight: "100vh", background: COLORS.bg, color: COLORS.text,
    fontFamily: FONTS.body, display: "flex", flexDirection: "column",
  },
  header: {
    padding: "14px 24px", borderBottom: `1px solid ${COLORS.border}`,
    display: "flex", alignItems: "center", justifyContent: "space-between",
    background: COLORS.surface,
  },
  logo: { fontFamily: FONTS.display, fontSize: 18, fontWeight: 700, color: COLORS.text,
    display: "flex", alignItems: "center", gap: 8 },
  logoAccent: { color: COLORS.accent },
  badge: { fontSize: 11, background: COLORS.accentLight, color: COLORS.accent,
    padding: "2px 8px", borderRadius: 20, fontWeight: 600, letterSpacing: "0.05em" },
  layout: { display: "flex", flex: 1, overflow: "hidden" },
  sidebar: { width: 280, background: COLORS.surface, borderRight: `1px solid ${COLORS.border}`,
    display: "flex", flexDirection: "column", overflow: "hidden" },
  sidebarInner: { flex: 1, overflowY: "auto", padding: "16px" },
  main: { flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" },
  canvasArea: { flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
    padding: "24px", background: "#07070e" },
  rightPanel: { width: 300, background: COLORS.surface, borderLeft: `1px solid ${COLORS.border}`,
    overflowY: "auto", padding: "16px" },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 11, fontWeight: 700, letterSpacing: "0.1em",
    color: COLORS.textDim, textTransform: "uppercase", marginBottom: 10 },
  btn: { display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
    padding: "8px 14px", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer",
    border: `1px solid ${COLORS.border}`, background: "transparent", color: COLORS.text,
    transition: "all 0.15s", fontFamily: FONTS.body },
  btnPrimary: { background: COLORS.accent, borderColor: COLORS.accent, color: "#fff", fontWeight: 600 },
  btnSm: { padding: "5px 10px", fontSize: 12, borderRadius: 6 },
  input: { width: "100%", padding: "9px 12px", background: "#0e0e1a", border: `1px solid ${COLORS.border}`,
    borderRadius: 8, color: COLORS.text, fontSize: 13, fontFamily: FONTS.body, boxSizing: "border-box",
    outline: "none" },
  textarea: { resize: "vertical", minHeight: 80, lineHeight: 1.5 },
  label: { fontSize: 12, color: COLORS.textMuted, marginBottom: 6, display: "block" },
  row: { display: "flex", gap: 8, alignItems: "center" },
  chip: { padding: "5px 12px", borderRadius: 20, fontSize: 12, cursor: "pointer",
    border: `1px solid ${COLORS.border}`, background: "transparent", color: COLORS.textMuted,
    fontFamily: FONTS.body, transition: "all 0.15s", whiteSpace: "nowrap" },
  chipActive: { background: COLORS.accentLight, borderColor: COLORS.accent, color: COLORS.accent, fontWeight: 600 },
  divider: { height: 1, background: COLORS.border, margin: "16px 0" },
  statRow: { display: "flex", justifyContent: "space-between", alignItems: "center",
    padding: "7px 0", borderBottom: `1px solid ${COLORS.border}`, fontSize: 13 },
  pillGreen: { fontSize: 11, padding: "2px 8px", borderRadius: 10, background: "rgba(74,222,128,0.15)",
    color: COLORS.success, fontWeight: 600 },
  pillRed: { fontSize: 11, padding: "2px 8px", borderRadius: 10, background: "rgba(248,113,113,0.15)",
    color: COLORS.danger, fontWeight: 600 },
  pillWarn: { fontSize: 11, padding: "2px 8px", borderRadius: 10, background: "rgba(251,146,60,0.15)",
    color: COLORS.warning, fontWeight: 600 },
};

// ─── Thumbnail Canvas ─────────────────────────────────────────────────────────
function ThumbnailCanvas({ title, subtitle, template, textColor, accentColor, brightness, saturation, shadow }) {
  const bg = template?.bg || COLORS.surface;
  const tc = textColor || template?.titleColor || "#fff";
  const ac = accentColor || template?.accent || COLORS.accent;

  return (
    <div style={{
      position: "relative", width: "100%", maxWidth: 640, aspectRatio: "16/9",
      background: bg, borderRadius: 12, overflow: "hidden",
      boxShadow: "0 24px 64px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.06)",
      filter: `brightness(${brightness/100}) saturate(${saturation/100})`,
    }}>
      {/* Noise texture overlay */}
      <div style={{ position:"absolute",inset:0,
        backgroundImage:`url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E")`,
        opacity: 0.4, pointerEvents:"none", zIndex:1 }}/>
      {/* Accent stripe */}
      <div style={{ position:"absolute", left:0, top:0, bottom:0, width:6, background:ac, opacity:0.8, zIndex:2 }}/>
      {/* Content */}
      <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column",
        justifyContent:"flex-end", padding:"24px 28px 28px 36px", zIndex:3 }}>
        {subtitle && (
          <div style={{ fontSize:13, fontFamily:FONTS.display, fontWeight:600, color:ac,
            letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:8, opacity:0.9 }}>
            {subtitle}
          </div>
        )}
        <div style={{ fontSize:34, fontFamily:FONTS.display, fontWeight:800,
          color:tc, lineHeight:1.15, maxWidth:"85%",
          textShadow: shadow ? "0 2px 12px rgba(0,0,0,0.7), 0 0 40px rgba(0,0,0,0.4)" : "none",
        }}>
          {title || "Your Thumbnail Title Here"}
        </div>
        {/* Bottom accent bar */}
        <div style={{ marginTop:16, height:3, width:60, background:ac, borderRadius:2, opacity:0.7 }}/>
      </div>
    </div>
  );
}

// ─── Template Card ─────────────────────────────────────────────────────────────
function TemplateCard({ t, selected, onSelect }) {
  const [hover, setHover] = useState(false);
  return (
    <div onClick={() => onSelect(t)}
      onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)}
      style={{ cursor:"pointer", borderRadius:8, overflow:"hidden", border:`1.5px solid ${selected?COLORS.accent:COLORS.border}`,
        transition:"all 0.15s", transform: hover?"scale(1.02)":"scale(1)",
        boxShadow: selected?"0 0 0 2px "+COLORS.accentLight:"none" }}>
      <div style={{ aspectRatio:"16/9", background:t.bg, display:"flex",
        alignItems:"flex-end", padding:"8px 10px" }}>
        <span style={{ fontSize:16, fontFamily:FONTS.display, fontWeight:800, color:t.titleColor,
          textShadow:"0 1px 4px rgba(0,0,0,0.5)", lineHeight:1 }}>{t.emoji} {t.name}</span>
      </div>
    </div>
  );
}

// ─── Section wrapper ──────────────────────────────────────────────────────────
function Section({ title, children }) {
  return (
    <div style={css.section}>
      <div style={css.sectionTitle}>{title}</div>
      {children}
    </div>
  );
}

// ─── AI Composer (Claude-powered) ─────────────────────────────────────────────
async function callClaude(prompt) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  const d = await res.json();
  return d.content?.[0]?.text || "";
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  // Canvas State
  const [title, setTitle] = useState("10 Secrets Nobody Tells You About React");
  const [subtitle, setSubtitle] = useState("Pro Tips");
  const [template, setTemplate] = useState(TEMPLATES[0]);
  const [textColor, setTextColor] = useState("#ffffff");
  const [accentColor, setAccentColor] = useState("#f0c040");
  const [brightness, setBrightness] = useState(100);
  const [saturation, setSaturation] = useState(110);
  const [shadow, setShadow] = useState(true);
  const [aspectRatio, setAspectRatio] = useState(ASPECT_RATIOS[0]);
  const [stylePreset, setStylePreset] = useState("Bold");

  // Brand Kit
  const [brandColors, setBrandColors] = useState(["#7c6ff7","#f0c040","#4ade80"]);
  const [brandFont, setBrandFont] = useState("Space Grotesk");

  // AI State
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [aiError, setAiError] = useState("");

  // Accessibility
  const textHex = textColor.replace(/[^0-9a-fA-F]/g,"").slice(0,6);
  const overlayBg = "#0a0a0f";
  const contrast = contrastRatio(`#${textHex||"ffffff"}`, overlayBg);
  const wcagAA = parseFloat(contrast) >= 4.5;
  const wcagAAA = parseFloat(contrast) >= 7.0;

  // Active tab
  const [tab, setTab] = useState("compose");

  const handleGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true); setAiError(""); setAiSuggestions([]);
    try {
      const result = await callClaude(
        `You are a YouTube thumbnail copywriter. Given this topic/prompt: "${aiPrompt}"
Style: ${stylePreset}. Generate exactly 4 punchy thumbnail title options (under 8 words each).
Also suggest a short subtitle label (2-3 words, all caps) for each.
Respond ONLY as JSON array: [{"title":"...","subtitle":"..."}]
No markdown, no preamble, no explanation.`
      );
      const clean = result.replace(/```json|```/g,"").trim();
      const parsed = JSON.parse(clean);
      setAiSuggestions(parsed);
    } catch(e) {
      setAiError("API error — check your connection or API key setup");
    }
    setAiLoading(false);
  };

  const applyBrandColor = (c) => {
    setAccentColor(c);
  };

  const downloadCanvas = () => {
    const el = document.getElementById("thumb-canvas-export");
    if (!el) return;
    // In a real app: use html2canvas / Fabric.js toDataURL
    alert("Export triggered! In production this uses html2canvas or Fabric.js .toDataURL() to produce a 1280×720 PNG with embedded SEO alt text.");
  };

  const tabs = [
    { id: "compose", label: "Compose" },
    { id: "style", label: "Style" },
    { id: "brand", label: "Brand" },
    { id: "ai", label: "AI ✦" },
  ];

  return (
    <div style={css.app}>
      {/* Header */}
      <div style={css.header}>
        <div style={css.logo}>
          <span>◈</span>
          <span>Thumb<span style={css.logoAccent}>Studio</span></span>
          <span style={css.badge}>AI-Powered</span>
        </div>
        <div style={css.row}>
          {ASPECT_RATIOS.map(ar => (
            <button key={ar.label} onClick={()=>setAspectRatio(ar)}
              style={{...css.btn, ...css.btnSm, ...(aspectRatio.label===ar.label?{background:COLORS.accentLight,borderColor:COLORS.accent,color:COLORS.accent}:{})}}>
              {ar.icon} {ar.label}
            </button>
          ))}
          <button onClick={downloadCanvas} style={{...css.btn, ...css.btnPrimary}}>
            ↓ Export
          </button>
        </div>
      </div>

      <div style={css.layout}>
        {/* Sidebar */}
        <div style={css.sidebar}>
          {/* Tabs */}
          <div style={{ display:"flex", borderBottom:`1px solid ${COLORS.border}` }}>
            {tabs.map(t => (
              <button key={t.id} onClick={()=>setTab(t.id)}
                style={{ flex:1, padding:"11px 4px", fontSize:12, fontWeight:600, cursor:"pointer",
                  background:"transparent", border:"none", fontFamily:FONTS.body,
                  color: tab===t.id ? COLORS.accent : COLORS.textMuted,
                  borderBottom: tab===t.id ? `2px solid ${COLORS.accent}` : "2px solid transparent",
                  transition:"all 0.15s" }}>
                {t.label}
              </button>
            ))}
          </div>

          <div style={css.sidebarInner}>
            {/* COMPOSE TAB */}
            {tab === "compose" && (
              <>
                <Section title="Title">
                  <textarea style={{...css.input,...css.textarea}} value={title}
                    onChange={e=>setTitle(e.target.value)} placeholder="Your thumbnail title..."/>
                </Section>
                <Section title="Subtitle Label">
                  <input style={css.input} value={subtitle} onChange={e=>setSubtitle(e.target.value)}
                    placeholder="Short label, e.g. PRO TIPS"/>
                </Section>
                <Section title="Templates">
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                    {TEMPLATES.map(t => (
                      <TemplateCard key={t.id} t={t} selected={template?.id===t.id} onSelect={setTemplate}/>
                    ))}
                  </div>
                </Section>
              </>
            )}

            {/* STYLE TAB */}
            {tab === "style" && (
              <>
                <Section title="Style Preset">
                  <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                    {STYLE_PRESETS.map(s => (
                      <button key={s} onClick={()=>setStylePreset(s)}
                        style={{...css.chip,...(stylePreset===s?css.chipActive:{})}}>
                        {s}
                      </button>
                    ))}
                  </div>
                </Section>

                <Section title="Colors">
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                    <div>
                      <label style={css.label}>Text Color</label>
                      <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                        <input type="color" value={textColor} onChange={e=>setTextColor(e.target.value)}
                          style={{ width:36, height:32, borderRadius:6, border:`1px solid ${COLORS.border}`,
                            background:"none", cursor:"pointer", padding:2 }}/>
                        <code style={{ fontSize:11, color:COLORS.textMuted }}>{textColor}</code>
                      </div>
                    </div>
                    <div>
                      <label style={css.label}>Accent Color</label>
                      <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                        <input type="color" value={accentColor} onChange={e=>setAccentColor(e.target.value)}
                          style={{ width:36, height:32, borderRadius:6, border:`1px solid ${COLORS.border}`,
                            background:"none", cursor:"pointer", padding:2 }}/>
                        <code style={{ fontSize:11, color:COLORS.textMuted }}>{accentColor}</code>
                      </div>
                    </div>
                  </div>
                </Section>

                <Section title="Adjustments">
                  {[
                    { label:`Brightness — ${brightness}%`, val:brightness, set:setBrightness, min:40, max:160 },
                    { label:`Saturation — ${saturation}%`, val:saturation, set:setSaturation, min:0, max:200 },
                  ].map(({label,val,set,min,max}) => (
                    <div key={label} style={{ marginBottom:14 }}>
                      <label style={css.label}>{label}</label>
                      <input type="range" min={min} max={max} value={val}
                        onChange={e=>set(Number(e.target.value))} style={{ width:"100%" }}/>
                    </div>
                  ))}
                  <label style={{ ...css.label, display:"flex", alignItems:"center", gap:8, cursor:"pointer" }}>
                    <input type="checkbox" checked={shadow} onChange={e=>setShadow(e.target.checked)}/>
                    Drop shadow on text
                  </label>
                </Section>
              </>
            )}

            {/* BRAND KIT TAB */}
            {tab === "brand" && (
              <>
                <Section title="Brand Colors">
                  <div style={{ display:"flex", gap:8, marginBottom:10 }}>
                    {brandColors.map((c,i) => (
                      <div key={i} onClick={()=>applyBrandColor(c)}
                        style={{ width:36, height:36, borderRadius:8, background:c, cursor:"pointer",
                          border:`2px solid ${accentColor===c?"white":COLORS.border}`,
                          transition:"transform 0.1s", transform:accentColor===c?"scale(1.1)":"scale(1)" }}
                        title={`Apply ${c}`}/>
                    ))}
                    <input type="color" defaultValue="#ffffff"
                      onChange={e=>setBrandColors(prev=>[...prev.slice(0,3),e.target.value])}
                      style={{ width:36, height:36, borderRadius:8, border:`1px dashed ${COLORS.border}`,
                        background:"none", cursor:"pointer", padding:2 }}/>
                  </div>
                  <p style={{ fontSize:12, color:COLORS.textMuted }}>Click a swatch to apply it as your accent color.</p>
                </Section>

                <Section title="Typography">
                  <label style={css.label}>Display Font</label>
                  <select value={brandFont} onChange={e=>setBrandFont(e.target.value)}
                    style={{...css.input, cursor:"pointer"}}>
                    {["Space Grotesk","DM Sans","Bebas Neue","Roboto Condensed","Oswald","Playfair Display"].map(f=>(
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </Section>

                <Section title="Logo Slot">
                  <div style={{ border:`1.5px dashed ${COLORS.border}`, borderRadius:10,
                    padding:"20px 16px", textAlign:"center", cursor:"pointer",
                    color:COLORS.textMuted, fontSize:13 }}>
                    + Upload Logo (PNG/SVG)
                    <div style={{ fontSize:11, marginTop:4, color:COLORS.textDim }}>
                      Will appear top-right of canvas
                    </div>
                  </div>
                </Section>
              </>
            )}

            {/* AI TAB */}
            {tab === "ai" && (
              <>
                <Section title="AI Title Generator">
                  <label style={css.label}>Describe your video topic</label>
                  <textarea style={{...css.input,...css.textarea}} value={aiPrompt}
                    onChange={e=>setAiPrompt(e.target.value)}
                    placeholder="e.g. '10 React performance tips for senior devs'"/>
                  <button onClick={handleGenerate} disabled={aiLoading || !aiPrompt.trim()}
                    style={{...css.btn,...css.btnPrimary, marginTop:10, width:"100%",
                      opacity:aiLoading?0.7:1 }}>
                    {aiLoading ? "✦ Generating..." : "✦ Generate Titles"}
                  </button>
                  {aiError && (
                    <div style={{ marginTop:10, fontSize:12, color:COLORS.danger,
                      background:"rgba(248,113,113,0.1)", borderRadius:8, padding:"8px 12px" }}>
                      {aiError}
                    </div>
                  )}
                </Section>

                {aiSuggestions.length > 0 && (
                  <Section title="Suggestions — click to apply">
                    {aiSuggestions.map((s,i) => (
                      <div key={i} onClick={()=>{ setTitle(s.title); setSubtitle(s.subtitle||""); }}
                        style={{ padding:"10px 12px", borderRadius:8, border:`1px solid ${COLORS.border}`,
                          marginBottom:8, cursor:"pointer", transition:"all 0.15s",
                          background:"transparent" }}
                        onMouseEnter={e=>e.currentTarget.style.background=COLORS.surfaceHover}
                        onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                        <div style={{ fontSize:11, color:COLORS.accent, fontWeight:700,
                          marginBottom:4, letterSpacing:"0.08em" }}>{s.subtitle}</div>
                        <div style={{ fontSize:13, fontWeight:600 }}>{s.title}</div>
                      </div>
                    ))}
                  </Section>
                )}

                <div style={css.divider}/>
                <Section title="Style Guidance">
                  <p style={{ fontSize:12, color:COLORS.textMuted, lineHeight:1.6 }}>
                    Active preset: <strong style={{color:COLORS.text}}>{stylePreset}</strong>
                    <br/>The AI will factor your style when generating copy suggestions.
                  </p>
                </Section>
              </>
            )}
          </div>
        </div>

        {/* Canvas */}
        <div style={css.main}>
          <div style={css.canvasArea}>
            <div id="thumb-canvas-export" style={{ width:"100%", maxWidth:640 }}>
              <ThumbnailCanvas {...{title,subtitle,template,textColor,accentColor,brightness,saturation,shadow}}/>
            </div>
          </div>

          {/* Preview bar */}
          <div style={{ padding:"12px 24px", borderTop:`1px solid ${COLORS.border}`,
            display:"flex", gap:16, alignItems:"center", background:COLORS.surface }}>
            <span style={{ fontSize:12, color:COLORS.textMuted }}>Preview:</span>
            {[
              { label:"Full", scale:1.0 },
              { label:"Suggested", scale:0.6 },
              { label:"Search", scale:0.35 },
            ].map(p => (
              <div key={p.label} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:6 }}>
                <div style={{ width:Math.round(180*p.scale), aspectRatio:"16/9",
                  background:template?.bg||COLORS.surface, borderRadius:Math.round(4*p.scale),
                  overflow:"hidden", display:"flex", alignItems:"flex-end",
                  padding:`${Math.round(4*p.scale)}px ${Math.round(6*p.scale)}px`,
                  boxShadow:"0 2px 8px rgba(0,0,0,0.4)" }}>
                  <div style={{ fontSize:Math.round(9*p.scale), fontFamily:FONTS.display, fontWeight:800,
                    color:textColor, lineHeight:1.1, textShadow:"0 1px 3px rgba(0,0,0,0.6)" }}>
                    {title}
                  </div>
                </div>
                <span style={{ fontSize:10, color:COLORS.textDim }}>{p.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Panel */}
        <div style={css.rightPanel}>
          <Section title="Accessibility">
            <div style={css.statRow}>
              <span style={{ color:COLORS.textMuted }}>Contrast ratio</span>
              <strong>{contrast}:1</strong>
            </div>
            <div style={css.statRow}>
              <span style={{ color:COLORS.textMuted }}>WCAG AA</span>
              <span style={wcagAA ? css.pillGreen : css.pillRed}>{wcagAA?"Pass":"Fail"}</span>
            </div>
            <div style={css.statRow}>
              <span style={{ color:COLORS.textMuted }}>WCAG AAA</span>
              <span style={wcagAAA ? css.pillGreen : css.pillWarn}>{wcagAAA?"Pass":"Near"}</span>
            </div>
            {!wcagAA && (
              <div style={{ marginTop:10, fontSize:12, color:COLORS.warning,
                background:"rgba(251,146,60,0.1)", borderRadius:8, padding:"8px 10px", lineHeight:1.5 }}>
                ⚠ Text contrast too low. Try a lighter text color or darker background.
              </div>
            )}
          </Section>

          <div style={css.divider}/>

          <Section title="Canvas Info">
            {[
              ["Dimensions", `${aspectRatio.w} × ${aspectRatio.h}px`],
              ["Format", aspectRatio.label],
              ["Template", template?.name],
              ["Style", stylePreset],
            ].map(([k,v]) => (
              <div key={k} style={css.statRow}>
                <span style={{ color:COLORS.textMuted, fontSize:12 }}>{k}</span>
                <span style={{ fontSize:12, fontWeight:500 }}>{v}</span>
              </div>
            ))}
          </Section>

          <div style={css.divider}/>

          <Section title="Export">
            {[
              { label:"PNG — High Res", desc:"1280×720 · lossless", icon:"🖼" },
              { label:"JPEG — Optimised", desc:"90% quality · <200KB", icon:"📷" },
              { label:"With SEO Meta", desc:"Alt text + filename", icon:"🏷" },
            ].map(opt => (
              <button key={opt.label} onClick={downloadCanvas}
                style={{...css.btn, width:"100%", justifyContent:"flex-start",
                  marginBottom:8, textAlign:"left", padding:"10px 12px" }}>
                <span style={{ fontSize:16 }}>{opt.icon}</span>
                <div>
                  <div style={{ fontSize:12, fontWeight:600 }}>{opt.label}</div>
                  <div style={{ fontSize:11, color:COLORS.textMuted }}>{opt.desc}</div>
                </div>
              </button>
            ))}
          </Section>

          <div style={css.divider}/>

          <Section title="SEO Metadata">
            <label style={css.label}>Alt Text</label>
            <textarea style={{...css.input,...css.textarea, minHeight:56, fontSize:12}}
              defaultValue={`YouTube thumbnail for: "${title.slice(0,50)}"`}/>
            <label style={{ ...css.label, marginTop:8 }}>Filename</label>
            <input style={{...css.input, fontSize:12}}
              defaultValue={title.toLowerCase().replace(/[^a-z0-9]+/g,"-").slice(0,40)+".png"}/>
          </Section>
        </div>
      </div>
    </div>
  );
}
