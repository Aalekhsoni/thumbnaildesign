# AI Thumbnail Studio — Full Plan & Implementation Guide

## Confirmed Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | React 18 + TypeScript + Vite | Fast HMR, broad ecosystem, TS safety |
| Canvas Engine | **Fabric.js 6** | Best-in-class drag-and-drop, text editing, object model |
| State | **Zustand** (+ immer middleware) | Simpler than Redux, perfect for canvas state |
| Persistence | **IndexedDB** via idb-keyval | Stores large canvas JSONs; localStorage for settings |
| AI — Text | **Anthropic Claude API** (claude-sonnet-4) | Title generation, style suggestions |
| AI — Image | **OpenAI DALL-E 3 / Replicate Flux** | Background generation from prompt |
| Styling | **CSS-in-JS (inline styles + css vars)** | Zero-config, co-located, TypeScript-safe |
| Accessibility | **color.js contrast-ratio** | WCAG 2.1 AA/AAA checking |
| Export | **html2canvas + FileSaver.js** | High-res PNG/JPEG with metadata |
| Hosting | **Vercel** (or Netlify) | Zero-config, edge functions for API proxy |


---

## Phased MVP Plan

### Phase 1 — Core MVP (Week 1–2)
**Goal**: A creator can make and export a polished thumbnail in < 5 minutes.

- [ ] Vite + React + TS scaffold
- [ ] ThumbnailCanvas with Fabric.js (1280×720 base)
- [ ] Template gallery (8 presets)
- [ ] Text overlay editing (title + subtitle)
- [ ] Color/accent picker
- [ ] Brightness / saturation sliders
- [ ] Export as PNG (html2canvas)
- [ ] LocalStorage auto-save

### Phase 2 — AI Integration (Week 3–4)
**Goal**: Claude generates copy, image AI generates backgrounds.

- [ ] AIComposer: Claude-powered title suggestions
- [ ] Style preset → prompt modifier mapping
- [ ] Image generation (DALL-E 3 / Flux) for backgrounds
- [ ] Prompt history sidebar
- [ ] API key management (env vars / Vercel edge)

### Phase 3 — Professional Tooling (Week 5–6)
**Goal**: Brand consistency and team features.

- [ ] BrandKit: logo upload, color palette presets, font presets
- [ ] Drag-and-drop layer editor (Fabric.js object tree)
- [ ] ImageTools: crop, contrast, saturation, drop shadows
- [ ] Undo/redo stack (immer patches)
- [ ] IndexedDB draft persistence

### Phase 4 — Polish & Distribution (Week 7–8)
**Goal**: Ship-ready, accessible, SEO-aware.

- [ ] WCAG AA/AAA contrast checker
- [ ] Preview modes (full, suggested, search result)
- [ ] Export: high-res PNG/JPEG with SEO metadata
- [ ] Responsive sizing previews (YouTube layouts)
- [ ] Vercel deployment + API proxy


---

## Project Scaffolding

```bash
# 1. Create project
pnpm create vite@latest thumb-studio --template react-ts
cd thumb-studio

# 2. Core deps
pnpm add fabric zustand immer idb-keyval
pnpm add @anthropic-ai/sdk openai
pnpm add html2canvas file-saver color
pnpm add @dnd-kit/core @dnd-kit/sortable

# 3. Dev deps
pnpm add -D @types/fabric @types/file-saver

# 4. Start
pnpm dev
```

### Directory Structure

```
src/
├── components/
│   ├── ThumbnailCanvas/      # Fabric.js canvas wrapper
│   │   ├── ThumbnailCanvas.tsx
│   │   ├── useCanvasEngine.ts
│   │   └── canvasHelpers.ts
│   ├── AIComposer/           # Prompt + AI suggestion UI
│   │   ├── AIComposer.tsx
│   │   └── useAISuggestions.ts
│   ├── PromptEditor/         # Title, subtitle, style inputs
│   ├── TemplateGallery/      # Template grid + DnD
│   ├── BrandKit/             # Logos, palette, fonts
│   ├── ImageTools/           # Crop, adjust, shadow
│   ├── PreviewPanel/         # Multi-size previews
│   ├── ExportPanel/          # Export + SEO metadata
│   └── AccessibilityBar/     # WCAG contrast checker
├── store/
│   ├── canvasStore.ts        # Zustand store
│   ├── brandStore.ts
│   └── historyMiddleware.ts  # Undo/redo with immer
├── services/
│   ├── claude.ts             # Claude API client
│   ├── imageGen.ts           # DALL-E / Flux client
│   ├── export.ts             # html2canvas pipeline
│   └── accessibility.ts     # WCAG checker
├── data/
│   ├── templates.ts          # Template definitions
│   └── stylePresets.ts       # Style → prompt mappings
└── types/
    └── canvas.ts             # Shared TypeScript types
```


