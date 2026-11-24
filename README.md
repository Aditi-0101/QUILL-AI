# QUILL AI — The Enchanted Desk

> **Words captured. Intelligence applied. Stories created.**

QUILL AI is an AI-powered voice-to-writing platform designed to transform spoken thoughts into structured, publication-grade chronicles. Inspired by dark academia, magical editorial craftsmanship, and modern AI SaaS design, the platform provides a unified digital sanctum where raw vocal streams are captured and synthesized by specialized AI intelligence configurations.

---

## Current Architecture & Technology Stack

- **Framework**: Next.js `16.4.6` (App Router)
- **UI Library**: React `19.3.0`
- **Language**: TypeScript `5.x` (Strict mode)
- **Styling**: Tailwind CSS `4.3.3` (Tailwind v4 `@theme` tokens)
- **Icon Suite**: Zero-dependency Lucide-specification SVG component library (`src/components/ui/Icons.tsx`)
- **Typography Stack**:
  - Display Serif: High-contrast editorial serif (`Cinzel`, `Cormorant Garamond`, `Playfair Display`, `Georgia`, serif)
  - Interface Sans: `Plus Jakarta Sans`, `Inter`, system sans-serif
  - Monospace: `ui-monospace`, `Consolas`, `Courier New`

---

## Getting Started (Frontend Setup)

### Prerequisites
- Node.js (v18.18.0 or later recommended)
- npm or pnpm

### Installation & Local Development
```bash
# Clone the repository
git clone https://github.com/your-org/QUILL-AI.git
cd QUILL-AI/frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to view **The Enchanted Desk**.

### Linting & Type Checking
```bash
# Run ESLint validation
npm run lint

# Run TypeScript compiler checks
npx tsc --noEmit

