# TASK 02 - Backend Attempt Progress

## Copy-Ready Prompt

```text
You are Agent 02 for the LaRa teaching engine. Build backend teaching attempt persistence and progress updates. Create a TeachingAttemptEvent entity and TeachingProgressService. Add POST /api/teaching/attempt. Update ChildLearningProgress and ChildCurriculumAssignment deterministically. Do not let the LLM influence correctness, mastery, topic movement, or difficulty. Validate with Maven compile/tests.
```

## Goal

Persist every evaluated teaching attempt and update the child's topic progress.

## Files To Inspect First

```text
dashboard/backend/src/main/java/com/lara/dashboard/entity/ChildLearningProgress.java
dashboard/backend/src/main/java/com/lara/dashboard/entity/ChildCurriculumAssignment.java
dashboard/backend/src/main/java/com/lara/dashboard/enums/CurriculumAssignmentStatus.java
dashboard/backend/src/main/java/com/lara/dashboard/service/SessionIngestionService.java
dashboard/backend/src/main/java/com/lara/dashboard/repository/ChildLearningProgressRepository.java
```

## Files To Create Or Update

```text
dashboard/backend/src/main/java/com/lara/dashboard/entity/TeachingAttemptEvent.java
dashboard/backend/src/main/java/com/lara/dashboard/repository/TeachingAttemptEventRepository.java
dashboard/backend/src/main/java/com/lara/dashboard/service/TeachingProgressService.java
dashboard/backend/src/main/java/com/lara/dashboard/controller/TeachingController.java
dashboard/backend/src/main/java/com/lara/dashboard/dto/teaching/TeachingAttemptRequest.java
dashboard/backend/src/main/java/com/lara/dashboard/dto/teaching/TeachingAttemptResponse.java
```

## Required Endpoint

```text
POST /api/teaching/attempt
```

## Attempt Request Shape

```json
{
  "childId": 1,
  "sessionUuid": "session-uuid",
  "assignmentId": 10,
  "topicName": "Counting",
  "curriculumArea": "Math",
  "activityId": "counting-1-001",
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

## Attempt Entity Fields

Recommended fields:

```text
id
child
assignment
sessionUuid
topicName
curriculumArea
activityId
activityType
difficulty
correct
score
hintUsed
attemptNumber
engagementScore
mood
createdAt
```

Add a duplicate guard using:

```text
child_id + session_uuid + activity_id + attempt_number
```

If duplicate request arrives, return the existing progress response without double-counting.

## Progress Update Rules

```text
attempt_count += 1
success_count += 1 only if correct=true and score >= 0.8
failure_count = attempt_count - success_count
success_rate = success_count / attempt_count
current_difficulty = request.difficulty
peak_difficulty_reached = max(existing peak, request.difficulty)
last_attempted_at = now
last_success_at = now only on success
```

Mastery formula for MVP:

```text
base = success_rate * 70
difficulty_bonus = peak_difficulty_reached / topic_max_difficulty * 20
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

Assignment status:

```text
If mastery >= 90 -> MASTERED and masteredAt = now
Else if attempt_count > 0 -> IN_PROGRESS
Else -> NOT_STARTED
```

## Response Shape

```json
{
  "childId": 1,
  "topicName": "Counting",
  "correct": true,
  "score": 1.0,
  "currentDifficulty": 2,
  "masteryPercentage": 45,
  "masteryStatus": "IN_PROGRESS",
  "attemptCount": 5,
  "successCount": 4,
  "successRate": 0.8,
  "topicMastered": false
}
```

## Acceptance Checks

- Attempt event is stored.
- Duplicate attempt does not double-count.
- `child_learning_progress` is created if missing.
- Existing progress is updated if present.
- Repeated correct attempts increase mastery.
- Repeated incorrect attempts do not increase mastery.
- Assignment becomes `MASTERED` at threshold.
- Backend compiles.

