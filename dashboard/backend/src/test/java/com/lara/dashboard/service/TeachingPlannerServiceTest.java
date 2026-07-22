package com.lara.dashboard.service;

import com.lara.dashboard.entity.Child;
import com.lara.dashboard.entity.CurriculumTopic;
import com.lara.dashboard.repository.ChildCurriculumAssignmentRepository;
import com.lara.dashboard.repository.ChildLearningProgressRepository;
import com.lara.dashboard.repository.ChildRepository;
import com.lara.dashboard.repository.CurriculumTopicRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class TeachingPlannerServiceTest {

    @Mock
    private CurriculumTopicRepository topicRepository;
    @Mock
    private ChildCurriculumAssignmentRepository assignmentRepository;
    @Mock
    private ChildRepository childRepository;
    @Mock
    private ChildLearningProgressRepository progressRepository;

    @InjectMocks
    private TeachingPlannerService service;

    private Child child;
    private CurriculumTopic topic;

    @BeforeEach
    void setUp() {
        child = new Child();
        child.setId(1L);

        topic = new CurriculumTopic();
        topic.setId(100L);
        topic.setName("Counting");
        topic.setDifficultyMin(1);
    }

    @Test
    void testAssignTopic_Success() {
        when(assignmentRepository.existsByChildIdAndTopicId(1L, 100L)).thenReturn(false);
        when(childRepository.findById(1L)).thenReturn(Optional.of(child));
        when(topicRepository.findById(100L)).thenReturn(Optional.of(topic));

        service.assignTopic(1L, 100L, "Test notes");

        verify(assignmentRepository, times(1)).save(any());
    }

    @Test
    void testAssignTopic_AlreadyAssigned() {
        when(assignmentRepository.existsByChildIdAndTopicId(1L, 100L)).thenReturn(true);

        service.assignTopic(1L, 100L, "Test notes");

        verify(assignmentRepository, never()).save(any());
    }
}