# Run production build
npx next build --webpack
```

---

## Implemented Frontend Features (Phases 1–6)

### 1. The Enchanted Desk Application Shell
- **Collapsible Sidebar**: Desktop drawer that transitions smoothly between expanded (`240px`) and icon-rail (`68px`) modes with tooltips and a keyboard toggle shortcut (`[`).
- **Mobile Navigation Drawer**: Responsive slide-over drawer with backdrop blur and touch targets for mobile screen sizes (`< 1024px`).
- **Sticky Top Navigation**: Global search with keyboard shortcut badge (`⌘K` / `Ctrl+K`), an honest empty-state notifications popover (*"No new notifications"*), and an explicitly marked demo user profile (*"Guest Archivist — Demo Account"*).

### 2. Editorial Hero Section & Magical Quill Illustration
- **Bespoke Vector Illustration (`MagicalQuill.tsx`)**: High-fidelity SVG artwork featuring an engraved antique gold feather quill pen, glowing ink reservoir with surface ripples, rotating astrolabe celestial rings, and floating starlight particles.
- **Editorial Typography**: High-impact display serif headline (*"Welcome to a world where your words become something extraordinary"*), core tagline, and dual action CTAs (*Start Recording* & *Explore AI Modes*).

### 3. Interactive Recording Studio Widget
- **Circular Centerpiece Control**: Microphone button with distinct visual states (`idle`, `recording`, `paused`, `stopped`).
- **32-Bar Audio Waveform Visualizer**: Symmetrical harmonic curve with real-time simulated vocal amplitude oscillations.
- **Dynamic Elapsed Timer**: Synchronized session timer (`MM:SS`) with live state tracking.
- **Target Intelligence Selector**: Interactive pill row allowing users to route recordings to specific AI minds.
- **Keyboard Shortcuts**: `Space` to toggle record/pause (guarded against button/input interference), and `Escape` to discard/reset.

### 4. Six Specialized AI Modes
The platform features six distinct intelligence configurations, all operating through one central QUILL Core architecture:
1. **Rita — Interview Intelligence (`ᚱ`)**: Dialogue transcription, speaker diarization, question extraction, and journalistic articles.
2. **Hermione — Scholar Intelligence (`ᚻ`)**: Lecture notes, structured study digests, concept glossaries, and active-recall flashcards.
3. **Lockhart — Creative Writing (`ᛚ`)**: Spoken ideas transformed into novels, narrative memoirs, blog essays, and prose.
4. **Arthur — Council Intelligence (`ᚨ`)**: Meeting minutes, formal resolutions, action items, and delegated responsibilities.
5. **McGonagall — Editorial Intelligence (`ᛗ`)**: Line-editing, tone transformation, stylistic coherence, and grammar precision.
6. **Dumbledore — Knowledge Intelligence (`ᛞ`)**: Knowledge vault querying, cross-session thematic recall, and associative concept linking.

- **Exploration Drawer / Modal (`AiModeDrawer.tsx`)**: Modal drawer featuring detailed capabilities, primary use cases, before/after speech-to-chronicle comparisons, and a *"Select for Studio"* action that synchronizes with the active studio widget.

### 5. Personal Document Archive
- **Default Empty State**: High-craft dark-academia manuscript illustration for new users (*"Your Personal Archive Awaits"*).
- **Sample Chronicles (Preview) Toggle**: Optional toggle to inspect three fully formed sample documents (*Executive Council Strategy*, *Advanced Quantum Computing*, and *The Whispering Library*), each clearly flagged with `[Demo Data]`.
- **Chronicle Reading Modal**: Dual-tab viewer displaying both the final synthesized document and the raw speech transcript.
- **Export Prototype Specification**: Modal explaining future PDF/Markdown compile functionality without generating fake downloads.

---

## Prototype Limitations & Honest Boundaries

To maintain software integrity, this frontend prototype clearly delineates between implemented UI interactions and planned backend services:

1. **Audio Capture**: The waveform animations and timer represent a client-side UI simulation prototype. Hardware microphone access, audio streaming, and audio-file uploads will be connected in future milestones.
2. **AI Processing**: Mode previews and sample comparisons demonstrate template prompt architectures. Live speech-to-text (Whisper) and generative AI synthesis (Gemini API) are not yet connected to the frontend.
3. **Document Export**: The "Export" action opens an informational specification modal; real PDF/Markdown deliverable generation is pending backend compile services.
4. **Authentication & Persistence**: User sessions run in local browser preview; database storage and OAuth/JWT authentication are not yet wired.

---

## Development Roadmap

| Phase | Milestone | Focus Area | Status |
| :---: | :--- | :--- | :---: |
| **1** | **Foundation & Design Tokens** | Dark academia color palette, Tailwind v4 theme, typography cascade | Completed |
| **2** | **Core UI Primitives & Icons** | Zero-dependency Lucide SVG icon suite, Button, Badge, Tooltip | Completed |
| **3** | **Structural Shell** | Collapsible desktop sidebar, mobile drawer, top navigation with search | Completed |
| **4** | **Hero & Magical Quill** | Bespoke vector SVG quill illustration, editorial hero composition | Completed |
| **5** | **Recording Studio Widget** | 32-bar waveform, timer, state transitions, Space/Esc shortcuts | Completed |
| **6** | **AI Modes & Document Archive** | 6 intelligence cards, exploration drawers, sync, empty/demo archive | Completed |
| **7** | **Final Polish & Verification** | Accessibility audit, responsive hardening, code cleanup, docs | Completed |
| **8** | **Backend Integration** | Python & FastAPI service, WebSocket audio streaming | Planned |
| **9** | **Whisper & Gemini Core** | Live speech-to-text pipeline & specialized LLM prompt orchestration | Planned |
| **10** | **Database & Authentication** | PostgreSQL persistence, user accounts, document export (PDF/MD) | Planned |

---

## Note on Character-Inspired Mode Names

The intelligence mode names (*Rita, Hermione, Lockhart, Arthur, McGonagall, Dumbledore*) are working names inspired by literary fictional archetypes. QUILL AI is an independent project and is not affiliated with, endorsed by, or associated with the creators or rights holders of those works. Appropriate naming or licensing will be established prior to public commercial release.
