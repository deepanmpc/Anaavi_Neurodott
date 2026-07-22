# TASK 04 - Frontend Child Teaching Panel

## Copy-Ready Prompt

```text
You are Agent 04 for the LaRa teaching engine. Extend the React live voice session into a calm, child-friendly teaching UI. Add modular components for current topic, activity, answer choices, hints, repeat, feedback, difficulty, and mastery. Handle teaching WebSocket events and send answer/hint/repeat commands. Keep the existing voice session controls working. Validate with frontend build.
```

## Goal

Make the child-facing live session interactive.

The UI should show:

```text
Current topic
Current level 1-5
Mastery progress
One activity/question
Large answer choices
Hint button
Repeat button
Feedback
Transcript as secondary context
```

## Files To Inspect First

```text
dashboard/frontend/src/pages/voice/VoiceSessionPage.jsx
dashboard/frontend/src/components/voice/LaraAvatar.jsx
dashboard/frontend/src/components/voice/ListeningIndicator.jsx
dashboard/frontend/src/components/voice/ThinkingIndicator.jsx
dashboard/frontend/src/services/api.js
dashboard/frontend/package.json
```

## Files To Create Or Update

```text
dashboard/frontend/src/components/teaching/TeachingPanel.jsx
dashboard/frontend/src/components/teaching/AnswerChoices.jsx
dashboard/frontend/src/components/teaching/TopicProgressStrip.jsx
dashboard/frontend/src/components/teaching/TeachingFeedback.jsx
dashboard/frontend/src/pages/voice/VoiceSessionPage.jsx
```

## WebSocket Events To Handle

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

## Commands To Send

Answer:

```json
{
  "type": "teaching_answer",
  "activityId": "counting-1-001",
  "answer": "3"
}
```

Hint:

```json
{
  "type": "teaching_hint",
  "activityId": "counting-1-001"
}
```

Repeat:

```json
{
  "type": "teaching_repeat",
  "activityId": "counting-1-001"
}
```

Session start must include child and session:

```json
{
  "type": "session_start",
  "child_id": 1,
  "session_uuid": "session-uuid"
}
```

## UI Layout

Recommended layout:

```text
Left/main area:
  LaRa avatar
  spoken message
  teaching activity panel
  answer buttons
  hint/repeat controls

Right sidebar:
  transcript
  current topic
  level
  mastery
  session status
```

## Design Rules

- Use large answer buttons.
- Show one question at a time.
- Do not use fast animations.
- Do not overload the child with charts.
- Keep feedback short.
- Avoid emoji-heavy or overstimulating UI.
- Make text fit on desktop and mobile.
- Preserve existing live session status, transcript, mood, vision, and end-session controls.

## Mock Event For Local UI Testing

Use this event while backend/Python integration is unfinished:

```json
{
  "type": "teaching_activity_started",
  "activityId": "counting-1-001",
  "topic": "Counting",
  "curriculumArea": "Math",
  "difficulty": 1,
  "activityType": "MULTIPLE_CHOICE",
  "instruction": "How many stars do you see?",
  "visualItems": ["star", "star", "star"],
  "choices": ["1", "2", "3"],
  "masteryPercentage": 0
}
```

## Acceptance Checks

- Teaching panel renders with mock event.
- Clicking an answer sends `teaching_answer`.
- Hint button sends `teaching_hint`.
- Repeat button sends `teaching_repeat`.
- Session start sends child ID and session UUID.
- Existing voice session controls still work.
- Frontend build passes.

