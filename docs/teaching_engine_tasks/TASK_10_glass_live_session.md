# TASK 10 - Glass Live-Session Experience

## Copy-Ready Prompt

```text
You are Agent 10 for LaRa. Rebuild the composition of the existing React
VoiceSessionPage into an original, polished, child-friendly live teaching
experience using the shared visual layer from Task 09. Keep every current
WebSocket event and teaching control working. The screen must feel like a
calm, glassy AI conversation surface: LaRa is central, the active learning
activity is obvious, and operational telemetry remains available without
overwhelming the child. Do not copy another product's interface.
```

## Primary Screen Goal

Replace the current light two-column status dashboard with a responsive full
viewport session shell. The reference is the user's screenshots: an immersive
dark AI environment with a central conversational focus. The result must be
original and better suited to a child working through one learning task at a
time.

## Files To Inspect First

```text
dashboard/frontend/src/pages/voice/VoiceSessionPage.jsx
dashboard/frontend/src/components/voice/LaraAvatar.jsx
dashboard/frontend/src/components/voice/ListeningIndicator.jsx
dashboard/frontend/src/components/voice/ThinkingIndicator.jsx
dashboard/frontend/src/components/teaching/TeachingPanel.jsx
dashboard/frontend/src/components/teaching/TopicProgressStrip.jsx
dashboard/frontend/src/components/voice/SessionGlassSurface.jsx
dashboard/frontend/src/components/voice/SessionStatusPill.jsx
dashboard/frontend/src/components/voice/VoicePresence.jsx
```

## Files To Change

```text
dashboard/frontend/src/pages/voice/VoiceSessionPage.jsx
dashboard/frontend/src/pages/voice/voiceSession.css
dashboard/frontend/src/components/voice/SessionHeader.jsx
dashboard/frontend/src/components/voice/SessionControlDock.jsx
dashboard/frontend/src/components/teaching/TeachingPanel.jsx
```

Agent 11 will add the final reusable history component. For now reserve a
semantic `aside` region with a stable `data-testid="session-history-region"`.

## Required Layout

Desktop, 1024px and above:

```text
Top bar
  LaRa session label + connection state | topic/level compact status | pause/end

Main stage
  Center: voice presence, LaRa's latest spoken line, current teaching activity
  Right:  conversation history region; current session messages only for now

Bottom dock
  voice state / listening cue | compact attention status | duration | clear end control
```

The activity panel must become the center-stage content once an activity is
available. Before the first activity, LaRa's presence and welcoming prompt are
central. Do not leave large unused empty space as on the existing screen.

Small screens, below 1024px:

```text
Top bar remains compact.
Main stage stays first.
History becomes a bottom sheet or an accessible tab, closed by default.
The end-session control remains visible and safely separated from the answer controls.
```

## Interaction Requirements

- `waiting`: show a clear Start Session command and an explanation of the
  selected learning source when it is known.
- `starting`: prevent a duplicate start and show connection progress.
- `active`: show voice state, latest LaRa line, one activity, topic progress,
  and session actions.
- `ended`: show the existing summary flow without losing the final transcript.
- `error`/reconnect: show a recoverable compact notice; do not erase current
  activity, responses, or transcript.
- Use Lucide icons with accessible labels/tooltips for pause, history, repeat,
  sound/mic state, and close. Text buttons are allowed for Start and End.
- `End Session` requires a short confirmation only when a session is active;
  it must not be easy to trigger while choosing an answer.

## Data Rules

Preserve all existing state and all event handlers for:

```text
transcript, speechText, voiceState, sessionState, turnCount, difficulty,
mood, moodConf, strategy, visionState, visionAlert, lastGesture,
currentActivity, teachingFeedback, teachingTopic, teachingDifficulty,
teachingMastery, syncPending, summary
```

Do not change these WebSocket payloads or their current meaning:

```text
session_start, session_stop, transcript, lara_response, mood_update,
difficulty_change, vision_update, vision_alert, vision_gesture,
teaching_topic_selected, teaching_activity_started, teaching_feedback,
teaching_hint_used, teaching_progress_updated, teaching_topic_mastered,
teaching_next_topic
```

## Quality Bar

- Extract page styling from the existing massive inline blocks. Keep state and
  message-handling logic easy to review.
- Do not introduce a giant component abstraction or a new state-management
  library.
- Keep mood/vision readings secondary; the child should not have to understand
  diagnostic telemetry to complete an activity.
- Do not hide answer choices behind scrolling on a normal laptop viewport.
- There must be no raw session UUID shown in the child-facing stage.

## Visual Verification

Use a realistic mocked live state and take screenshots at:

```text
1440 x 900 desktop
768 x 1024 tablet
390 x 844 mobile
```

Check waiting, listening, active teaching, feedback, reconnecting, and ended
states. Verify that no text overlaps and that the interactive controls remain
reachable at each size.

## Acceptance Checks

```text
- Frontend production build passes.
- Start, answer, hint, repeat, and stop still send their existing commands.
- All session-state views render without a blank screen.
- The activity is the visual focus during teaching.
- Desktop and mobile screenshots meet the layout rules above.
- The history region exists but can be populated by Agent 11 without a layout rewrite.
```

## Handoff

```text
Files changed
Session states verified
Screenshots captured and viewport sizes
Known limitations
Handoff notes for Agent 11 and Agent 16
```
