# TASK 01 - Backend Curriculum Queue

## Copy-Ready Prompt

```text
You are Agent 01 for the LaRa teaching engine. Build the Spring Boot backend curriculum queue APIs. Use existing CurriculumTopic and ChildCurriculumAssignment models. Keep the logic deterministic. Implement topic list, child topic assignment, default topic assignment, and child queue endpoints. Do not modify unrelated dashboard APIs. Validate with Maven compile/tests.
```

## Goal

Make the backend able to answer:

```text
What topics are available?
Which topics are assigned to this child?
Which topic should the teaching engine work on now?
What topic comes next?
```

## Files To Inspect First

```text
dashboard/backend/src/main/java/com/lara/dashboard/entity/CurriculumTopic.java
dashboard/backend/src/main/java/com/lara/dashboard/entity/ChildCurriculumAssignment.java
dashboard/backend/src/main/java/com/lara/dashboard/enums/CurriculumAssignmentStatus.java
dashboard/backend/src/main/java/com/lara/dashboard/repository/CurriculumTopicRepository.java
dashboard/backend/src/main/java/com/lara/dashboard/repository/ChildCurriculumAssignmentRepository.java
dashboard/backend/src/main/java/com/lara/dashboard/controller/ChildController.java
dashboard/backend/src/main/java/com/lara/dashboard/seeder/CurriculumTopicSeeder.java
```

## Files To Create Or Update

```text
dashboard/backend/src/main/java/com/lara/dashboard/controller/TeachingController.java
dashboard/backend/src/main/java/com/lara/dashboard/service/TeachingPlannerService.java
dashboard/backend/src/main/java/com/lara/dashboard/dto/teaching/TeachingTopicResponse.java
dashboard/backend/src/main/java/com/lara/dashboard/dto/teaching/TeachingQueueResponse.java
dashboard/backend/src/main/java/com/lara/dashboard/dto/teaching/AssignTopicRequest.java
dashboard/backend/src/main/java/com/lara/dashboard/repository/ChildCurriculumAssignmentRepository.java
```

## Required Endpoints

```text
GET  /api/teaching/topics
GET  /api/teaching/children/{childId}/queue
POST /api/teaching/children/{childId}/assign-topic
POST /api/teaching/children/{childId}/assign-default-topics
```

## Implementation Steps

1. Add DTOs for topic, queue, and assignment request.
2. Add repository methods needed for deterministic sorting.
3. Implement `TeachingPlannerService`.
4. Implement `TeachingController`.
5. Ensure security annotations match existing child/analytics endpoints if needed.
6. Return clear empty-state response when no topics are assigned.
7. Compile the backend.

## Queue Selection Rules

```text
1. Prefer an IN_PROGRESS assignment.
2. Else pick the oldest NOT_STARTED assignment.
3. Ignore MASTERED topics.
4. Ignore PAUSED topics unless no other option exists.
5. Clamp current difficulty between topic difficultyMin and difficultyMax.
6. Return upNext as the remaining NOT_STARTED topics in assigned order.
```

## Response Shape

```json
{
  "childId": 1,
  "activeTopic": {
    "assignmentId": 10,
    "topicId": 1,
    "name": "Counting",
    "area": "Math",
    "description": "Number counting and recognition",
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
  ],
  "message": null
}
```

Empty response:

```json
{
  "childId": 1,
  "activeTopic": null,
  "upNext": [],
  "message": "No curriculum topics assigned."
}
```

## Acceptance Checks

- `GET /api/teaching/topics` returns active seeded topics.
- A topic can be assigned to a child.
- Default topics can be assigned to a child.
- Queue returns exactly one active topic.
- Queue is deterministic across repeated calls.
- No LLM logic is introduced.
- Backend compiles.

