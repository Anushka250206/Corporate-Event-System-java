package com.corporate.events.repository;

import com.corporate.events.entity.Registration;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface RegistrationRepository extends JpaRepository<Registration, Long> {
    List<Registration> findByUserId(Long userId);
    List<Registration> findByEventId(Long eventId);
    Optional<Registration> findByUserIdAndEventId(Long userId, Long eventId);
    long countByEventIdAndStatus(Long eventId, Registration.Status status);
    long countByEventIdAndStatusIn(
        Long eventId,
        java.util.Collection<Registration.Status> statuses);
    Optional<Registration> findByTicketTokenHash(String ticketTokenHash);
    @org.springframework.data.jpa.repository.Lock(
        jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query(
        "SELECT r FROM Registration r WHERE r.ticketTokenHash = :tokenHash")
    Optional<Registration> findByTicketTokenHashForUpdate(
        @org.springframework.data.repository.query.Param("tokenHash") String tokenHash);
}