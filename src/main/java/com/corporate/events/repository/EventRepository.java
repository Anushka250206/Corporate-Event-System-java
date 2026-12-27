package com.corporate.events.repository;

import com.corporate.events.entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EventRepository extends JpaRepository<Event, Long> {
    List<Event> findByStatus(Event.Status status);
    List<Event> findByOrganizerId(Long organizerId);
    @org.springframework.data.jpa.repository.Lock(
        jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query(
        "SELECT e FROM Event e WHERE e.id = :eventId")
    java.util.Optional<Event> findByIdForUpdate(
        @org.springframework.data.repository.query.Param("eventId") Long eventId);
}