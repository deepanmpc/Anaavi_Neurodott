package com.lara.dashboard.repository;

import com.lara.dashboard.entity.TeachingAttemptEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TeachingAttemptEventRepository extends JpaRepository<TeachingAttemptEvent, Long> {
    boolean existsByChildIdAndSessionUuidAndActivityIdAndAttemptNumber(Long childId, String sessionUuid, String activityId, Integer attemptNumber);
}
