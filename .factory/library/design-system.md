# Design System

Factory brand-aligned design system for the Droid Learning Center.

---

## Colors

### Accent (Orange)
- `--accent-100: #EF6F2E` — Primary accent: CTAs, active states, links, highlights
- `--accent-200: #EE6018` — Secondary accent: text links, progress indicators
- `--accent-300: #D15010` — Deep accent: badges, gradient endpoints

### Dark Base
- `--dark-base-primary: #020202` — Page background (near-black)
- `--dark-base-secondary: #101010` — Card/surface backgrounds

### Light Base
- `--light-base-primary: #EEEEEE` — Primary CTA text on light buttons
- `--light-base-secondary: #FAFAFA` — Primary CTA button fill

### Neutral Scale (Warm Grays — NOT blue-gray)
- `--neutral-100: #D6D3D2` — Primary text
- `--neutral-200: #CCC9C7` — Secondary text
- `--neutral-300: #B8B3B0` — Tertiary text, hover states
- `--neutral-400: #A49D9A` — Muted text
- `--neutral-500: #8A8380` — Subdued text, descriptions
- `--neutral-600: #5C5855` — Very muted
- `--neutral-700: #4D4947` — Borders, subtle elements
- `--neutral-800: #3D3A39` — Card borders, dividers
- `--neutral-900: #2E2C2B` — Deep surfaces
- `--neutral-1000: #1F1D1C` — Deepest surfaces

### Semantic Colors
- Success/Correct: `#22C55E` (green-500)
- Error/Incorrect: `#EF4444` (red-500)
- Info: `#3B82F6` (blue-500)
- Warning: `#F59E0B` (amber-500)
- Try: `#EF6F2E` (accent orange)

## Typography
- **Body text**: Geist (sans-serif), 15-16px, weight 400
- **Headings**: Geist Mono, semibold (600), tight letter-spacing (-0.025em)
- **Navigation/Labels**: Geist Mono, 12-14px, uppercase, letter-spacing -0.015rem
- **Code**: Geist Mono, 14px
- **Line height**: Body 1.6, Headings 1.2

## Patterns
- **Dark-first**: Design for dark mode, `<html class="dark">`
- **Dashed borders**: Prefer `border-dashed` for card outlines (Factory signature)
- **Card depth**: Cards use `dark-base-secondary` bg against `dark-base-primary` page bg
- **Selection**: `::selection { background: accent-100; color: dark-base-primary }`
- **Border radius**: `rounded-sm` buttons, `rounded-md` cards, `rounded-lg` code blocks
- **Transitions**: 150ms for colors, 200ms for transforms

## Layout
- **Max width**: Content area ~1200px
- **Sidebar**: ~280px fixed on desktop, overlay on mobile
- **Spacing**: 4px base (multiples: 8, 12, 16, 24, 32, 48, 64)
- **Responsive breakpoints**: Mobile ≤640px, Tablet 641-1024px, Desktop ≥1025px
