# LaRa Teaching Engine Agent Implementation Plan

## Purpose

This file is the implementation brief for agents building the LaRa teaching engine in a 2-day sprint.

The engine task is:

```text
Load child profile
-> Load assigned curriculum
-> Pick one topic
-> Teach small lesson
-> Give activity/question
-> Evaluate child answer
-> Adjust difficulty
-> Update child progress database
-> Repeat until topic is mastered
-> Move to next topic
```

The implementation must be modular. Each agent owns a narrow module and must not change unrelated system behavior.

## Non-Negotiable Rules

All agents must follow `docs/agents_instruction.txt`.

Core constraints:

- The LLM may explain, encourage, and render child-friendly language.
- The LLM must not decide pass/fail, mastery, topic movement, or difficulty changes.
- Topic selection, answer evaluation, difficulty, and progress updates must be deterministic and logged.
- The child UI must be calm, clear, and predictable.
- Do not store raw long transcripts as learning evidence.
- Avoid fast animations, visual clutter, or overstimulating feedback.
- When uncertain, hold difficulty or simplify. Do not escalate.

## Current Repo Anchors

Use the existing project structure.

Backend:

- `dashboard/backend/src/main/java/com/lara/dashboard/entity/CurriculumTopic.java`
- `dashboard/backend/src/main/java/com/lara/dashboard/entity/ChildCurriculumAssignment.java`
- `dashboard/backend/src/main/java/com/lara/dashboard/entity/ChildLearningProgress.java`
- `dashboard/backend/src/main/java/com/lara/dashboard/service/SessionIngestionService.java`
- `dashboard/backend/src/main/java/com/lara/dashboard/seeder/CurriculumTopicSeeder.java`

Python runtime:

- `src/session/session_state.py`
- `src/memory/learning_progress.py`
- `src/memory/user_memory.py`
- `src/perception/speech_to_text.py`
- `src/bridge/ws_server.py`
- `src/bridge/dashboard_reporter.py`

Frontend:

- `dashboard/frontend/src/pages/voice/VoiceSessionPage.jsx`
- `dashboard/frontend/src/services/api.js`
- `dashboard/frontend/src/components/dashboard/ClinicalStudentSections.jsx`

## Target Architecture

```text
React Child Teaching UI
        |
        | WebSocket events
        v
Python Teaching Engine
        |
        | REST API calls
        v
Spring Teaching API
        |
        v
MySQL dashboard database
```

Main modules:

```text
Backend curriculum API
Backend teaching progress API
Python teaching state machine
Python answer evaluator
Python mastery policy
WebSocket teaching events
React child activity UI
Clinician curriculum/progress UI
Integration tests
```

## 2-Day Sprint Timeline

### Day 1 Morning: Backend Contracts and Data

Goal: make the database and APIs ready for a teaching engine.

Agents:

- Agent A: Backend curriculum and topic queue
- Agent B: Backend progress and attempt event persistence

Deliverables:

- APIs for topic list, child assignment, active queue, and progress update.
- Deterministic topic queue response.
- Basic attempt event storage.
- No frontend dependency required.

### Day 1 Afternoon: Python Engine and Mock UI

Goal: create the runtime teaching engine and show the first interactive UI state.

Agents:

- Agent C: Python teaching engine
- Agent D: Frontend teaching session UI

Deliverables:

- Python module that selects a topic, starts an activity, evaluates answers, and emits WebSocket events.
- Frontend panel showing current topic, difficulty, mastery, question, answers, hint, and result.
- UI can run with mock events before backend integration is complete.

### Day 2 Morning: Integration

Goal: connect backend, Python, and React.

Agents:

- Agent E: WebSocket and dashboard reporting integration
- Agent F: End-to-end flow testing

Deliverables:

- Session start includes child ID and session UUID.
- Python engine loads child curriculum queue from backend.
- Teaching events show live in UI.
- Progress updates are saved to the database.

### Day 2 Afternoon: Stabilization and Polish

Goal: make the MVP reliable enough for demo.

Agents:

- Agent G: Safety and edge-case hardening
- Agent H: UI polish and clinician review panel

Deliverables:

- Safe fallback when backend is down.
- Safe fallback when child is frustrated, silent, or disengaged.
- Clinician can inspect topic progress.
- Tests pass.
- MVP demo path is documented.

## Agent Assignment Board

### Agent A: Backend Curriculum and Topic Queue

Mission:

Build the backend APIs that expose curriculum topics and the next teaching topic for a child.

Files to inspect first:

