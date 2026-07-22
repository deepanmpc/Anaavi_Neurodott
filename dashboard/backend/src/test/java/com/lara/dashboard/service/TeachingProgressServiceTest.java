package com.lara.dashboard.service;

import com.lara.dashboard.dto.teaching.TeachingAttemptRequest;
import com.lara.dashboard.dto.teaching.TeachingAttemptResponse;
import com.lara.dashboard.entity.Child;
import com.lara.dashboard.entity.ChildCurriculumAssignment;
import com.lara.dashboard.entity.ChildLearningProgress;
import com.lara.dashboard.entity.CurriculumTopic;
import com.lara.dashboard.repository.ChildCurriculumAssignmentRepository;
import com.lara.dashboard.repository.ChildLearningProgressRepository;
import com.lara.dashboard.repository.ChildRepository;
import com.lara.dashboard.repository.TeachingAttemptEventRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class TeachingProgressServiceTest {

    @Mock
    private TeachingAttemptEventRepository attemptEventRepository;
    @Mock
    private ChildLearningProgressRepository progressRepository;
    @Mock
    private ChildCurriculumAssignmentRepository assignmentRepository;
    @Mock
    private ChildRepository childRepository;

    @InjectMocks
    private TeachingProgressService service;

    private Child child;
    private ChildCurriculumAssignment assignment;

    @BeforeEach
    void setUp() {
        child = new Child();
        child.setId(1L);

        CurriculumTopic topic = new CurriculumTopic();
        topic.setId(100L);
        topic.setDifficultyMax(5);

        assignment = new ChildCurriculumAssignment();
        assignment.setId(200L);
        assignment.setTopic(topic);
    }

    @Test
    void testProcessAttempt_DuplicateGuard() {
        TeachingAttemptRequest request = new TeachingAttemptRequest();
        request.setChildId(1L);
        request.setAssignmentId(200L);
        request.setSessionUuid("test-session");
        request.setActivityId("activity-1");
        request.setAttemptNumber(1);
        request.setTopicName("Counting");

        when(childRepository.findById(1L)).thenReturn(Optional.of(child));
        when(assignmentRepository.findById(200L)).thenReturn(Optional.of(assignment));
        
        when(attemptEventRepository.existsByChildIdAndSessionUuidAndActivityIdAndAttemptNumber(
                1L, "test-session", "activity-1", 1)).thenReturn(true);
                
        ChildLearningProgress progress = new ChildLearningProgress();
        progress.setMasteryPercentage(new java.math.BigDecimal("50.0"));
        progress.setSuccessRate(new java.math.BigDecimal("0.8"));
        
        when(progressRepository.findByChildIdAndConceptName(1L, "Counting"))
            .thenReturn(Optional.of(progress));

        TeachingAttemptResponse response = service.processAttempt(request);

        assertEquals(50, response.getMasteryPercentage());
        verify(attemptEventRepository, never()).save(any());
    }
}
