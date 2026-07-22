# TASK 09 - Session Design System

## Copy-Ready Prompt

```text
You are Agent 09 for LaRa. Create the reusable visual foundation for a
child-facing AI teaching session. The current page is a light, inline-styled
dashboard. Replace that foundation with an original calm dark-glass design
system that can support the existing avatar, teaching activity, live status,
and conversation history. Do not change teaching logic or WebSocket payloads.
Build reusable React components and scoped CSS; leave VoiceSessionPage event
handling to Agent 10.
```

## Outcome

Give the live teaching environment a coherent visual language before the page
layout is rebuilt. The result should feel like a focused voice-AI experience,
not a clinical dashboard or a clone of Gemini, Siri, ChatGPT, or any other
product.

The current implementation is almost entirely inline styles in:

```text
dashboard/frontend/src/pages/voice/VoiceSessionPage.jsx
dashboard/frontend/src/components/teaching/TeachingPanel.jsx
dashboard/frontend/src/components/teaching/TopicProgressStrip.jsx
```

## Files To Inspect First

```text
dashboard/frontend/package.json
dashboard/frontend/src/styles/global.css
dashboard/frontend/src/pages/voice/VoiceSessionPage.jsx
dashboard/frontend/src/components/voice/LaraAvatar.jsx
dashboard/frontend/src/components/teaching/TeachingPanel.jsx
dashboard/frontend/src/components/teaching/TopicProgressStrip.jsx
```

`lucide-react` is already installed. Use it for familiar controls rather than
hand-drawn SVG icons or text-only utility buttons.

## Ownership And File Boundary

Create or update only the shared visual layer:

```text
dashboard/frontend/src/pages/voice/voiceSession.css
dashboard/frontend/src/components/voice/SessionGlassSurface.jsx
dashboard/frontend/src/components/voice/SessionStatusPill.jsx
dashboard/frontend/src/components/voice/VoicePresence.jsx
dashboard/frontend/src/components/teaching/teachingPanel.css
dashboard/frontend/src/components/teaching/TeachingPanel.jsx
dashboard/frontend/src/components/teaching/TopicProgressStrip.jsx
```

Do not rewrite `VoiceSessionPage.jsx` beyond temporary imports required to
prove the styles compile. Agent 10 owns page composition. Do not edit backend
or Python files.

## Design Direction

```text
Backdrop:        near-black charcoal, not a blue/purple gradient
Surfaces:        translucent dark glass with a restrained blur and thin border
Accent system:   cyan for active voice, green for success, amber for pause,
                 coral/red only for ending a session
LaRa presence:   a real stateful element, using the existing avatar or a soft
                 audio-reactive ring around it
Typography:      high-contrast, spacious, simple, friendly
Motion:          slow and meaningful only for listening, thinking, speaking,
                 progress, or status change
```

Do not use decorative gradient orbs, bokeh, huge hero lettering, neon overload,
or a pile of rounded cards. A glass surface should frame a functional tool or
information group, not every section. Keep radii at 8px or below unless the
existing component requires a circular shape.

## Required Building Blocks

1. `SessionGlassSurface`
   - Supports `as`, `className`, and a compact/standard variant.
   - Uses a semantic element and does not lock in page dimensions.

2. `SessionStatusPill`
   - Variants: `connecting`, `connected`, `reconnecting`, `error`, `live`,
     `paused`.
   - Includes text and a non-color status signal.

3. `VoicePresence`
   - Presents `idle`, `listening`, `thinking`, and `speaking` state around the
     existing `LaraAvatar` rather than replacing LaRa with a generic orb.
   - Uses `aria-live="polite"` for short state text, not for every animation.
   - Respects `prefers-reduced-motion`.

4. Teaching visual layer
   - Makes one current activity visually primary.
   - Keeps answer choices large, stable in width, keyboard reachable, and
     clearly selected/disabled after a submission.
   - Keeps topic, level, and mastery useful but secondary to the activity.

## CSS Requirements

- Prefer scoped class names and a dedicated stylesheet over large inline style
  objects. Do not add a UI framework just for this task.
- Define CSS custom properties local to the voice-session root: background,
  surface, border, text, muted text, focus, success, warning, danger.
- Ensure WCAG AA contrast for normal text and focus outlines.
- Provide `:focus-visible`, disabled, hover, and active states.
- Provide `@media (prefers-reduced-motion: reduce)` that removes nonessential
  animation and keeps state understandable.
- Do not resize controls or cause layout shift when a status label changes.

## Acceptance Checks

```text
- `npm run build` passes.
- Existing LaraAvatar still renders in all four voice states.
- The teaching panel still accepts the current activity and callback props.
- Keyboard focus is visible on every interactive control.
- No existing teaching WebSocket event name or payload changes.
- No extra runtime dependency is added.
```

## Handoff

```text
Files changed
Reusable components and CSS tokens added
How build and visual states were checked
Known limitations
Handoff notes for Agent 10
```
