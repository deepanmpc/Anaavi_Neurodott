package com.lara.dashboard.service;

import com.lara.dashboard.dto.teaching.TeachingQueueResponse;
import com.lara.dashboard.dto.teaching.TeachingTopicResponse;
import com.lara.dashboard.entity.Child;
import com.lara.dashboard.entity.ChildCurriculumAssignment;
import com.lara.dashboard.entity.ChildLearningProgress;
import com.lara.dashboard.entity.CurriculumTopic;
import com.lara.dashboard.enums.CurriculumAssignmentStatus;
import com.lara.dashboard.repository.ChildCurriculumAssignmentRepository;
import com.lara.dashboard.repository.ChildLearningProgressRepository;
import com.lara.dashboard.repository.ChildRepository;
import com.lara.dashboard.repository.CurriculumTopicRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TeachingPlannerService {

    private final CurriculumTopicRepository topicRepository;
    private final ChildCurriculumAssignmentRepository assignmentRepository;
    private final ChildRepository childRepository;
    private final ChildLearningProgressRepository progressRepository;

    public List<CurriculumTopic> getActiveTopics() {
        return topicRepository.findByIsActiveTrue();
    }

    public void assignTopic(Long childId, Long topicId, String notes) {
        if (assignmentRepository.existsByChildIdAndTopicId(childId, topicId)) {
            return; // Already assigned
        }
        Child child = childRepository.findById(childId)
                .orElseThrow(() -> new RuntimeException("Child not found"));
        CurriculumTopic topic = topicRepository.findById(topicId)
                .orElseThrow(() -> new RuntimeException("Topic not found"));

        ChildCurriculumAssignment assignment = ChildCurriculumAssignment.builder()
                .child(child)
                .topic(topic)
                .notes(notes)
                .status(CurriculumAssignmentStatus.NOT_STARTED)
                .currentDifficulty(topic.getDifficultyMin())
                .build();
        assignmentRepository.save(assignment);
    }

    public void assignDefaultTopics(Long childId) {
        Child child = childRepository.findById(childId)
                .orElseThrow(() -> new RuntimeException("Child not found"));

        List<CurriculumTopic> topics = getActiveTopics();
        for (CurriculumTopic topic : topics) {
            if (topic.getName().equals("Counting") || topic.getName().equals("Shapes") || topic.getName().equals("Vocabulary")) {
                if (!assignmentRepository.existsByChildIdAndTopicId(childId, topic.getId())) {
                    ChildCurriculumAssignment assignment = ChildCurriculumAssignment.builder()
                            .child(child)
                            .topic(topic)
                            .status(CurriculumAssignmentStatus.NOT_STARTED)
                            .currentDifficulty(topic.getDifficultyMin())
                            .build();
                    assignmentRepository.save(assignment);
                }
            }
        }
    }

    public TeachingQueueResponse getQueueForChild(Long childId) {
        List<ChildCurriculumAssignment> assignments = assignmentRepository.findByChildIdOrderByAssignedAtAsc(childId);
        if (assignments.isEmpty()) {
            return TeachingQueueResponse.builder()
                    .childId(childId)
                    .activeTopic(null)
                    .upNext(new ArrayList<>())
                    .message("No curriculum topics assigned.")
                    .build();
        }

        ChildCurriculumAssignment activeAssignment = null;

        // Rule 1: Prefer an IN_PROGRESS assignment.
        Optional<ChildCurriculumAssignment> inProgress = assignments.stream()
                .filter(a -> a.getStatus() == CurriculumAssignmentStatus.IN_PROGRESS)
                .findFirst();

        if (inProgress.isPresent()) {
            activeAssignment = inProgress.get();
        } else {
            // Rule 2: Else pick the oldest NOT_STARTED assignment.
            Optional<ChildCurriculumAssignment> notStarted = assignments.stream()
                    .filter(a -> a.getStatus() == CurriculumAssignmentStatus.NOT_STARTED)
                    .findFirst();
            if (notStarted.isPresent()) {
                activeAssignment = notStarted.get();
                // update status to IN_PROGRESS (optional, usually done here or by other events but let's do it on fetch if it's the active one)
                activeAssignment.setStatus(CurriculumAssignmentStatus.IN_PROGRESS);
                assignmentRepository.save(activeAssignment);
            } else {
                // Ignore MASTERED. Ignore PAUSED unless no other option exists.
                Optional<ChildCurriculumAssignment> paused = assignments.stream()
                        .filter(a -> a.getStatus() == CurriculumAssignmentStatus.PAUSED)
                        .findFirst();
                if (paused.isPresent()) {
                    activeAssignment = paused.get();
                }
            }
        }

        if (activeAssignment == null) {
            return TeachingQueueResponse.builder()
                    .childId(childId)
                    .activeTopic(null)
                    .upNext(new ArrayList<>())
                    .message("No curriculum topics assigned.")
                    .build();
        }

        // Clamp difficulty
        int diff = activeAssignment.getCurrentDifficulty() != null ? activeAssignment.getCurrentDifficulty() : activeAssignment.getTopic().getDifficultyMin();
        int min = activeAssignment.getTopic().getDifficultyMin();
        int max = activeAssignment.getTopic().getDifficultyMax();
        if (diff < min) diff = min;
        if (diff > max) diff = max;
        
        if (activeAssignment.getCurrentDifficulty() == null || activeAssignment.getCurrentDifficulty() != diff) {
            activeAssignment.setCurrentDifficulty(diff);
            assignmentRepository.save(activeAssignment);
        }

        // Mastery
        int masteryPercentage = 0;
        Optional<ChildLearningProgress> progress = progressRepository.findByChildIdAndConceptName(childId, activeAssignment.getTopic().getName());
        if (progress.isPresent() && progress.get().getMasteryPercentage() != null) {
            masteryPercentage = progress.get().getMasteryPercentage().intValue();
        }

        TeachingTopicResponse activeTopicRes = TeachingTopicResponse.builder()
                .assignmentId(activeAssignment.getId())
                .topicId(activeAssignment.getTopic().getId())
                .name(activeAssignment.getTopic().getName())
                .area(activeAssignment.getTopic().getArea())
                .description(activeAssignment.getTopic().getDescription())
                .difficultyMin(min)
                .difficultyMax(max)
                .currentDifficulty(diff)
                .masteryPercentage(masteryPercentage)
                .status(activeAssignment.getStatus().name())
                .build();

        ChildCurriculumAssignment finalActive = activeAssignment;
        List<TeachingTopicResponse> upNext = assignments.stream()
                .filter(a -> a.getStatus() == CurriculumAssignmentStatus.NOT_STARTED)
                .filter(a -> !a.getId().equals(finalActive.getId()))
                .map(a -> TeachingTopicResponse.builder()
                        .assignmentId(a.getId())
                        .topicId(a.getTopic().getId())
                        .name(a.getTopic().getName())
                        .area(a.getTopic().getArea())
                        .status(a.getStatus().name())
                        .build())
                .collect(Collectors.toList());

        return TeachingQueueResponse.builder()
                .childId(childId)
                .activeTopic(activeTopicRes)
                .upNext(upNext)
                .message(null)
                .build();
    }
}