- `dashboard/backend/src/main/java/com/lara/dashboard/entity/CurriculumTopic.java`
- `dashboard/backend/src/main/java/com/lara/dashboard/entity/ChildCurriculumAssignment.java`
- `dashboard/backend/src/main/java/com/lara/dashboard/repository/CurriculumTopicRepository.java`
- `dashboard/backend/src/main/java/com/lara/dashboard/repository/ChildCurriculumAssignmentRepository.java`
- `dashboard/backend/src/main/java/com/lara/dashboard/controller/ChildController.java`

Create or update:

- `dashboard/backend/src/main/java/com/lara/dashboard/controller/TeachingController.java`
- `dashboard/backend/src/main/java/com/lara/dashboard/service/TeachingPlannerService.java`
- DTOs under `dashboard/backend/src/main/java/com/lara/dashboard/dto/teaching/`

Required endpoints:

```text
GET  /api/teaching/topics
GET  /api/teaching/children/{childId}/queue
POST /api/teaching/children/{childId}/assign-topic
POST /api/teaching/children/{childId}/assign-default-topics
```

Topic queue response:

```json
{
  "childId": 1,
  "activeTopic": {
    "assignmentId": 10,
    "topicId": 1,
    "name": "Counting",
    "area": "Math",
    "difficultyMin": 1,
    "difficultyMax": 3,
    "currentDifficulty": 1,
    "masteryPercentage": 0,
    "status": "IN_PROGRESS"
  },
  "upNext": [
    {
      "assignmentId": 11,
      "topicId": 4,
      "name": "Shapes",
      "area": "Math",
      "status": "NOT_STARTED"
    }
  ]
}
```

Topic selection rules:

1. Prefer `IN_PROGRESS` assignment.
2. Else pick oldest `NOT_STARTED` assignment.
3. Ignore `MASTERED` topics.
4. Clamp difficulty within topic min/max.
5. Return a clear fallback if no topics are assigned.

Acceptance checks:

- Can assign seeded topics to a child.
- Can fetch queue for a child.
- Queue is deterministic.
- No LLM logic is introduced.

Agent prompt:

```text
You are Agent A. Build the Spring Boot teaching curriculum queue APIs for LaRa. Use existing CurriculumTopic and ChildCurriculumAssignment models. Keep the logic deterministic. Implement topic list, assignment, default assignment, and child queue endpoints. Do not modify unrelated dashboard APIs. Add DTOs and service methods as needed. Validate with Maven compile/tests.
```

### Agent B: Backend Progress and Attempt Persistence

Mission:

Persist teaching attempts and update child learning progress after each evaluated activity.

Files to inspect first:

- `dashboard/backend/src/main/java/com/lara/dashboard/entity/ChildLearningProgress.java`
- `dashboard/backend/src/main/java/com/lara/dashboard/service/SessionIngestionService.java`
- `dashboard/backend/src/main/java/com/lara/dashboard/repository/ChildLearningProgressRepository.java`

Create:

- `dashboard/backend/src/main/java/com/lara/dashboard/entity/TeachingAttemptEvent.java`
- `dashboard/backend/src/main/java/com/lara/dashboard/repository/TeachingAttemptEventRepository.java`
- `dashboard/backend/src/main/java/com/lara/dashboard/service/TeachingProgressService.java`
- DTOs under `dashboard/backend/src/main/java/com/lara/dashboard/dto/teaching/`

Required endpoint:

```text
POST /api/teaching/attempt
```

Attempt request:

```json
{
  "childId": 1,
  "sessionUuid": "abc",
  "assignmentId": 10,
  "topicName": "Counting",
  "curriculumArea": "Math",
  "activityType": "MULTIPLE_CHOICE",
  "difficulty": 2,
  "correct": true,
  "score": 1.0,
  "hintUsed": false,
  "attemptNumber": 3,
  "engagementScore": 0.74,
  "mood": "neutral"
}
```

Progress update rules:

- Increment attempt count every time.
- Increment success count only when score passes threshold.
- Increment failure count on failed attempt.
- Update success rate.
- Update current difficulty.
- Update peak difficulty reached.
- Update mastery percentage using a deterministic formula.
- Mark assignment `MASTERED` only when mastery threshold is reached.

Recommended mastery formula for MVP:

```text
base = success_rate * 70
difficulty_bonus = highest_passed_difficulty / topic_max_difficulty * 20
consistency_bonus = min(success_count, 5) / 5 * 10
mastery = min(100, base + difficulty_bonus + consistency_bonus)
```

Mastery status:

