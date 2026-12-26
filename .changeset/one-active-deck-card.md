---
"@patternmode/deck": patch
---

Keep only the current card interactive and visible to assistive technology while other cards leave. With reduced motion enabled, keep the stack visible, change cards in place and return a short drag without a bounce.

Keep swiping after a keyboard or button change and fade programmatic changes without replaying the last gesture. During rapid advances, show only the latest departing card and call `onAdvanceEnd` once for each accepted advance after the exits finish.

Let accepted swipes continue on the first frame after release without pausing or pulling the card back towards the stack, even after a long drag.

Bring new cards in closer to the back of the stack so they stay clear of nearby controls.
