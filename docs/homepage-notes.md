# ISHARA — homepage design notes (2026 redesign)

Structure of the public homepage (`index.html`), sections follow the
navigation order: #home → #how-it-works → #interpreters → #providers
("Join Us") → #courses, then #values, #faq, #join.

- `assets/css/theme.css` — shared design tokens & components (unchanged design system).
- `assets/css/home.css` — homepage layout, cards, animations, responsive + reduced-motion.
- `assets/js/main.js` — vanilla JS: scroll-spy, sliding orange nav underline,
  mobile menu, scroll reveals, hero caption cycle. No dependencies.
- `assets/brand/logo.png` — official Ishara logo (header, footer, favicons).

Homepage notes
--------------
- The orange active-state accent uses the peach tokens from theme.css
  (--peach-600 / --peach-500).
- All motion respects prefers-reduced-motion (CSS overrides + JS guards).
- The hero "sign → text" demo is decorative: aria-hidden, with a
  visually-hidden description for screen readers.

Hero photo collage
------------------
The hero visual is a handmade editorial collage built from real photographs
in `assets/images/home/`:
  collage-hands-touch.jpg     wide print, upper left (the dominant one)
  collage-conversation.jpg    smaller print, top right
  collage-hand-sign.jpg       B&W print, bottom right (landscape crop)
  paper-grain.png             subtle paper tooth (multiply blend)
Soft colour blobs, tape, colour scraps and the handwritten note are CSS/SVG
decorations and are aria-hidden. The four "Sign of the day" cards in Courses
still use inline SVG hands (.glyph-hand, .f-thumb / .f-index / .f-pinky in home.css).
