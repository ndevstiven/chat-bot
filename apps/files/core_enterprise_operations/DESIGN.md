---
name: Core Enterprise Operations
colors:
  surface: '#fcf8fa'
  surface-dim: '#dcd9db'
  surface-bright: '#fcf8fa'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f3f5'
  surface-container: '#f0edef'
  surface-container-high: '#eae7e9'
  surface-container-highest: '#e4e2e4'
  on-surface: '#1b1b1d'
  on-surface-variant: '#45464d'
  inverse-surface: '#303032'
  inverse-on-surface: '#f3f0f2'
  outline: '#76777d'
  outline-variant: '#c6c6cd'
  surface-tint: '#565e74'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#131b2e'
  on-primary-container: '#7c839b'
  inverse-primary: '#bec6e0'
  secondary: '#0051d5'
  on-secondary: '#ffffff'
  secondary-container: '#316bf3'
  on-secondary-container: '#fefcff'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#271901'
  on-tertiary-container: '#98805d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2fd'
  primary-fixed-dim: '#bec6e0'
  on-primary-fixed: '#131b2e'
  on-primary-fixed-variant: '#3f465c'
  secondary-fixed: '#dbe1ff'
  secondary-fixed-dim: '#b4c5ff'
  on-secondary-fixed: '#00174b'
  on-secondary-fixed-variant: '#003ea8'
  tertiary-fixed: '#fcdeb5'
  tertiary-fixed-dim: '#dec29a'
  on-tertiary-fixed: '#271901'
  on-tertiary-fixed-variant: '#574425'
  background: '#fcf8fa'
  on-background: '#1b1b1d'
  surface-variant: '#e4e2e4'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  title-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  title-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.05em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  container-max: 1440px
  gutter: 16px
  margin-mobile: 16px
  margin-desktop: 32px
---

## Brand & Style

The design system is engineered for high-utility enterprise environments. It prioritizes information density, systematic hierarchy, and technical precision. The aesthetic is **Corporate / Modern**, leaning heavily into a utilitarian approach that favors clarity over decoration. 

The system aims to evoke a sense of reliability and expert-level capability. It is designed for professional operators who manage complex AI-driven customer workflows, requiring a UI that remains unobtrusive and functional during extended periods of use. The visual language utilizes a "less is more" philosophy: strict alignment, consistent scaling, and a restrained color application to reduce cognitive load.

## Colors

The palette is anchored in a deep slate primary and a corporate blue secondary to establish an authoritative tone. 

- **Primary & Secondary:** Used for structural elements, navigation, and primary action triggers.
- **Surface & Background:** The background uses a subtle off-white (`#F8FAFC`) to differentiate from white cards (`#FFFFFF`), creating a clear containment strategy for data-heavy views.
- **Semantic Palette:** Standardized success, warning, error, and info colors are utilized strictly for status indicators and feedback loops, ensuring immediate user recognition of system states.
- **Neutral Grays:** A comprehensive range of grays manages borders, secondary text, and disabled states without introducing visual noise.

## Typography

This design system utilizes **Inter** exclusively for its exceptional legibility at small sizes and its neutral, systematic character. 

Hierarchy is established through weight and color (Primary vs. Secondary text) rather than drastic size changes. For high-density screens, `body-sm` (13px) and `body-md` (14px) are the primary workhorses. Labels use medium weights and slight tracking to ensure readability in compact components like chips and table headers. On mobile, `display-lg` is capped at 32px to ensure proper text wrapping in narrow viewports.

## Layout & Spacing

The system employs a **Fixed Grid** model for desktop dashboards to maintain predictable data alignment, transitioning to a fluid model for mobile.

- **Grid:** A 12-column system with a 16px gutter. 
- **Density:** We utilize an 8pt spatial system, with a 4px "half-step" allowed for compact UI elements like tight forms and data tables.
- **Breakpoints:** 
  - Mobile: < 640px (4 columns, 16px margins)
  - Tablet: 640px - 1024px (8 columns, 24px margins)
  - Desktop: > 1024px (12 columns, 32px margins, max-width 1440px)
- **Rhythm:** Vertical rhythm is strictly enforced; all component heights and margins should be multiples of 4px to ensure a cohesive, professional "locked-in" feel.

## Elevation & Depth

This design system uses **Tonal Layers** and **Low-contrast Outlines** rather than heavy shadows to maintain a clean, professional appearance.

- **Level 0 (Background):** `#F8FAFC` - The base floor.
- **Level 1 (Cards/Surface):** `#FFFFFF` with a 1px border of `#E2E8F0`. No shadow. Used for the main content areas.
- **Level 2 (Popovers/Dropdowns):** `#FFFFFF` with a 1px border and a very subtle, diffused shadow (`0 4px 12px rgba(15, 23, 42, 0.08)`).
- **Level 3 (Modals):** High-contrast border and a larger ambient shadow to separate the element from the backdrop dimming.

Depth is primarily communicated through containment and border contrast rather than physical projection, keeping the interface feeling "flat" and focused on data.

## Shapes

The system uses **Soft** roundedness (`0.25rem` or 4px) for most standard components. This provides a modern touch while maintaining the structural rigidity expected in enterprise software.

- **Standard (4px):** Buttons, Input fields, Checkboxes, and Cards.
- **Large (8px):** Modals and large container sections.
- **Pill:** Reserved exclusively for status "badges" or "chips" to make them instantly distinguishable from interactive buttons.

## Components

### Buttons
- **Primary:** Background `#2563EB`, text `#FFFFFF`. High-contrast, 4px radius.
- **Secondary:** White background, 1px border `#E2E8F0`, text `#0F172A`.
- **Ghost:** No background or border, text `#64748B`. Used for low-priority actions.

### Input Fields
- **Default:** White background, 1px border `#E2E8F0`, 14px text.
- **Focus:** 1px border `#2563EB` with a soft blue ring (2px spread, 20% opacity).
- **Density:** Heights are fixed at 32px (compact) or 40px (standard).

### Data Tables
- The core of the platform. Headers use `label-md` with a background of `#F1F5F9`. 
- Row height: 48px for standard density, 40px for high density.
- Cell borders are horizontal only (`#E2E8F0`).

### Chips & Badges
- **Status:** Light background tints of the semantic colors (e.g., Success background at 10% opacity) with dark text of the same hue.
- **Interactive:** Gray background `#E2E8F0` with a removal 'x' icon.

### Cards
- Always use white background and `#E2E8F0` border.
- Padding should be uniform (16px or 24px) to ensure internal grid alignment.