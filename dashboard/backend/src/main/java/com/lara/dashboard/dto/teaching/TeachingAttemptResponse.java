package com.lara.dashboard.dto.teaching;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class TeachingAttemptResponse {
    private Long childId;
    private String topicName;
    private Boolean correct;
    private Double score;
    private Integer currentDifficulty;
    private Integer masteryPercentage;
    private String masteryStatus;
    private Integer attemptCount;
    private Integer successCount;
    private Double successRate;
    private Boolean topicMastered;
}
