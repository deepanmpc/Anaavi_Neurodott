package com.lara.dashboard.dto.teaching;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class TeachingTopicResponse {
    private Long assignmentId;
    private Long topicId;
    private String name;
    private String area;
    private String description;
    private Integer difficultyMin;
    private Integer difficultyMax;
    private Integer currentDifficulty;
    private Integer masteryPercentage;
    private String status;
}
