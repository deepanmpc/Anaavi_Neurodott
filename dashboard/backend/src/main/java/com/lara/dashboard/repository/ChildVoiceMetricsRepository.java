package com.lara.dashboard.repository;

import com.lara.dashboard.entity.ChildVoiceMetrics;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChildVoiceMetricsRepository extends JpaRepository<ChildVoiceMetrics, Long> {

    List<ChildVoiceMetrics> findByChildIdOrderByRecordedAtDesc(Long childId);

    Optional<ChildVoiceMetrics> findTopByChildIdOrderByRecordedAtDesc(Long childId);
    Optional<ChildVoiceMetrics> findBySessionId(Long sessionId);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("DELETE FROM ChildVoiceMetrics v WHERE v.session.id = :sessionId")
    void deleteBySessionId(@org.springframework.data.repository.query.Param("sessionId") Long sessionId);
}
