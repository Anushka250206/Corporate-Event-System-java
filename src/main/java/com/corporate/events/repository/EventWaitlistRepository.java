package com.corporate.events.repository;

import com.corporate.events.entity.EventWaitlist;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface EventWaitlistRepository
        extends JpaRepository<EventWaitlist, Long> {

    Optional<EventWaitlist> findByEventIdAndUserId(
            Long eventId, Long userId);

    List<EventWaitlist> findByEventIdAndStatusOrderByJoinedAtAscIdAsc(
            Long eventId, EventWaitlist.Status status);

    java.util.List<EventWaitlist> findByStatusAndOfferExpiresAtBefore(
            EventWaitlist.Status status,
            java.time.LocalDateTime time);
    java.util.List<EventWaitlist> findByEventIdOrderByJoinedAtAscIdAsc(
            Long eventId);
    @org.springframework.data.jpa.repository.Query("""
        SELECT COUNT(w)
        FROM EventWaitlist w
        WHERE w.event.id = :eventId
          AND w.status = :status
          AND w.offerExpiresAt > :now
    """)
    long countActiveOffers(
            @org.springframework.data.repository.query.Param("eventId") Long eventId,
            @org.springframework.data.repository.query.Param("status") EventWaitlist.Status status,
            @org.springframework.data.repository.query.Param("now") java.time.LocalDateTime now);
    long countByEventIdAndStatus(
            Long eventId, EventWaitlist.Status status);
}