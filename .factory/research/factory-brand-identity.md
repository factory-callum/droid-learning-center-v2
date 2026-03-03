# Factory Brand Identity Guide

> Extracted from factory.ai and docs.factory.ai on 2026-03-03

---

## 🎨 Color Palette

### Primary Accent Colors (Orange)
| Name | Hex | Usage |
|------|-----|-------|
| Accent 100 (Primary) | `#EF6F2E` | Primary accent, hover states, active nav links, CTA highlights |
| Accent 200 | `#EE6018` | Secondary accent, text links, progress indicators |
| Accent 300 (Deep) | `#D15010` | Deep accent, badge icons, gradient endpoints, active indicators |

### Base Colors
| Name | Hex | Usage |
|------|-----|-------|
| Dark Base Primary | `#020202` | Dark mode background, near-black |
| Dark Base Secondary | `#101010` | Dark mode card/surface backgrounds |
| Light Base Primary | `#EEEEEE` | Light mode text, light foreground |
| Light Base Secondary | `#FAFAFA` | Button fills (light variant), near-white surfaces |

### Neutral Scale (Dark Mode Default — inverts in Light Mode)
| Token | Hex | Usage |
|-------|-----|-------|
| Neutral 100 | `#D6D3D2` | Lightest neutral, primary text on dark |
| Neutral 200 | `#CCC9C7` | Secondary text on dark |
| Neutral 300 | `#B8B3B0` | Tertiary text, hover states |
| Neutral 400 | `#A49D9A` | Muted text, nav items |
| Neutral 500 | `#8A8380` | Subdued text, descriptions |
| Neutral 600 | `#5C5855` | Body text (light mode), muted dark |
| Neutral 700 | `#4D4947` | Borders (dark mode), subtle elements |
| Neutral 800 | `#3D3A39` | Card borders, dividers |
| Neutral 900 | `#2E2C2B` | Deep surfaces |
| Neutral 1000 | `#1F1D1C` | Deepest background surfaces |

### Documentation Site Colors
| Name | Hex | Usage |
|------|-----|-------|
| Docs Accent | `#F27B2F` | Active sidebar links, TOC active, card icons, hyperlinks |
| Docs Accent Hover | `#FF9C6E` | Link hover in dark mode |
| Docs Background (Light) | `#FFFFFF` | Light mode background |
| Docs Background (Dark) | `#0E0E10` | Dark mode background |
| Docs Text (Light) | `#5C5855` | Prose text in light mode |
| Docs Text (Dark) | `#D1D1D1` | Prose text in dark mode |

### Utility Colors (from Tailwind theme)
| Name | Hex Approx | Usage |
|------|-----------|-------|
| Black | `#000000` | Pure black |
| White | `#FFFFFF` | Pure white |
| Orange 500 | `~#E07020` | Navigation hover (oklch-based) |

---

## 🔤 Typography

### Font Families
| Role | Font Family | Fallback | CSS Variable |
|------|------------|----------|--------------|
| **Sans-serif (Body)** | Geist | Arial (adjusted) | `--font-geist-sans` |
| **Monospace (UI/Nav/Headings)** | Geist Mono | Arial (adjusted) | `--font-geist-mono` |

### Font Usage Patterns
- **Navigation text**: Geist Mono, 12px, uppercase, tight letter-spacing (`-0.015rem`)
- **Section labels**: Geist Mono, 16–18px, uppercase, tight letter-spacing (`-0.02rem`)
- **Body descriptions**: Geist Mono, 14–16px, normal case, line-height 120%
- **Headings (h1-h6 on docs)**: Geist Mono, semibold
- **Body prose (docs)**: 15px, Geist
- **Code blocks**: Geist Mono

### Font Weight Scale
| Weight | Value | Usage |
|--------|-------|-------|
| Normal | 400 | Body text, navigation |
| Medium | 500 | TOC active items |
| Semibold | 600 | Headings |
| Bold | 700 | Emphasis |

### Letter Spacing
- Tight tracking for headings: `-0.025em`
- Navigation/labels: `-0.015rem` to `-0.02rem`
- Normal body: `0em`

---

## 🎭 Design Patterns

### Theme System
- **Dark-first design**: Default is dark mode; light mode inverts the neutral scale
- **CSS custom properties**: Full semantic token system using CSS variables
- **Automatic inversion**: Neutral scale flips (neutral-100 ↔ neutral-1000) between themes

