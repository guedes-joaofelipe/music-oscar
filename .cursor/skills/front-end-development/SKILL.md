---
name: front-end-development
description: Creates polished, responsive webpage dashboards with strong visual hierarchy, modern UI patterns, and accessible markup. Use when building webpages, landing pages, dashboards, admin panels, or any front-end UI from scratch or when styling existing HTML/CSS/JS.
---

# Front-End Development

Build webpages that look intentional and professional — not generic AI output.

## Before Writing Code

1. **Clarify the page type**: dashboard, landing page, detail view, or multi-page app.
2. **Identify key sections**: nav, hero/summary, data cards, tables/lists, charts, filters, footer.
3. **Choose stack from project context** — match existing tools if present; otherwise use the default stack below.
4. **Define a visual direction**: one cohesive palette, one display font + one body font, consistent spacing scale.

## Default Stack (no project framework)

Use when the repo has no established front-end setup:

| Layer | Choice | Why |
|-------|--------|-----|
| Structure | Semantic HTML5 | Accessibility and SEO |
| Styling | CSS with custom properties | No build step, easy to theme |
| Interactivity | Vanilla JS (or project framework) | Minimal dependencies |
| Icons | Lucide or inline SVG | Clean, consistent iconography |
| Fonts | Google Fonts or system stack | `Inter` + `DM Sans` or `system-ui` |

Avoid Bootstrap/Tailwind unless the project already uses them.

## Visual Design Principles

### Layout

- **Dashboard grid**: sidebar (240–280px) + main content with `max-width` on text-heavy areas.
- **Spacing scale**: 4, 8, 12, 16, 24, 32, 48, 64px — stick to multiples of 4.
- **Cards**: `border-radius: 12–16px`, subtle border or shadow, generous internal padding (20–24px).
- **Whitespace**: prefer fewer elements with more space over crowded layouts.

### Color

Define CSS variables at `:root`:

```css
:root {
  --bg: #0f1117;
  --surface: #1a1d27;
  --surface-raised: #242836;
  --border: rgba(255, 255, 255, 0.08);
  --text: #f0f2f5;
  --text-muted: #8b92a5;
  --accent: #6366f1;
  --accent-hover: #818cf8;
  --success: #22c55e;
  --warning: #f59e0b;
  --danger: #ef4444;
}
```

- Dark themes work well for dashboards; light themes use inverted values with `--bg: #f8f9fc`.
- One accent color; use muted variants for secondary actions.
- Never use pure `#000` / `#fff` for large areas.

### Typography

- **Headings**: 600–700 weight, tight line-height (1.1–1.25).
- **Body**: 400 weight, line-height 1.5–1.6, 14–16px.
- **Labels / captions**: 12–13px, `--text-muted`, uppercase or letter-spacing for section headers.
- Limit to 2 font families.

### Motion

- Transitions: `150–200ms ease` on hover/focus.
- Prefer `transform` and `opacity` over layout-affecting properties.
- Respect `prefers-reduced-motion`.

## Dashboard Component Patterns

### Page shell

```
┌──────────┬─────────────────────────────────┐
│  Logo    │  Page title          [actions]  │
│  Nav     │  ┌─────┐ ┌─────┐ ┌─────┐       │
│  links   │  │ KPI │ │ KPI │ │ KPI │       │
│          │  └─────┘ └─────┘ └─────┘       │
│          │  ┌──────────────────────────┐  │
│          │  │  Main content / table    │  │
│          │  └──────────────────────────┘  │
└──────────┴─────────────────────────────────┘
```

### Stat cards

- Large number, small label, optional trend indicator (↑ green / ↓ red).
- Icon in a tinted circle aligned top-right or left.

### Data tables

- Sticky header, row hover, zebra optional.
- Sortable columns when data is tabular.
- Empty state with message and CTA — never an empty table with no context.

### Filters & search

- Group filters in a horizontal bar above content.
- Debounce search input (300ms).
- Show active filter count or chips.

### Charts (when needed)

- Use Chart.js or pure CSS for simple bars — no chart unless data visualization adds value.
- Match chart colors to the accent palette.

## HTML Structure Template

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Page Title</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <div class="app">
    <aside class="sidebar" aria-label="Navigation">...</aside>
    <main id="main" class="main">...</main>
  </div>
  <script src="app.js" defer></script>
</body>
</html>
```

## Accessibility Checklist

- [ ] Semantic landmarks (`nav`, `main`, `aside`, `header`)
- [ ] All interactive elements keyboard-focusable with visible `:focus-visible`
- [ ] Images have `alt`; decorative images use `alt=""` and `aria-hidden`
- [ ] Color is not the only indicator of state
- [ ] `lang` attribute on `<html>`
- [ ] Form inputs have associated `<label>` elements

## Responsive Breakpoints

| Breakpoint | Behavior |
|------------|----------|
| `< 768px` | Collapse sidebar to hamburger or bottom nav |
| `768–1024px` | Narrow sidebar or icon-only nav |
| `> 1024px` | Full layout |

Use `min-width` media queries. Test at 375px, 768px, and 1280px.

## Anti-Patterns (avoid)

- Purple gradients on white — overused AI aesthetic
- Inter + default Tailwind spacing with no custom identity
- Centered everything with no visual hierarchy
- Tiny click targets (< 44px touch target)
- `alert()` for user feedback — use inline messages or toast regions
- Inline styles scattered across elements — use CSS classes and variables
- Fetching fonts/icons from many different CDNs

## Delivery Checklist

Before finishing:

- [ ] Page has a clear visual hierarchy (one primary action, one focal area)
- [ ] Consistent spacing and alignment across all sections
- [ ] Works on mobile without horizontal scroll
- [ ] Hover and focus states on all interactive elements
- [ ] Empty and loading states considered
- [ ] No console errors; assets load correctly
- [ ] File names and structure are clean (`index.html`, `styles.css`, `app.js` or project convention)

## Framework Projects

When the repo uses React, Vue, Svelte, etc.:

- Follow the project's component and styling conventions first.
- Apply the visual principles above within that framework.
- Prefer the project's design system (shadcn, MUI, etc.) when already installed — customize theme tokens to match the palette above rather than fighting defaults.
