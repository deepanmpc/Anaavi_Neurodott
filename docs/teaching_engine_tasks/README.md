# LaRa Teaching Engine Task Pack

Use these files as copy-ready prompts for implementation agents.

## Phase 2: Session Experience And Parent Curriculum

The first eight tasks build the teaching engine. These Phase 2 tasks make that
engine feel like a polished live learning experience and let a parent choose
between LaRa's default curriculum and a reviewed custom curriculum before a
session starts.

The design reference is an original, child-friendly AI conversation surface:
calm dark glass, a responsive LaRa presence, clear teaching activities, and a
real message history. It may take mood inspiration from voice AI products, but
must not copy any product's brand, logo, or exact UI.

### Phase 2 Two-Day Order

```text
Day 1 morning
  TASK 09 - Session design system
  TASK 12 - Custom curriculum domain and API

Day 1 afternoon
  TASK 10 - Glass live-session experience
  TASK 13 - Curriculum extraction and review pipeline

Day 2 morning
  TASK 11 - Message history
  TASK 14 - Parent curriculum experience

Day 2 afternoon
  TASK 15 - Selected-curriculum session engine
  TASK 16 - End-to-end verification and polish
```

### Phase 2 Dependencies

```text
TASK 09 -> TASK 10 -> TASK 11
TASK 12 -> TASK 13 -> TASK 14 -> TASK 15 -> TASK 16
TASK 10 -------------------------------> TASK 16
TASK 11 -------------------------------> TASK 16
```

### Non-Negotiable Product Rules

- Keep the current teaching decisions deterministic. A custom curriculum is a
  content source, not permission for an LLM to decide correctness, difficulty,
  mastery, or topic movement.
- A parent must review extracted topics before they can be used in a session.
- A child receives exactly one active topic and one activity at a time.
- A selected custom curriculum must be isolated to its owner and child. It must
  never be accidentally merged into the global default topic catalogue.
- Do not send server filesystem paths to the browser or use `Map<String,
  Object>` as the public curriculum API contract.
- Preserve the current voice, WebSocket, mood, vision, teaching-progress, and
  end-session flows.
- The live transcript is a child-facing conversation history. Do not show
  hidden evaluation details or raw confidence values in it.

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
- `TASK_09_session_design_system.md`
- `TASK_10_glass_live_session.md`
- `TASK_11_message_history.md`
- `TASK_12_custom_curriculum_domain_api.md`
- `TASK_13_custom_curriculum_parser.md`
- `TASK_14_parent_curriculum_experience.md`
- `TASK_15_selected_curriculum_session_engine.md`
- `TASK_16_session_curriculum_qa.md`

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
