package com.lara.dashboard.service;

import com.lara.dashboard.dto.SessionEndRequest;
import com.lara.dashboard.entity.Child;
import com.lara.dashboard.entity.Session;
import com.lara.dashboard.enums.SessionStatus;
import com.lara.dashboard.repository.ChildRepository;
import com.lara.dashboard.repository.SessionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class SessionService {

    private final SessionRepository sessionRepository;
    private final ChildRepository childRepository;

    @Transactional
    public void saveSessionEnd(SessionEndRequest request) {
        // Try finding by session_uuid first, then by session_id (legacy)
        Session session = sessionRepository.findBySessionUuid(request.getSessionUuid())
                .orElseGet(() -> sessionRepository.findBySessionId(request.getSessionUuid())
                        .orElse(new Session()));

        session.setSessionUuid(request.getSessionUuid());
        session.setSessionId(request.getSessionUuid());
        session.setChildIdHashed(request.getChildIdHashed());
        session.setDurationSeconds(request.getDurationSeconds());
        session.setAvgMoodConfidence(request.getAvgMoodConfidence());
        session.setTotalInterventions(request.getTotalInterventions());
        session.setEndTime(LocalDateTime.now());
        session.setCompletionStatus(SessionStatus.COMPLETED);

        if (session.getStartTime() == null) {
            session.setStartTime(LocalDateTime.now().minusSeconds(
                    request.getDurationSeconds() != null ? request.getDurationSeconds() : 0));
        }

        // Link to Child entity so dashboard queries can find this session
        if (request.getChildId() != null) {
            Optional<Child> childOpt = childRepository.findById(request.getChildId());
            if (childOpt.isPresent()) {
                Child child = childOpt.get();
                session.setChild(child);
                child.setLastSessionAt(LocalDateTime.now());
                childRepository.save(child);
                log.info("[SessionService] Linked session to child {} ({})", child.getName(), child.getId());
            } else {
                log.warn("[SessionService] Child not found with id={}", request.getChildId());
            }
        }

        sessionRepository.save(session);
        log.info("[SessionService] Session {} saved (duration={}s, childId={})",
                request.getSessionUuid(), request.getDurationSeconds(), request.getChildId());
    }
}
