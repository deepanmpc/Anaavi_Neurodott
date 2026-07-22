package com.lara.dashboard.dto.teaching;

import lombok.Data;

@Data
public class TeachingAttemptRequest {
    private Long childId;
    private String sessionUuid;
    private Long assignmentId;
    private String topicName;
    private String curriculumArea;
    private String activityId;
    private String activityType;
    private Integer difficulty;
    private Boolean correct;
    private Double score;
    private Boolean hintUsed;
    private Integer attemptNumber;
    private Double engagementScore;
    private String mood;
}
