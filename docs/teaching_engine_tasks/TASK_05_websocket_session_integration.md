# TASK 05 - WebSocket And Session Integration

## Copy-Ready Prompt

```text
You are Agent 05 for the LaRa teaching engine. Integrate the Python teaching engine into LaRa's WebSocket bridge and live session flow. Add answer, hint, and repeat commands. Ensure child ID and session UUID are passed from React to Python. Emit teaching events to the UI and include teaching progress in the session report. Preserve existing voice session behavior.
```

## Goal

Connect frontend teaching actions to the Python teaching engine and backend progress storage.

## Files To Inspect First

```text
src/bridge/ws_server.py
src/perception/speech_to_text.py
src/bridge/dashboard_reporter.py
src/session/session_state.py
src/events/event_bus.py
dashboard/frontend/src/pages/voice/VoiceSessionPage.jsx
```

## Files To Update

```text
src/bridge/ws_server.py
src/perception/speech_to_text.py
src/bridge/dashboard_reporter.py
src/session/session_state.py
```

## Required Bridge Commands

Accept:

```text
session_start
session_stop
teaching_answer
teaching_hint
teaching_repeat
```

## Required Bridge Events

Emit:

```text
teaching_topic_selected
teaching_activity_started
teaching_hint_used
teaching_answer_received
teaching_feedback
teaching_difficulty_changed
teaching_progress_updated
teaching_topic_mastered
teaching_next_topic
```

## Implementation Steps

1. Extend `LaRaBridge` with teaching command callbacks.
2. Register teaching callbacks from the runtime pipeline.
3. Pass `child_id` and `session_uuid` into `SessionState`.
4. Instantiate `TeachingEngine` when a session starts.
5. Load queue and emit selected topic.
6. Emit first activity.
7. Route UI answer to engine.
8. Emit feedback and progress.
9. Add final teaching progress to dashboard reporter payload.
10. Preserve existing voice-only flow when teaching engine is disabled or unavailable.

## Important Fix

Frontend currently needs to send child ID/session UUID on start. Ensure this payload reaches Python:

```json
{
  "type": "session_start",
  "child_id": 1,
  "session_uuid": "session-uuid"
}
```

## Safety Behavior

If teaching engine fails to start:

```text
Log error.
Emit a calm UI message.
Continue normal voice session if possible.
Do not crash WebSocket server.
```

## Acceptance Checks

- Starting session sets `session.child_id`.
- Starting session sets `session.session_uuid`.
- Teaching engine emits first activity.
- UI answer reaches teaching engine.
- Feedback reaches UI.
- Progress update reaches UI.
- End-session payload includes learning progress.
- Existing mood, vision, transcript, and session stop still work.

