package com.lara.dashboard.dto.teaching;

import lombok.Builder;
import lombok.Data;
import java.util.List;

@Data
@Builder
public class TeachingQueueResponse {
    private Long childId;
    private TeachingTopicResponse activeTopic;
    private List<TeachingTopicResponse> upNext;
    private String message;
}