---

## Core TypeScript Data Shapes

```typescript
// types/canvas.ts

export interface ThumbnailState {
  id: string;
  title: string;
  subtitle: string;
  templateId: string | null;
  textColor: string;       // hex
  accentColor: string;     // hex
  bgGradient: string;      // CSS gradient or image URL
  brightness: number;      // 40–160, default 100
  saturation: number;      // 0–200, default 110
  shadowEnabled: boolean;
  logoUrl: string | null;
  aspectRatio: AspectRatio;
  fabricJson: string;      // Fabric.js canvas.toJSON() output
  createdAt: number;
  updatedAt: number;
}

export interface AspectRatio {
  label: string;           // "YouTube" | "Shorts" | "Square"
  width: number;
  height: number;
}

export interface Template {
  id: string;
  name: string;
  bg: string;              // CSS gradient
  titleColor: string;
  accentColor: string;
  fabricJson?: string;     // Optional pre-built Fabric canvas
  tags: string[];
}

export interface BrandKit {
  colors: string[];        // Array of hex values
  fontDisplay: string;     // Font family for titles
  fontBody: string;
  logoUrl: string | null;
  name: string;
}

export interface AITitleSuggestion {
  title: string;
  subtitle: string;
  style: string;
}

export interface ExportOptions {
  format: "png" | "jpeg";
  scale: number;           // 1 = 1280×720, 2 = 2560×1440
  quality: number;         // JPEG quality 0–1
  seo: {
    altText: string;
    filename: string;
    title: string;
    description: string;
  };
}
```


---

## API Contracts

### Claude — Title Generation

**Request:**
```typescript
// services/claude.ts
export async function generateTitles(params: {
  topic: string;
  style: string;     // "Bold" | "Minimal" | etc.
  count?: number;
}): Promise<AITitleSuggestion[]>
```

**Prompt template:**
```
You are a YouTube thumbnail copywriter optimising for click-through rate.
Topic: "${topic}"
Style: ${style}
Generate exactly ${count} punchy thumbnail titles (max 8 words each).
Each needs a 2-3 word subtitle label in ALL CAPS.
Respond ONLY as JSON: [{"title":"...","subtitle":"..."}]
```

**Response shape:**
```json
[
  { "title": "10 React Tricks That Changed My Life", "subtitle": "PRO TIPS" },
  { "title": "Why 90% of React Devs Miss This", "subtitle": "MUST KNOW" }
]
```

---

### Image Generation — Background

**Request:**
```typescript
// services/imageGen.ts
export async function generateBackground(params: {
  prompt: string;
  style: string;
  width: number;
  height: number;
}): Promise<string>  // returns data URL
```

**OpenAI DALL-E 3 call:**
```typescript
const response = await openai.images.generate({
  model: "dall-e-3",
  prompt: `YouTube thumbnail background, ${style} style, ${prompt}. 
           Cinematic, high contrast, no text, no people.
           Dark atmospheric lighting. Professional.`,
  size: "1792x1024",
  quality: "hd",
  n: 1,
});
return response.data[0].url;
```

---

### Export Pipeline

```typescript
// services/export.ts
export async function exportThumbnail(
  canvasEl: HTMLElement,
  options: ExportOptions
): Promise<void> {

  // 1. Capture at 2× for retina
  const canvas = await html2canvas(canvasEl, {
    scale: options.scale,
    useCORS: true,
    allowTaint: false,
  });

  // 2. Convert to blob
  const blob = await new Promise<Blob>((resolve) => {
    canvas.toBlob(
      (b) => resolve(b!),
      options.format === "jpeg" ? "image/jpeg" : "image/png",
      options.quality
    );
  });

  // 3. Inject EXIF/metadata via exifr (optional)
  // For alt text: embed in filename and a sidecar .json

  // 4. Save
  saveAs(blob, options.seo.filename);

  // 5. Emit sidecar SEO JSON
  const meta = JSON.stringify(options.seo, null, 2);
  const metaBlob = new Blob([meta], { type: "application/json" });
  saveAs(metaBlob, options.seo.filename.replace(/\.\w+$/, "-seo.json"));
}
```


