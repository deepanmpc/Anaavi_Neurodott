package com.lara.dashboard.controller;

import com.lara.dashboard.dto.teaching.AssignTopicRequest;
import com.lara.dashboard.dto.teaching.TeachingAttemptRequest;
import com.lara.dashboard.dto.teaching.TeachingAttemptResponse;
import com.lara.dashboard.dto.teaching.TeachingQueueResponse;
import com.lara.dashboard.entity.CurriculumTopic;
import com.lara.dashboard.service.TeachingPlannerService;
import com.lara.dashboard.service.TeachingProgressService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/teaching")
@RequiredArgsConstructor
public class TeachingController {

    private final TeachingPlannerService teachingPlannerService;
    private final TeachingProgressService teachingProgressService;

    @GetMapping("/topics")
    public ResponseEntity<List<CurriculumTopic>> getTopics() {
        return ResponseEntity.ok(teachingPlannerService.getActiveTopics());
    }

    @GetMapping("/children/{childId}/queue")
    public ResponseEntity<TeachingQueueResponse> getQueue(@PathVariable Long childId) {
        return ResponseEntity.ok(teachingPlannerService.getQueueForChild(childId));
    }

    @GetMapping("/children/{childId}/progress")
    public ResponseEntity<List<Map<String, Object>>> getProgress(@PathVariable Long childId) {
        return ResponseEntity.ok(teachingProgressService.getTeachingProgress(childId));
    }

    @PostMapping("/children/{childId}/assign-topic")
    public ResponseEntity<?> assignTopic(@PathVariable Long childId, @RequestBody AssignTopicRequest request) {
        teachingPlannerService.assignTopic(childId, request.getTopicId(), request.getNotes());
        return ResponseEntity.ok(Map.of("message", "Topic assigned successfully"));
    }

    @PostMapping("/children/{childId}/assign-default-topics")
    public ResponseEntity<?> assignDefaultTopics(@PathVariable Long childId) {
        teachingPlannerService.assignDefaultTopics(childId);
        return ResponseEntity.ok(Map.of("message", "Default topics assigned successfully"));
    }

    @PostMapping("/attempt")
    public ResponseEntity<TeachingAttemptResponse> recordAttempt(@RequestBody TeachingAttemptRequest request) {
        return ResponseEntity.ok(teachingProgressService.processAttempt(request));
    }
}
