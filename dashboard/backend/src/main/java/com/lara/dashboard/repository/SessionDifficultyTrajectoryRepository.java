package com.lara.dashboard.repository;

import com.lara.dashboard.entity.SessionDifficultyTrajectory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SessionDifficultyTrajectoryRepository extends JpaRepository<SessionDifficultyTrajectory, Long> {

    List<SessionDifficultyTrajectory> findBySessionIdOrderByTurnNumberAsc(Long sessionId);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("DELETE FROM SessionDifficultyTrajectory d WHERE d.session.id = :sessionId")
    void deleteBySessionId(@org.springframework.data.repository.query.Param("sessionId") Long sessionId);
}
