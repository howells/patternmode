---
"@patternmode/stacksheet": patch
---

Smoother opening and closing.

- An uninterrupted open, close, push or pop now plays as native Web Animations on each Panel's `transform`, the Panels beneath and the backdrop, all on one clock. The slide keeps moving while the main thread is busy and starts on the first frame drawn. A drag or a second open or close mid-flight hands control back to Motion values from the position and velocity on screen. A Snap Point, resize or breakpoint change mid-flight replays the rest of the motion from where it is. Under reduced motion, which fades on Motion values, the rare glide (a drag's release) plays on the frame loop in step with the fade.
- A programmatic open or close lands firmly in about a third of a second instead of creeping through the spring's tail. Drag releases and interruptions keep their velocity: a close during an entrance now carries the entrance's speed instead of starting from rest.
- Closing keeps the page scroll-locked until the last Panel has left the screen, and stays locked if the stack reopens mid-exit. Focus returns without scrolling the page. The forced layout read when the backdrop left is gone.
- A drag reads the Panel's size from its last measurement instead of reading layout on every move.
- A Panel's motion style is now `{ opacity, transform }` rather than `x`/`y`/`scale`.