```text
0-24: NOT_STARTED
25-74: IN_PROGRESS
75-89: NEAR_MASTERY
90-100: MASTERED
```

Acceptance checks:

- Attempt is stored.
- Existing `child_learning_progress` row is upserted.
- Assignment status changes to `IN_PROGRESS` or `MASTERED`.
- Repeated correct attempts increase mastery.
- Repeated incorrect attempts do not increase mastery.

Agent prompt:

```text
You are Agent B. Build backend teaching attempt persistence for LaRa. Create a TeachingAttemptEvent entity and a TeachingProgressService that updates ChildLearningProgress and ChildCurriculumAssignment deterministically. Add POST /api/teaching/attempt. Do not let the LLM influence correctness, mastery, or difficulty. Validate with Maven compile/tests.
```

### Agent C: Python Teaching Engine

Mission:

Build the runtime teaching state machine that controls topic teaching during a live LaRa session.

Create:

```text
src/teaching/__init__.py
src/teaching/teaching_state.py
src/teaching/curriculum_client.py
src/teaching/activity_generator.py
src/teaching/answer_evaluator.py
src/teaching/mastery_policy.py
src/teaching/teaching_engine.py
```

State machine:

```text
IDLE
LOAD_CHILD_CONTEXT
SELECT_TOPIC
INTRODUCE_TOPIC
TEACH_STEP
ASK_ACTIVITY
WAIT_FOR_CHILD_RESPONSE
EVALUATE_RESPONSE
GIVE_FEEDBACK
ADAPT_DIFFICULTY
UPDATE_PROGRESS
CHECK_TOPIC_MASTERY
MOVE_NEXT_TOPIC
PAUSE_OR_RECOVERY
END_SESSION
```

MVP topic support:

- Counting
- Shapes
- Vocabulary

MVP activity types:

```text
MULTIPLE_CHOICE
YES_NO
COUNT_OBJECTS
SIMPLE_SPOKEN_ANSWER
```

Engine output event example:

```json
{
  "type": "teaching_activity_started",
  "topic": "Counting",
  "curriculumArea": "Math",
  "difficulty": 2,
  "activityType": "MULTIPLE_CHOICE",
  "instruction": "How many stars do you see?",
  "visualItems": ["star", "star", "star"],
  "choices": ["2", "3", "4"],
  "expectedAnswer": "3",
  "masteryPercentage": 40
}
```

Difficulty rules:

```text
Increase:
- 3 correct attempts in a row
- mood is neutral or happy
- engagement is acceptable
- no heavy hint dependency

Hold:
- mixed success
- correct with hints
- low confidence mood signal

Decrease:
- 2 failed attempts in a row
- frustrated or sad streak
- repeated silence
- low engagement
```

Acceptance checks:

- Engine can load a topic queue.
- Engine can produce one activity.
- Engine can evaluate an answer.
- Engine can emit feedback.
- Engine can post attempt result to backend.
- Engine can request next topic when mastered.

Agent prompt:

```text
You are Agent C. Build the Python teaching engine module for LaRa. Keep all teaching decisions deterministic. The LLM can only render child-friendly language from structured teaching actions. Implement topic selection from backend, activity generation, answer evaluation, difficulty adaptation, progress posting, and WebSocket event payloads. Start with Counting, Shapes, and Vocabulary. Add focused unit tests for evaluator and mastery policy.
```

### Agent D: Frontend Child Teaching UI

Mission:

Extend the live session page into an interactive teaching screen.

Files to inspect first:

- `dashboard/frontend/src/pages/voice/VoiceSessionPage.jsx`
- `dashboard/frontend/src/components/voice/LaraAvatar.jsx`
- `dashboard/frontend/src/services/api.js`

Create or update:

```text
dashboard/frontend/src/components/teaching/TeachingPanel.jsx
dashboard/frontend/src/components/teaching/AnswerChoices.jsx
dashboard/frontend/src/components/teaching/TopicProgressStrip.jsx
dashboard/frontend/src/components/teaching/TeachingFeedback.jsx
dashboard/frontend/src/pages/voice/VoiceSessionPage.jsx
```

UI requirements:

- Show current topic.
- Show difficulty level 1-5.
- Show mastery progress.
- Show one activity at a time.
- Show large answer buttons.
- Show hint button.
- Show repeat button.
- Show feedback after answer.
- Keep transcript available but secondary.
- Avoid clutter and fast visual changes.

Required WebSocket events to handle:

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

Frontend answer command:

```json
{
  "type": "teaching_answer",
  "activityId": "counting-2-001",
  "answer": "3"
}
```

