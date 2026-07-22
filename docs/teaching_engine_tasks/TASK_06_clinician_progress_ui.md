# TASK 06 - Clinician And Family Progress UI

## Copy-Ready Prompt

```text
You are Agent 06 for the LaRa teaching engine. Build the clinician and family teaching progress UI. Reuse existing dashboard styles. Show assigned topics, mastery, difficulty, attempts, success rate, last attempted date, and recommended next topic. Keep family view simpler than clinician view. Do not expose raw transcripts as learning evidence. Validate with frontend build.
```

## Goal

Let clinicians and caregivers see what the teaching engine is doing and how the child is progressing.

## Files To Inspect First

```text
dashboard/frontend/src/components/dashboard/ClinicalStudentSections.jsx
dashboard/frontend/src/pages/dashboard/ClinicianStudentDetail.jsx
dashboard/frontend/src/pages/FamilyDashboard.jsx
dashboard/frontend/src/services/api.js
dashboard/backend/src/main/java/com/lara/dashboard/controller/DashboardAPIController.java
dashboard/backend/src/main/java/com/lara/dashboard/service/ChildAnalyticsService.java
```

## Files To Create Or Update

```text
dashboard/frontend/src/components/teaching/TeachingProgressTable.jsx
dashboard/frontend/src/components/teaching/CurriculumAssignmentPanel.jsx
dashboard/frontend/src/components/teaching/TopicMasteryCards.jsx
dashboard/frontend/src/components/dashboard/ClinicalStudentSections.jsx
dashboard/frontend/src/pages/FamilyDashboard.jsx
```

Backend helper endpoint if needed:

```text
GET /api/teaching/children/{childId}/progress
```

## Clinician View

Show:

```text
Assigned topics
Status
Mastery percentage
Current difficulty
Peak difficulty
Attempt count
Success count
Success rate
Last attempted
Recommended next topic
Topics needing review
```

## Family View

Show simpler:

```text
Current topic
Progress bar
Recent success
Next topic
Practice streak
```

Avoid clinical terms unless already used by the dashboard.

## UI Rules

- Reuse existing dashboard visual language.
- Do not create a marketing-style page.
- Do not show raw transcripts as learning evidence.
- Keep tables readable on smaller screens.
- Use progress bars and status labels.
- Avoid noisy animations.

## Acceptance Checks

- Clinician can see topic progress.
- Family can see simple topic progress.
- Progress values match backend data.
- No raw child utterance transcript is displayed in teaching progress.
- Frontend build passes.

