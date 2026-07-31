# WorkLens V2 — Premium AI-First Redesign

## 🎨 Design Philosophy

WorkLens V2 is a complete visual and UX overhaul inspired by modern SaaS interfaces:
- **Dropify** — Smooth, spacious layouts with premium feel
- **Linear** — Clean, focused task management aesthetics
- **Stripe Dashboard** — Data clarity and visual hierarchy
- **Arc Browser** — Modern UI patterns and micro-interactions
- **Apple Human Interface** — Subtle shadows, rounded corners, attention to detail

## 🎯 Key Features

### 1. **Large AI Hero Card**
   - Today's Earnings, Net Earnings, Fairness Score with animated counters
   - Real-time AI recommendations based on delivery patterns
   - Quick Actions: Upload Screenshot / Ask AI
   - Gradient background with glassmorphism effects

### 2. **Premium Layout**
   - **Left Sidebar** (240px → 68px collapsed)
     - Active AI status badge
     - Smooth collapse animation
     - Upgrade to Pro CTA
     - User profile footer with online status
   - **Top Navigation**
     - Breadcrumb navigation
     - AI hints for current page
     - Search (⌘K) + Notifications
   - **Main Content** (fluid, scrollable)
   - **Right Utility Panel** (280px, AI Intelligence)
     - Weekly Summary
     - AI Suggestions
     - Safety Alerts
     - Weekly Goal progress

### 3. **Interactive Bengaluru Map**
   - Built with React Leaflet
   - Displays:
     - ✅ Completed trips (green markers)
     - ⚠️ Underpaid trips (red markers)
     - 📍 Current location (blue pulsing marker)
     - 🛣️ Route polylines (dashed blue lines)
   - Hover tooltips with earnings/shortfall data
   - Legend overlay + stats overlay

### 4. **Two Premium Charts**
   - **Weekly Earnings** (Area chart)
     - Gross vs Net earnings
     - Soft gradients, smooth curves
     - Custom tooltip with INR formatting
   - **Platform Distribution** (Donut chart)
     - Color-coded by platform (Swiggy, Zomato, Uber, Ola, Rapido)
     - Hover shows avg fare per job

### 5. **Recent Jobs Table**
   - Beautiful card-based table with hover states
   - Platform filter chips (All / Swiggy / Zomato / Uber / Ola / Rapido)
   - Status badges (Completed / Active / Cancelled)
   - Fairness score dots
   - Peak slot pills (Morning / Lunch / Evening / Night / Off-peak)
   - Underpaid rows highlighted in danger color
   - Pagination with smooth animations

### 6. **Mini KPI Cards**
   - 8 key metrics with animated counters
   - Hover lift effect
   - Color-coded icons
   - Week-over-week % change indicators

### 7. **AI Insights Panel** (Right sidebar)
   - Weekly Summary with trip count, hours, avg ₹/km
   - AI Suggestions (3 contextual recommendations)
   - Safety Alerts with severity badges
   - Weekly Goal progress bar with animated fill

## 🎨 Color Palette

```css
Primary:         #1F2C8B  (Deep Navy)
Secondary:       #2E5BFF  (Electric Blue)
Accent:          #26B8FF  (Bright Cyan)
Background:      #F7F9FC  (Off-white)
Dark Background: #081221  (Near-black)
Success:         #3DD598  (Mint Green)
Danger:          #FF5B6E  (Coral Red)
Warning:         #FFB547  (Amber)
```

## 🎬 Animations

All powered by **Framer Motion**:
- ✨ Staggered card entrance (0.07s delay)
- 🔢 Animated counters (spring physics)
- 🎪 Hover lift on cards (-3px to -4px translateY)
- 💫 Button glow on hover (soft box-shadow)
- 📊 Chart data entry animations (800ms duration)
- 🎯 Progress bar fills with easeOut
- 🌊 Smooth sidebar collapse (240ms cubic-bezier)
- 🔴 Pulsing status indicators

## 📐 Border Radius System

```css
Standard cards:  20px (rounded-2xl)
Hero cards:      24px (rounded-3xl)
Buttons:         12px (rounded-xl)
Mini elements:   8px (rounded-lg)
Pills/Badges:    9999px (rounded-full)
```

## 🌟 Shadow Hierarchy

```css
xs:         Subtle elevation (buttons, small cards)
card:       Default card shadow
card-hover: Elevated hover state
modal:      Deep modal shadows
nav:        Sidebar shadow (right edge only)
glow-blue:  Button glow effect
```

## 🚀 Performance

- ✅ Built successfully with Vite
- ⚡ Lazy-loaded Leaflet CSS
- 📦 Bundle size: ~1.1MB (includes Recharts + Leaflet + Framer Motion)
- 🎯 All animations use GPU-accelerated properties (transform, opacity)

## 📂 File Structure

```
src/
├── layouts/
│   ├── AppLayoutV2.tsx     ← New premium layout wrapper
│   ├── SidebarV2.tsx       ← Redesigned sidebar with AI badge
│   └── TopbarV2.tsx        ← New topbar with breadcrumbs
├── pages/
│   └── DashboardV2.tsx     ← Main premium dashboard (650+ lines)
└── components/
    └── BengaluruMap.tsx    ← Interactive Leaflet map component

App.tsx                     ← Routes to V2 by default, V1 at /v1
```

## 🔄 Migration

The original dashboard is **preserved** at `/v1`:
- Old layout: `AppLayout.tsx`, `Sidebar.tsx`, `Topbar.tsx`
- Old dashboard: `Dashboard.tsx`

New V2 is now the **default route** (`/`).

## 🎯 Routes

```
/           → DashboardV2 (Premium AI-first design)
/upload     → UploadJob
/fairness   → FairnessAnalysis
/assistant  → AIAssistant
/insights   → WeeklyInsights
/complaints → ComplaintGenerator
/safety     → Safety
/savings    → SavingsPlanner

/v1         → Dashboard (Original design, preserved)
```

## 🧪 Development

```bash
npm run dev     # Start dev server
npm run build   # Production build
npm run preview # Preview production build
```

## 🎨 Design Principles Used

1. **Premium feel** — Generous spacing, soft shadows, subtle animations
2. **AI-first** — AI insights front and center, not buried in submenus
3. **Storytelling over stats** — Hero card tells a narrative, not just numbers
4. **Scannable hierarchy** — Clear visual weight on important metrics
5. **Minimal gradients** — Used sparingly for emphasis (hero card, buttons)
6. **Consistent rounding** — 20-24px for cards, creates cohesive look
7. **Micro-interactions** — Every hover, click has feedback
8. **Responsive** — Mobile sidebar, collapsible right panel (XL+)

## ✨ Premium Touches

- Glassmorphism on AI status badges
- Animated counters that spring into place
- Live status pulse animations
- Soft glows on primary actions
- Smooth page transitions
- Color-coded platform chips
- Contextual AI recommendations
- Real-time fairness scoring

## 🏆 Result

A dashboard that looks like a **funded AI startup**, not a generic admin panel.
Clean, spacious, luxurious, and intelligent.

---

**Built with:** React 19 · TypeScript 6 · Vite 8 · Framer Motion 12 · Recharts 3 · React Leaflet 4 · Tailwind CSS 3
