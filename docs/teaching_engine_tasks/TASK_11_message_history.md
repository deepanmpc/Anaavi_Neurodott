# TASK 11 - Message History

## Copy-Ready Prompt

```text
You are Agent 11 for LaRa. Add a durable, child-safe conversation history to
the live voice teaching session. It must show messages from LaRa and the child
in chronological order during a session, survive a page refresh where session
data is available, and remain viewable after the session ends. Reuse the
existing session-turn data where practical. Do not expose private diagnostic
fields, expected answers, scoring details, or raw model data to the child.
```

## Current Facts

- `VoiceSessionPage.jsx` already stores an in-memory `transcript` array from
  `transcript` and `lara_response` WebSocket messages.
- The backend persists `child_utterance` and `lara_response` in
  `SessionTurnMetric` after ingestion.
- `DashboardAPIController` has a protected session replay endpoint, but it is
  addressed by database session ID rather than the browser's session UUID.

## Ownership

Create the reusable UI and the smallest backend adapter needed for a session
UUID lookup. Do not change mastery or curriculum logic.

```text
dashboard/frontend/src/components/voice/ConversationHistory.jsx
dashboard/frontend/src/components/voice/conversationHistory.css
dashboard/frontend/src/pages/voice/VoiceSessionPage.jsx
dashboard/backend/src/main/java/com/lara/dashboard/controller/FamilyController.java
dashboard/backend/src/main/java/com/lara/dashboard/service/SessionService.java
dashboard/backend/src/main/java/com/lara/dashboard/dto/SessionConversationResponse.java
dashboard/backend/src/test/... appropriate controller/service test
```

Follow the repository's existing DTO and authorization conventions. Do not
return `Map<String, Object>` to the frontend for this new API.

## Required Contract

Create a protected endpoint equivalent to:

```text
GET /api/family/sessions/{sessionUuid}/conversation
```

Response shape:

```json
{
  "sessionUuid": "d3984dd2-bf10-4eb4-b948-5a6aca8b0d72",
  "status": "IN_PROGRESS",
  "messages": [
    {
      "id": "turn-4-child",
      "speaker": "child",
      "text": "Three",
      "timestamp": "2026-07-22T12:20:10Z"
    },
    {
      "id": "turn-4-lara",
      "speaker": "lara",
      "text": "That is right. There are three stars.",
      "timestamp": "2026-07-22T12:20:12Z"
    }
  ]
}
```

Return only messages with nonblank display text, ordered by timestamp and turn.
Authorize that the authenticated family user can access the session's child.
Return a clear empty list for a session that is still live but has not yet
persisted turns. Never leak another child's transcript.

## Frontend Behavior

- On page load, request conversation history by `sessionUuid`; merge it with
  incoming WebSocket messages using stable message IDs/deduplication.
- Do not display duplicate LaRa responses when both `lara_response` and
  `transcript` describe the same reply.
- Keep the newest message in view unless the user has manually scrolled up.
  When scrolled up, show a small `New messages` jump control.
- Render speaker labels, timestamps, and visually distinct but accessible
  message bubbles. Do not rely on color alone.
- Present the history in the `session-history-region` reserved by Task 10.
  On mobile it must work inside the page's history sheet/tab.
- Keep final history visible under the end-session summary; do not clear it in
  `endSession`.
- Use an empty state such as `LaRa is ready to begin the conversation.`

## Persistence Rule

Do not create another message database table unless the existing
`SessionTurnMetric` fields genuinely cannot represent the replay. The MVP can
reconstruct a display message stream from those fields. If live persistence is
not available until session end, preserve the in-memory transcript during the
open session and hydrate after refresh once data exists.

## Acceptance Checks

```text
- Live child and LaRa messages appear in order.
- Refreshing a completed session reloads the stored conversation.
- A family user cannot fetch another child's conversation.
- Empty, loading, and failed history states are understandable and nonblocking.
- End-session summary does not erase the history.
- Frontend build and focused backend tests pass.
```

## Handoff

```text
Files changed
Endpoint and response contract
History merging/deduplication behavior
Authorization and test evidence
Known limitations
Handoff notes for Agent 16
```
