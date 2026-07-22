package com.lara.dashboard.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "teaching_attempt_events",
       uniqueConstraints = @UniqueConstraint(columnNames = {"child_id", "session_uuid", "activity_id", "attempt_number"}))
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TeachingAttemptEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "child_id", nullable = false)
    private Child child;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assignment_id", nullable = false)
    private ChildCurriculumAssignment assignment;

    @Column(name = "session_uuid", nullable = false, length = 100)
    private String sessionUuid;

    @Column(name = "topic_name")
    private String topicName;

    @Column(name = "curriculum_area")
    private String curriculumArea;

    @Column(name = "activity_id", nullable = false)
    private String activityId;

    @Column(name = "activity_type")
    private String activityType;

    @Column(name = "difficulty")
    private Integer difficulty;

    @Column(name = "is_correct")
    private Boolean correct;

    @Column(name = "score")
    private Double score;

    @Column(name = "hint_used")
    private Boolean hintUsed;

    @Column(name = "attempt_number")
    private Integer attemptNumber;

    @Column(name = "engagement_score")
    private Double engagementScore;

    @Column(name = "mood")
    private String mood;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
