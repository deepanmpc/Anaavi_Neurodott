# TASK 07 - Tests And MVP Validation

## Copy-Ready Prompt

```text
You are Agent 07 for the LaRa teaching engine. Build validation coverage for the MVP. Prioritize deterministic unit tests for answer evaluation, mastery policy, topic queue selection, progress persistence, and one mock end-to-end Counting flow. Tests must not require camera, microphone, or a real child interaction.
```

## Goal

Prove the teaching engine MVP works without physical hardware.

## Python Tests

Create:

```text
tests/test_teaching_answer_evaluator.py
tests/test_teaching_mastery_policy.py
tests/test_teaching_engine_flow.py
```

If the repo test layout prefers `src/.../tests`, follow existing local convention.

Test:

```text
spoken number normalization
multiple-choice correctness
incorrect answer handling
hint penalty
difficulty increase
difficulty decrease
difficulty hold
backend failure fallback
```

## Backend Tests

Create tests for:

```text
TeachingPlannerService
TeachingProgressService
TeachingController where practical
```

Test:

```text
topic assignment
default assignment
queue selection
attempt persistence
duplicate attempt idempotency
mastery calculation
assignment mastered transition
```

## Frontend Validation

Run:

```text
npm run build
```

Manual/mock checks:

```text
Teaching panel renders from mock activity event.
Answer button sends teaching_answer.
Hint button sends teaching_hint.
Repeat button sends teaching_repeat.
No layout overlap.
```

## MVP End-To-End Script

Create if useful:

```text
scripts/test_teaching_engine_mvp.py
```

Flow:

```text
1. Fetch or assume child ID 1.
2. Assign Counting.
3. Fetch queue.
4. Start Python teaching engine with mock bridge.
5. Engine selects Counting.
6. Engine creates counting question.
7. Submit correct answer.
8. Engine posts attempt.
9. Progress increases.
10. Event payloads match frontend contract.
```

## Acceptance Checks

- Backend compiles.
- Python tests pass.
- Frontend builds.
- MVP test flow passes with mocks.
- Tests do not require camera/microphone.
- Failures show clear messages.