### Gradients
- **Progress bar gradient**: `linear-gradient(90deg, transparent 0%, accent-300 50%, accent-300 65%, transparent 100%)`
- **Button hover pattern**: 45° diagonal hatching pattern using `repeating-linear-gradient(45deg, transparent 0px, transparent 2px, var(--lines-color) 2px, var(--lines-color) 3px, transparent 3px, transparent 5px)`
- **Background texture**: Diagonal line pattern at `bg-[url("/assets/bg-lines.png")]` with `mix-blend-difference`

### Borders & Cards
- **Border style**: Predominantly `border-dashed` for card outlines
- **Border colors**: `neutral-800` (default), `neutral-700` (subtle), `neutral-500` (emphasized)
- **Border radius**: `rounded-sm` for buttons, `rounded-lg` for code blocks, `rounded-md` for cards, `rounded-2xl` for larger cards
- **Card background**: `dark-base-secondary` (#101010) with `dark-base-primary` borders

### Buttons
- **Primary CTA** (e.g., "Start building"): `bg-light-base-secondary` (#FAFAFA) with dark text, inverts on hover
- **Secondary CTA** (e.g., "Contact Sales"): `bg-base-1000` (#1F1D1C) with light text
- **Hover effect**: Unique diagonal hatching animation overlay (`slidePattern` animation)
- **Focus visible**: 1px outline with `light-base-secondary` color, 2px offset

### Text Selection
- **Selection background**: `accent-100` (#EF6F2E)
- **Selection text**: `dark-base-primary` (#020202)

### Transitions
- Standard duration: `150ms` for colors, `200ms` for transforms
- Easing: Default CSS easing

---

## 📐 Layout & Spacing

- **Max width**: 1920px
- **Grid**: 4-column mobile, 12-column desktop
- **Horizontal padding**: 16px mobile, 36px desktop (px-4 / lg:px-9)
- **Gap**: 16px mobile, 24px desktop (gap-x-4 / lg:gap-x-6)
- **Spacing scale**: Based on 0.25rem (4px) increments

---

## 🎯 Recommendations for Learning Center

### Color Application
1. **Background**: Use `#020202` (dark) or `#FFFFFF` (light) as the primary background
2. **Surface/Card**: Use `#101010` (dark) or `#F8F8F8`/`#FAFAFA` (light) for cards
3. **Primary accent**: `#EF6F2E` for CTAs, active states, links, and highlights
4. **Deep accent**: `#D15010` for progress bars, badges, important indicators
5. **Text hierarchy**: Use the neutral scale — `#D6D3D2` primary, `#A49D9A` secondary, `#8A8380` muted (dark mode)
6. **Borders**: `#3D3A39` (dark) for subtle borders, `#4D4947` for card borders

### Typography Application
1. **Use Geist as the primary sans-serif font** for body text
2. **Use Geist Mono for headings, navigation, labels, and UI elements** — this is a signature Factory pattern
3. **Uppercase + monospace** for section labels and navigation
4. **Tight letter-spacing** (`-0.015rem` to `-0.025em`) for a technical, precise feel

### Visual Identity
1. **Dark-first**: Design primarily for dark mode, then adapt for light
2. **Warm neutrals**: Factory's neutral palette has warm undertones (brownish grays, not blue-grays)
3. **Orange accent**: The orange (#EF6F2E) is the hero brand color — use it sparingly for maximum impact
4. **Hatching pattern**: The distinctive 45° diagonal line hover animation is a unique brand element
5. **Monospace aesthetic**: Heavy use of monospace typography gives a technical, developer-focused feel
6. **Minimal, high-contrast**: Clean design with strong contrast between background and text
7. **Dashed borders**: Prefer dashed border styling for cards (distinctive brand element)

### CSS Quick Reference
```css
:root {
  /* Accent */
  --accent-100: #EF6F2E;
  --accent-200: #EE6018;
  --accent-300: #D15010;
  
  /* Dark theme base */
  --dark-base-primary: #020202;
  --dark-base-secondary: #101010;
  
  /* Light theme base */
  --light-base-primary: #EEEEEE;
  --light-base-secondary: #FAFAFA;
  
  /* Neutral scale */
  --neutral-100: #D6D3D2;
  --neutral-200: #CCC9C7;
  --neutral-300: #B8B3B0;
  --neutral-400: #A49D9A;
  --neutral-500: #8A8380;
  --neutral-600: #5C5855;
  --neutral-700: #4D4947;
  --neutral-800: #3D3A39;
  --neutral-900: #2E2C2B;
  --neutral-1000: #1F1D1C;
  
  /* Fonts */
  --font-sans: 'Geist', system-ui, sans-serif;
  --font-mono: 'Geist Mono', monospace;
}
```