---

## Zustand Store

```typescript
// store/canvasStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

interface CanvasStore {
  current: ThumbnailState;
  history: ThumbnailState[];
  historyIndex: number;
  brandKit: BrandKit;

  // Actions
  setTitle: (title: string) => void;
  setTemplate: (templateId: string) => void;
  applyBrandColor: (color: string) => void;
  undo: () => void;
  redo: () => void;
  saveDraft: () => void;
}

export const useCanvasStore = create<CanvasStore>()(
  persist(
    immer((set, get) => ({
      current: defaultThumbnailState(),
      history: [],
      historyIndex: -1,
      brandKit: defaultBrandKit(),

      setTitle: (title) => set((s) => {
        s.current.title = title;
        s.current.updatedAt = Date.now();
      }),

      setTemplate: (templateId) => set((s) => {
        const t = TEMPLATES.find(t => t.id === templateId);
        if (t) {
          s.current.templateId = templateId;
          s.current.bgGradient = t.bg;
          s.current.textColor = t.titleColor;
          s.current.accentColor = t.accentColor;
        }
      }),

      undo: () => set((s) => {
        if (s.historyIndex > 0) s.historyIndex--;
        s.current = s.history[s.historyIndex];
      }),

      redo: () => set((s) => {
        if (s.historyIndex < s.history.length - 1) s.historyIndex++;
        s.current = s.history[s.historyIndex];
      }),
    })),
    { name: "thumb-studio-state" }
  )
);
```


---

## Accessibility Checker

```typescript
// services/accessibility.ts
export function checkContrast(fg: string, bg: string) {
  const ratio = parseFloat(contrastRatio(fg, bg));
  return {
    ratio,
    wcagAA: ratio >= 4.5,
    wcagAAA: ratio >= 7.0,
    wcagAALarge: ratio >= 3.0,   // for 18pt+ text
    grade: ratio >= 7.0 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3.0 ? "AA Large" : "Fail",
    suggestion: ratio < 4.5
      ? "Increase text brightness or darken the background for better readability."
      : null,
  };
}

// Checks all text layers on canvas
export function auditCanvas(state: ThumbnailState) {
  return {
    title: checkContrast(state.textColor, extractBgColor(state.bgGradient)),
    subtitle: checkContrast(state.accentColor, extractBgColor(state.bgGradient)),
  };
}
```


---

## Deployment (Vercel)

```bash
# 1. Install Vercel CLI
pnpm add -g vercel

# 2. Create API proxy route (keeps API keys server-side)
# api/claude.ts
export const config = { runtime: "edge" };
export default async function handler(req: Request) {
  const body = await req.json();
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY!,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
  });
  return res;
}

# 3. Set env vars
vercel env add ANTHROPIC_API_KEY
vercel env add OPENAI_API_KEY

# 4. Deploy
vercel --prod
```

**vercel.json:**
```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "/api/:path*" }
  ]
}
```


---

## Run Instructions

```bash
# Development
pnpm dev                    # http://localhost:5173

# Build
pnpm build                  # Outputs to dist/

# Preview production build
pnpm preview

# Type check
pnpm tsc --noEmit

# Deploy
vercel --prod
```

**Environment variables (.env.local):**
```
VITE_ANTHROPIC_API_KEY=sk-ant-...
VITE_OPENAI_API_KEY=sk-...
```

> ⚠️ In production, route all AI calls through Vercel edge functions — never expose keys client-side.


---

## Feature Checklist

| Feature | Phase | Status |
|---|---|---|
| Prompt-based generation (styles, composition) | 2 | — |
| Dynamic text overlays + AI title suggestions | 1+2 | — |
| Template gallery + drag-and-drop editor | 1 | — |
| Brand kit (logo, colors, fonts) | 3 | — |
| Image editing (resize, crop, contrast, shadow) | 3 | — |
| Preview modes (device sizes, YT layouts) | 1 | — |
| Accessibility + WCAG contrast checks | 1 | — |
| Export PNG/JPEG + SEO metadata | 1+4 | — |