Also update session start so the child ID and session UUID are sent:

```json
{
  "type": "session_start",
  "child_id": 1,
  "session_uuid": "..."
}
```

Acceptance checks:

- UI renders active topic and activity from a mock WebSocket event.
- Clicking an answer sends `teaching_answer`.
- Hint and repeat buttons send commands.
- Text fits on desktop and mobile.
- No layout overlap.
- Existing voice session controls still work.

Agent prompt:

```text
You are Agent D. Extend the React VoiceSessionPage into a child-friendly teaching UI. Add modular teaching components for current topic, activity, answer choices, hints, feedback, difficulty, and mastery. Handle the teaching WebSocket events and send answer/hint/repeat commands. Keep the UI calm, clear, and accessible. Validate with frontend build.
```

### Agent E: WebSocket and Session Integration

Mission:

Connect the Python teaching engine with the existing live session loop and dashboard reporter.

Files to inspect first:

- `src/bridge/ws_server.py`
- `src/perception/speech_to_text.py`
- `src/bridge/dashboard_reporter.py`
- `src/session/session_state.py`

Tasks:

- Extend `ws_server.py` to accept:

```text
teaching_answer
teaching_hint
teaching_repeat
```

- Route child UI answers into the Python teaching engine.
- Emit teaching events through the existing bridge.
- Attach `child_id` and `session_uuid` to the active session.
- Add teaching attempt summary to final session payload.
- Keep existing voice-only session behavior working.

Acceptance checks:

- Session start receives child ID and session UUID from frontend.
- Teaching activity event reaches UI.
- UI answer reaches Python engine.
- Python engine emits feedback and progress.
- End-session report includes learning progress.

Agent prompt:

```text
You are Agent E. Integrate the teaching engine into LaRa's WebSocket bridge and live session flow. Add answer, hint, and repeat commands. Ensure child ID and session UUID are correctly passed from React to Python. Emit teaching events to the UI and include teaching progress in the session report. Preserve existing voice session behavior.
```

### Agent F: Tests and Validation

Mission:

Build fast tests that prove the MVP flow works without needing camera, microphone, or real child interaction.

Test targets:

Python:

```text
tests/test_teaching_answer_evaluator.py
tests/test_teaching_mastery_policy.py
tests/test_teaching_engine_flow.py
```

Backend:

```text
TeachingPlannerService tests
TeachingProgressService tests
TeachingController tests where practical
```

Frontend:

```text
Vite build
Manual browser check with mock WebSocket events
```

End-to-end script:

```text
scripts/test_teaching_engine_mvp.py
```

MVP test flow:

```text
1. Create/fetch child.
2. Assign Counting topic.
3. Start teaching session.
4. Engine selects Counting.
5. Engine asks one counting question.
6. Test submits correct answer.
7. Engine updates progress.
8. Database shows attempt and mastery increase.
9. UI receives progress event.
```

Acceptance checks:

- Backend compiles.
- Frontend builds.
- Python tests pass.
- MVP end-to-end script passes with mock inputs.

Agent prompt:

```text
You are Agent F. Build validation coverage for the LaRa teaching engine MVP. Prioritize deterministic unit tests for answer evaluation, mastery policy, topic queue selection, and progress persistence. Add one mock end-to-end test that simulates Counting from topic selection to progress update. Do not require camera or microphone for tests.
```

### Agent G: Safety and Edge-Case Hardening

Mission:

Make the teaching engine safe for difficult runtime conditions.

Cases to handle:

- No assigned curriculum.
- Backend unavailable.
- Child gives no answer.
- Child answer is unclear.
- Child is frustrated.
- Child is disengaged.
- Topic is already mastered.
- Difficulty reaches min or max.
- Duplicate attempt submission.
- Session stops during activity.

Fallback behavior:

```text
No curriculum -> show gentle message and use safe default topic only if configured.
Backend unavailable -> continue local session but mark progress sync pending.
No answer -> repeat once, then simplify.
Unclear answer -> ask one simple clarification.
Frustrated -> pause escalation, simplify, offer break.
Disengaged -> pause teaching and re-engage.
Mastered -> update status and move next.
Duplicate attempt -> ignore or idempotently update once.
```

Acceptance checks:

- No crash in any listed case.
- No automatic difficulty escalation during uncertainty.
- Progress sync failures are logged and recoverable.
- UI never gets stuck in loading state.

Agent prompt:

