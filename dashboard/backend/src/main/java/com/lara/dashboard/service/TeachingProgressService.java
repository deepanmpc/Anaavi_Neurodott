package com.lara.dashboard.service;

import com.lara.dashboard.dto.teaching.TeachingAttemptRequest;
import com.lara.dashboard.dto.teaching.TeachingAttemptResponse;
import com.lara.dashboard.entity.Child;
import com.lara.dashboard.entity.ChildCurriculumAssignment;
import com.lara.dashboard.entity.ChildLearningProgress;
import com.lara.dashboard.entity.TeachingAttemptEvent;
import com.lara.dashboard.enums.CurriculumAssignmentStatus;
import com.lara.dashboard.repository.ChildCurriculumAssignmentRepository;
import com.lara.dashboard.repository.ChildLearningProgressRepository;
import com.lara.dashboard.repository.ChildRepository;
import com.lara.dashboard.repository.TeachingAttemptEventRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class TeachingProgressService {

    private final TeachingAttemptEventRepository attemptEventRepository;
    private final ChildLearningProgressRepository progressRepository;
    private final ChildCurriculumAssignmentRepository assignmentRepository;
    private final ChildRepository childRepository;

    public List<Map<String, Object>> getTeachingProgress(Long childId) {
        List<ChildLearningProgress> progressList = progressRepository.findByChildId(childId);
        return progressList.stream().map(p -> {
            Map<String, Object> map = new java.util.LinkedHashMap<>();
            map.put("topicName", p.getConceptName());
            map.put("area", p.getCurriculumArea());
            map.put("masteryPercentage", p.getMasteryPercentage());
            map.put("masteryStatus", p.getMasteryStatus());
            map.put("currentDifficulty", p.getCurrentDifficulty());
            map.put("peakDifficulty", p.getPeakDifficultyReached());
            map.put("attemptCount", p.getAttemptCount());
            map.put("successCount", p.getSuccessCount());
            map.put("successRate", p.getSuccessRate());
            map.put("lastAttemptedAt", p.getLastAttemptedAt());
            return map;
        }).collect(java.util.stream.Collectors.toList());
    }

    public TeachingAttemptResponse processAttempt(TeachingAttemptRequest request) {
        Child child = childRepository.findById(request.getChildId())
                .orElseThrow(() -> new RuntimeException("Child not found"));
        
        ChildCurriculumAssignment assignment = assignmentRepository.findById(request.getAssignmentId())
                .orElseThrow(() -> new RuntimeException("Assignment not found"));

        // Duplicate guard
        if (attemptEventRepository.existsByChildIdAndSessionUuidAndActivityIdAndAttemptNumber(
                request.getChildId(), request.getSessionUuid(), request.getActivityId(), request.getAttemptNumber())) {
            return buildResponseFromExisting(child, request.getTopicName(), assignment);
        }

        // Save Attempt Event
        TeachingAttemptEvent event = TeachingAttemptEvent.builder()
                .child(child)
                .assignment(assignment)
                .sessionUuid(request.getSessionUuid())
                .topicName(request.getTopicName())
                .curriculumArea(request.getCurriculumArea())
                .activityId(request.getActivityId())
                .activityType(request.getActivityType())
                .difficulty(request.getDifficulty())
                .correct(request.getCorrect())
                .score(request.getScore())
                .hintUsed(request.getHintUsed())
                .attemptNumber(request.getAttemptNumber())
                .engagementScore(request.getEngagementScore())
                .mood(request.getMood())
                .build();
        attemptEventRepository.save(event);

        // Update Progress
        ChildLearningProgress progress = progressRepository.findByChildIdAndConceptName(child.getId(), request.getTopicName())
                .orElse(ChildLearningProgress.builder()
                        .child(child)
                        .conceptName(request.getTopicName())
                        .curriculumArea(request.getCurriculumArea())
                        .build());

        if (progress.getFirstAttemptedAt() == null) {
            progress.setFirstAttemptedAt(LocalDateTime.now());
        }

        int attemptCount = (progress.getAttemptCount() == null ? 0 : progress.getAttemptCount()) + 1;
        progress.setAttemptCount(attemptCount);

        int successCount = progress.getSuccessCount() == null ? 0 : progress.getSuccessCount();
        if (request.getCorrect() != null && request.getCorrect() && request.getScore() != null && request.getScore() >= 0.8) {
            successCount += 1;
            progress.setLastSuccessAt(LocalDateTime.now());
        }
        progress.setSuccessCount(successCount);
        
        progress.setFailureCount(attemptCount - successCount);

        double successRate = (double) successCount / attemptCount;
        progress.setSuccessRate(BigDecimal.valueOf(successRate).setScale(4, RoundingMode.HALF_UP));

        int currentDifficulty = request.getDifficulty() != null ? request.getDifficulty() : 1;
        progress.setCurrentDifficulty(currentDifficulty);

        int peakDifficulty = progress.getPeakDifficultyReached() != null ? progress.getPeakDifficultyReached() : 1;
        if (currentDifficulty > peakDifficulty) {
            peakDifficulty = currentDifficulty;
        }
        progress.setPeakDifficultyReached(peakDifficulty);

        progress.setLastAttemptedAt(LocalDateTime.now());

        // Mastery calculation
        int maxDiff = assignment.getTopic().getDifficultyMax() != null ? assignment.getTopic().getDifficultyMax() : 5;
        if (maxDiff < 1) maxDiff = 1;
        
        double base = successRate * 70;
        double diffBonus = ((double) peakDifficulty / maxDiff) * 20;
        int consistencyBonus = (Math.min(successCount, 5) * 10) / 5;
        
        int masteryRaw = (int) (base + diffBonus + consistencyBonus);
        int mastery = Math.min(100, masteryRaw);

        progress.setMasteryPercentage(BigDecimal.valueOf(mastery).setScale(2, RoundingMode.HALF_UP));

        String masteryStatus = getMasteryStatus(mastery);
        progress.setMasteryStatus(masteryStatus);

        progressRepository.save(progress);

        // Update Assignment
        boolean assignmentUpdated = false;
        if (mastery >= 90) {
            if (assignment.getStatus() != CurriculumAssignmentStatus.MASTERED) {
                assignment.setStatus(CurriculumAssignmentStatus.MASTERED);
                assignment.setMasteredAt(LocalDateTime.now());
                assignmentUpdated = true;
            }
        } else if (attemptCount > 0) {
            if (assignment.getStatus() != CurriculumAssignmentStatus.IN_PROGRESS) {
                assignment.setStatus(CurriculumAssignmentStatus.IN_PROGRESS);
                assignmentUpdated = true;
            }
        }
        
        if (assignment.getCurrentDifficulty() == null || !assignment.getCurrentDifficulty().equals(currentDifficulty)) {
            assignment.setCurrentDifficulty(currentDifficulty);
            assignmentUpdated = true;
        }
        
        if (assignmentUpdated) {
            assignmentRepository.save(assignment);
        }

        return TeachingAttemptResponse.builder()
                .childId(child.getId())
                .topicName(request.getTopicName())
                .correct(request.getCorrect())
                .score(request.getScore())
                .currentDifficulty(currentDifficulty)
                .masteryPercentage(mastery)
                .masteryStatus(masteryStatus)
                .attemptCount(attemptCount)
                .successCount(successCount)
                .successRate(successRate)
                .topicMastered(mastery >= 90)
                .build();
    }

    private String getMasteryStatus(int mastery) {
        if (mastery < 25) return "NOT_STARTED";
        if (mastery < 75) return "IN_PROGRESS";
        if (mastery < 90) return "NEAR_MASTERY";
        return "MASTERED";
    }

    private TeachingAttemptResponse buildResponseFromExisting(Child child, String topicName, ChildCurriculumAssignment assignment) {
        ChildLearningProgress progress = progressRepository.findByChildIdAndConceptName(child.getId(), topicName)
                .orElse(new ChildLearningProgress());

        int mastery = progress.getMasteryPercentage() != null ? progress.getMasteryPercentage().intValue() : 0;
        double successRate = progress.getSuccessRate() != null ? progress.getSuccessRate().doubleValue() : 0.0;

        return TeachingAttemptResponse.builder()
                .childId(child.getId())
                .topicName(topicName)
                .correct(null)
                .score(null)
                .currentDifficulty(progress.getCurrentDifficulty())
                .masteryPercentage(mastery)
                .masteryStatus(progress.getMasteryStatus())
                .attemptCount(progress.getAttemptCount())
                .successCount(progress.getSuccessCount())
                .successRate(successRate)
                .topicMastered(mastery >= 90)
                .build();
    }
}
