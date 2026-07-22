# TASK 03 - Python Teaching Engine Core

## Copy-Ready Prompt

```text
You are Agent 03 for the LaRa teaching engine. Build the Python teaching engine module. Keep all teaching decisions deterministic. The LLM can only render child-friendly wording from structured teaching actions. Implement curriculum loading, topic selection, activity generation, answer evaluation, difficulty adaptation, progress posting, and WebSocket event payloads. Start with Counting, Shapes, and Vocabulary. Add focused tests for evaluator and mastery policy.
```

## Goal

Create a Python module that controls this flow:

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

## Files To Inspect First

```text
src/session/session_state.py
src/memory/learning_progress.py
src/memory/user_memory.py
src/bridge/ws_server.py
src/bridge/dashboard_reporter.py
src/perception/speech_to_text.py
config/config.yaml
```

## Files To Create

```text
src/teaching/__init__.py
src/teaching/teaching_state.py
src/teaching/curriculum_client.py
src/teaching/activity_generator.py
src/teaching/answer_evaluator.py
src/teaching/mastery_policy.py
src/teaching/teaching_engine.py
```

## State Machine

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

## MVP Topic Support

```text
Counting
Shapes
Vocabulary
```

## MVP Activity Types

```text
MULTIPLE_CHOICE
YES_NO
COUNT_OBJECTS
SIMPLE_SPOKEN_ANSWER
```

## Implementation Steps

1. Create `TeachingState` dataclass.
2. Create `CurriculumClient` that calls backend queue and attempt APIs.
3. Create `ActivityGenerator` with deterministic templates.
4. Create `AnswerEvaluator` with deterministic exact/normalized matching.
5. Create `MasteryPolicy` for local difficulty decision.
6. Create `TeachingEngine` orchestrator.
7. Add event payload builder methods.
8. Add simple tests.

## Activity Event Shape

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

Do not send `expectedAnswer` to the frontend.

## Answer Evaluation

Rules:

```text
Normalize answer:
- lowercase
- trim whitespace
- map spoken numbers one-ten to digits
- remove punctuation

Correct:
- exact match for multiple choice/counting
- allow known aliases for yes/no
- no LLM grading in MVP
```

## Difficulty Rules

Increase:

```text
3 correct attempts in a row
mood is neutral or happy
engagement >= 0.45
hint dependency is low
not locked
```

Hold:

```text
mixed success
correct with hint
low confidence mood signal
```

Decrease:

```text
2 failed attempts in a row
mood is frustrated or sad
engagement < 0.30
repeated silence
```

## Progress Posting

After each evaluated answer, post to:

```text
POST /api/teaching/attempt
```

If backend is unavailable:

```text
Store pending attempt in memory for session.
Emit UI warning only as "Progress will sync later."
Do not crash the session.
```

## Acceptance Checks

- Engine loads queue from backend.
- Engine can fall back to safe local Counting if backend is unavailable.
- Engine produces one activity.
- Engine evaluates a correct and incorrect answer.
- Engine changes difficulty only by deterministic rules.
- Engine builds WebSocket events.
- Engine posts attempt result to backend.
- Tests pass.

