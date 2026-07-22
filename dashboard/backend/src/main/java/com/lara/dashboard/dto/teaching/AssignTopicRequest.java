package com.lara.dashboard.dto.teaching;

import lombok.Data;

@Data
public class AssignTopicRequest {
    private Long topicId;
    private String notes;
}
