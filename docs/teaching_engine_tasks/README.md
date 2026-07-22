# LaRa Teaching Engine Task Pack

Use these files as copy-ready prompts for implementation agents.

Recommended execution order for a 2-day sprint:

```text
Day 1 Morning
  TASK 01 - Backend curriculum queue
  TASK 02 - Backend attempt progress

Day 1 Afternoon
  TASK 03 - Python teaching engine core
  TASK 04 - Frontend child teaching panel

Day 2 Morning
  TASK 05 - WebSocket and session integration
  TASK 07 - Tests and MVP flow

Day 2 Afternoon
  TASK 06 - Clinician progress UI
  TASK 08 - Safety, fallback, and final polish
```

Parallel work:

```text
TASK 01 and TASK 02 can start together.
TASK 03 can start after TASK 01 queue contract is stable.
TASK 04 can start immediately with mock WebSocket events.
TASK 05 starts after TASK 03 and TASK 04 have event shapes.
TASK 07 starts as soon as any module lands.
TASK 06 starts after TASK 02 has progress API/data.
TASK 08 should run near the end after integration exists.
```

Core teaching flow:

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

Do not let the LLM decide correctness, mastery, topic movement, or difficulty. Those decisions must be deterministic.

## Task Files

- `TASK_01_backend_curriculum_queue.md`
- `TASK_02_backend_attempt_progress.md`
- `TASK_03_python_teaching_engine_core.md`
- `TASK_04_frontend_child_teaching_panel.md`
- `TASK_05_websocket_session_integration.md`
- `TASK_06_clinician_progress_ui.md`
- `TASK_07_tests_and_mvp_validation.md`
- `TASK_08_safety_fallback_polish.md`

## Handoff Rule

Every agent must end with:

```text
Files changed
What was implemented
How it was tested
Known limitations
Next handoff
```

## MVP Demo Path

The MVP should support this exact path:

```text
1. Assign Counting to a child.
2. Start a live session for that child.
3. Teaching engine selects Counting.
4. UI shows one counting question.
5. Child answers using a large answer button.
6. Engine evaluates the answer.
7. UI shows feedback.
8. Difficulty is held/increased/decreased by deterministic rule.
9. Progress is saved to the backend.
10. Clinician/family dashboard shows topic progress.
```

