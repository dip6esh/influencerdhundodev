# Motion layer

All interaction polish lives in `src/components/motion.tsx` plus the "Motion layer" block at the bottom of `src/styles.css`.
Copy, fonts and colour tokens are untouched.

- Smooth scroll: `SmoothScroll` (Lenis). Desktop mouse/trackpad only. Tune `lerp` (lower = floatier).
- Scroll progress bar, trailing cursor ring: mounted once in `routes/__root.tsx`.
- Page cross-fade: `defaultViewTransition` in `router.tsx`, styles in `styles.css`.
- Header hides on scroll down, returns on scroll up: `site-chrome.tsx`.
- Home page: `HeroStage`, `SplitWords`, `Reveal`, `MotionScene`, `ScrubWords`, `CountUp`, `Magnetic`, `Tilt`.
- To animate another page: wrap blocks in `<Reveal>`, headings in `<SplitWords trigger="view">`, CTAs in `<Magnetic>` and add the `press` class.
- Anything with its own scrolling (menus, modals) needs `data-lenis-prevent`; dialogs and listboxes are handled automatically.
- Everything is disabled under `prefers-reduced-motion` and renders in its final state without JS.

## Sections after "How it works"

Same language as the hero and the pinned story, scaled down. Nothing above "How it works" was touched.

- `useScrollVars` gives a block `--t` (entrance, 0..1) and `--s` (whole pass, 0..1). Pieces read them in plain CSS with `ramp / soft / rise / popIn`, exactly like the How-it-works cards. No JS or reduced motion: everything shows its finished state.
- `PillTitle` is the "How it works" pill for other section titles. `RiseTitle` is `SplitWords` with a saffron closing dot.
- Browse: on wide screens the category chips (right-aligned) and the city chips (left-aligned) sit in two rows each, drifting in opposite directions with `--s`. Below `lg` they are plain wrapped lists.
- FAQ: same 0.9 / 1.1 split as How it works; cards, plus icon turns into a close icon.
- Final CTA: the hero's twin (dot grid, cursor spot, parallax icons) fading upward.
