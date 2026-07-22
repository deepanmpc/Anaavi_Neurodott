# TASK 08 - Safety, Fallback, And Final Polish

## Copy-Ready Prompt

```text
You are Agent 08 for the LaRa teaching engine. Harden the MVP against runtime edge cases and polish the demo path. Implement safe fallback behavior for missing curriculum, backend failure, silence, unclear answers, frustration, disengagement, duplicate attempts, and session stop. Keep all fallbacks calm and deterministic. Add tests for the highest-risk cases.
```

## Goal

Make the MVP safe and reliable enough for a demo after the main modules are integrated.

## Files To Inspect First

```text
src/teaching/teaching_engine.py
src/teaching/curriculum_client.py
src/teaching/answer_evaluator.py
src/teaching/mastery_policy.py
src/session/session_state.py
src/bridge/ws_server.py
dashboard/frontend/src/pages/voice/VoiceSessionPage.jsx
dashboard/frontend/src/components/teaching/TeachingPanel.jsx
```

## Edge Cases To Handle

```text
No assigned curriculum
Backend unavailable
Child gives no answer
Child answer is unclear
Child is frustrated
Child is disengaged
Topic is already mastered
Difficulty reaches min or max
Duplicate attempt submission
Session stops during activity
WebSocket reconnects during activity
```

## Required Fallback Behavior

No curriculum:

```text
Emit calm empty-state event.
Do not start random teaching.
Allow session to continue as normal voice interaction.
```

Backend unavailable:

```text
Use safe local Counting only if configured.
Queue progress sync for later.
Show "Progress will sync later" to UI.
Do not crash.
```

No answer:

```text
Repeat once.
Then offer hint.
Then simplify or pause.
Do not mark as failure immediately unless repeated.
```

Unclear answer:

```text
Ask one clarification.
Then simplify.
Do not increase difficulty.
```

Frustrated or sad:

```text
Pause escalation.
Decrease or hold difficulty.
Use short feedback.
Offer break.
```

Low engagement:

```text
Pause teaching.
Use re-engagement prompt.
Do not advance topic.
```

Duplicate attempt:

```text
Return existing result.
Do not double-count.
```

Session stop:

```text
Flush pending progress.
Clear active teaching state.
Emit final safe state.
```

## Final Demo Checklist

```text
Backend running
Frontend running
WebSocket bridge running
Child ID selected
Counting assigned
Start session sends child ID and session UUID
First activity appears
Answer button works
Feedback appears
Progress updates
Session ends cleanly
Dashboard shows progress
```

## Acceptance Checks

- No crash for missing curriculum.
- No crash for backend unavailable.
- No difficulty increase during uncertainty.
- No duplicate progress updates.
- UI never gets stuck in loading state.
- Session stop works during active activity.
- Demo checklist passes.