```text
You are Agent G. Harden the LaRa teaching engine against runtime edge cases. Implement safe fallback behavior for missing curriculum, backend failure, silence, unclear answers, frustration, disengagement, duplicate attempts, and session stop. Keep all fallbacks calm and deterministic. Add tests for the most important cases.
```

### Agent H: Clinician Review UI

Mission:

Expose teaching progress clearly to clinicians and caregivers.

Files to inspect first:

- `dashboard/frontend/src/components/dashboard/ClinicalStudentSections.jsx`
- `dashboard/frontend/src/pages/dashboard/ClinicianStudentDetail.jsx`
- `dashboard/frontend/src/pages/FamilyDashboard.jsx`

Create or update:

```text
dashboard/frontend/src/components/teaching/TeachingProgressTable.jsx
dashboard/frontend/src/components/teaching/CurriculumAssignmentPanel.jsx
dashboard/frontend/src/components/teaching/TopicMasteryCards.jsx
```

Clinician view should show:

- Assigned topics.
- Topic status.
- Mastery percentage.
- Current difficulty.
- Attempts.
- Success rate.
- Last attempted.
- Recommended next topic.
- Topics needing review.

Acceptance checks:

- Clinician can see child topic progress.
- Family can see simple topic progress without clinical overload.
- UI uses existing dashboard style.
- No raw transcripts are shown as learning evidence.

Agent prompt:

```text
You are Agent H. Build the clinician and family teaching progress UI for LaRa. Reuse existing dashboard styles. Show assigned topics, mastery, difficulty, attempts, success rate, and last attempted date. Keep family view simpler than clinician view. Do not expose raw transcripts as learning evidence.
```

## Shared Event Contract

All agents should use this shared event shape.

### Topic Selected

```json
{
  "type": "teaching_topic_selected",
  "topic": "Counting",
  "curriculumArea": "Math",
  "difficulty": 1,
  "masteryPercentage": 0,
  "status": "IN_PROGRESS"
}
```

### Activity Started

```json
{
  "type": "teaching_activity_started",
  "activityId": "counting-1-001",
  "topic": "Counting",
  "difficulty": 1,
  "activityType": "MULTIPLE_CHOICE",
  "instruction": "How many stars do you see?",
  "visualItems": ["star", "star", "star"],
  "choices": ["1", "2", "3"],
  "masteryPercentage": 0
}
```

### Feedback

```json
{
  "type": "teaching_feedback",
  "activityId": "counting-1-001",
  "correct": true,
  "score": 1.0,
  "message": "Good counting. Let's try one more.",
  "nextAction": "NEXT_ACTIVITY"
}
```

### Progress Updated

```json
{
  "type": "teaching_progress_updated",
  "topic": "Counting",
  "difficulty": 2,
  "masteryPercentage": 45,
  "attemptCount": 5,
  "successRate": 80
}
```

### Topic Mastered

```json
{
  "type": "teaching_topic_mastered",
  "topic": "Counting",
  "masteryPercentage": 90,
  "nextTopic": "Shapes"
}
```

## Shared Backend Contract

### Queue Endpoint

```text
GET /api/teaching/children/{childId}/queue
```

### Attempt Endpoint

```text
POST /api/teaching/attempt
```

### Assignment Endpoint

```text
POST /api/teaching/children/{childId}/assign-topic
```

## Definition of Done for MVP

The 2-day MVP is complete when:

1. A child can have curriculum topics assigned.
2. The teaching engine can select the next topic.
3. The child UI shows one interactive activity.
4. The child can answer with a button or simple spoken answer.
5. The engine evaluates the answer deterministically.
6. Difficulty changes are logged and bounded from 1 to 5.
7. Progress is saved to `child_learning_progress`.
8. Attempts are saved to a teaching attempt table.
9. A mastered topic moves to the next assigned topic.
10. The clinician/family dashboard can show topic progress.
11. The system handles silence, frustration, no curriculum, and backend failure safely.

## Recommended MVP Scope

Do this first:

```text
Topic: Counting
Activity type: MULTIPLE_CHOICE
Difficulty levels: 1 to 5
Answer input: button click first, spoken answer second
Progress storage: backend attempt endpoint
UI: live teaching panel inside VoiceSessionPage
```

Do after MVP:

```text
Shapes
Vocabulary
Emotion recognition
Following instructions
Social scenarios
Curriculum upload
Prerequisite graph
Retention review
Clinician-pinned next topic
```

## Final Agent Instruction

Each agent must finish with:

```text
Files changed
What was implemented
How it was tested
Known limitations
Next handoff for another agent
```

No agent should claim the whole teaching engine is complete unless the full MVP definition of done is satisfied.
