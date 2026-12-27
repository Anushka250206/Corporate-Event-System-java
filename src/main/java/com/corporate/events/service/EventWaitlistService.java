package com.corporate.events.service;

import com.corporate.events.entity.*;
import com.corporate.events.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class EventWaitlistService {

    private final EventWaitlistRepository waitlistRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final RegistrationRepository registrationRepository;

    public void allocateOffersForLockedEvent(Event event) {

        if (event.getStatus() != Event.Status.UPCOMING ||
                !event.getEventDate().isAfter(LocalDateTime.now())) {
            return;
        }

        Long eventId = event.getId();

        long occupied = registrationRepository.countByEventIdAndStatusIn(
                eventId,
                java.util.List.of(
                        Registration.Status.REGISTERED,
                        Registration.Status.ATTENDED));

        LocalDateTime cleanupTime = LocalDateTime.now();

        java.util.List<EventWaitlist> offers = waitlistRepository
                .findByEventIdAndStatusOrderByJoinedAtAscIdAsc(
                        eventId, EventWaitlist.Status.OFFERED);

        for (EventWaitlist offer : offers) {
            if (offer.getOfferExpiresAt() == null ||
                    !offer.getOfferExpiresAt().isAfter(cleanupTime)) {
                offer.setStatus(EventWaitlist.Status.EXPIRED);
                offer.setOfferExpiresAt(null);
                waitlistRepository.save(offer);
            }
        }

        waitlistRepository.flush();

        long activeOffers = waitlistRepository.countByEventIdAndStatus(
                eventId, EventWaitlist.Status.OFFERED);

        long freeSeats = event.getSeatLimit() - occupied - activeOffers;

        if (freeSeats <= 0) {
            return;
        }

        java.util.List<EventWaitlist> waiting = waitlistRepository
                .findByEventIdAndStatusOrderByJoinedAtAscIdAsc(
                        eventId, EventWaitlist.Status.WAITING);

        LocalDateTime now = LocalDateTime.now();

        for (EventWaitlist entry : waiting) {
            if (freeSeats <= 0) {
                break;
            }

            entry.setStatus(EventWaitlist.Status.OFFERED);
            entry.setOfferedAt(now);
            entry.setOfferExpiresAt(now.plusMinutes(15));

            waitlistRepository.save(entry);
            freeSeats--;
        }
    }
    @Transactional(noRollbackFor = OfferExpiredException.class)
    public String acceptOffer(Long eventId, String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new AccessDeniedException("User not found"));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new AccessDeniedException("Account disabled");
        }

        Event event = eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        if (event.getStatus() != Event.Status.UPCOMING ||
                !event.getEventDate().isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException("Event is no longer open");
        }

        EventWaitlist entry = waitlistRepository
                .findByEventIdAndUserId(eventId, user.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Waitlist entry not found"));

        if (entry.getStatus() != EventWaitlist.Status.OFFERED) {
            throw new IllegalArgumentException("No active offer found");
        }

        if (entry.getOfferExpiresAt() == null ||
                !entry.getOfferExpiresAt().isAfter(LocalDateTime.now())) {
            entry.setStatus(EventWaitlist.Status.EXPIRED);
            entry.setOfferExpiresAt(null);
            waitlistRepository.save(entry);
            waitlistRepository.flush();
            allocateOffersForLockedEvent(event);
            throw new OfferExpiredException("Offer has expired");
        }

        long occupied = registrationRepository.countByEventIdAndStatusIn(
                eventId,
                java.util.List.of(
                        Registration.Status.REGISTERED,
                        Registration.Status.ATTENDED));

        if (occupied >= event.getSeatLimit()) {
            throw new IllegalArgumentException("No seats available");
        }

        Registration registration = registrationRepository
                .findByUserIdAndEventId(user.getId(), eventId)
                .orElse(null);

        if (registration != null &&
                registration.getStatus() != Registration.Status.CANCELLED) {
            throw new IllegalArgumentException("Already registered");
        }

        if (registration == null) {
            registration = Registration.builder()
                    .user(user)
                    .event(event)
                    .status(Registration.Status.REGISTERED)
                    .registeredAt(LocalDateTime.now())
                    .build();
        } else {
            registration.setStatus(Registration.Status.REGISTERED);
            registration.setRegisteredAt(LocalDateTime.now());
            registration.setTicketTokenHash(null);
            registration.setCheckedInAt(null);
        }

        registrationRepository.save(registration);

        entry.setStatus(EventWaitlist.Status.CONFIRMED);
        waitlistRepository.save(entry);

        event.setRegisteredCount(Math.toIntExact(occupied + 1));
        eventRepository.save(event);

        return "Waitlist offer accepted. Registration confirmed!";
    }

    @Transactional
    public String declineOffer(Long eventId, String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new AccessDeniedException("User not found"));

        Event event = eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        EventWaitlist entry = waitlistRepository
                .findByEventIdAndUserId(eventId, user.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Waitlist entry not found"));

        if (entry.getStatus() != EventWaitlist.Status.OFFERED) {
            throw new IllegalArgumentException("No active offer found");
        }

        entry.setStatus(EventWaitlist.Status.CANCELLED);
        entry.setOfferExpiresAt(null);
        waitlistRepository.save(entry);

        allocateOffersForLockedEvent(event);

        return "Offer declined";
    }
    @Transactional
    public void expireOffersForEvent(Long eventId) {

        Event event = eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        LocalDateTime now = LocalDateTime.now();

        java.util.List<EventWaitlist> expired = waitlistRepository
                .findByEventIdAndStatusOrderByJoinedAtAscIdAsc(
                        eventId, EventWaitlist.Status.OFFERED)
                .stream()
                .filter(entry -> entry.getOfferExpiresAt() != null
                        && !entry.getOfferExpiresAt().isAfter(now))
                .toList();

        if (expired.isEmpty()) {
            return;
        }

        for (EventWaitlist entry : expired) {
            entry.setStatus(EventWaitlist.Status.EXPIRED);
            entry.setOfferExpiresAt(null);
            waitlistRepository.save(entry);
        }

        waitlistRepository.flush();
        allocateOffersForLockedEvent(event);
    }
    public void expireStaleOffersForLockedEvent(Event event) {

        LocalDateTime now = LocalDateTime.now();

        java.util.List<EventWaitlist> offers = waitlistRepository
                .findByEventIdAndStatusOrderByJoinedAtAscIdAsc(
                        event.getId(), EventWaitlist.Status.OFFERED);

        boolean changed = false;

        for (EventWaitlist entry : offers) {
            if (entry.getOfferExpiresAt() != null &&
                    !entry.getOfferExpiresAt().isAfter(now)) {
                entry.setStatus(EventWaitlist.Status.EXPIRED);
                entry.setOfferExpiresAt(null);
                waitlistRepository.save(entry);
                changed = true;
            }
        }

        if (changed) {
            waitlistRepository.flush();
            allocateOffersForLockedEvent(event);
        }
    }
    @Transactional(readOnly = true)
    public java.util.List<java.util.Map<String, Object>> getEventWaitlist(
            Long eventId, String actorEmail) {

        User actor = userRepository.findByEmail(actorEmail)
                .orElseThrow(() ->
                        new AccessDeniedException("User not found"));

        if (!Boolean.TRUE.equals(actor.getActive())) {
            throw new AccessDeniedException("Account disabled");
        }

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        boolean isAdmin = actor.getRole() == User.Role.ADMIN;
        boolean isOwner = actor.getRole() == User.Role.ORGANIZER
                && event.getOrganizer() != null
                && event.getOrganizer().getId().equals(actor.getId());

        if (!isAdmin && !isOwner) {
            throw new AccessDeniedException(
                    "Only the event organizer or administrator can view the waitlist");
        }

        java.util.List<EventWaitlist> entries =
                waitlistRepository.findByEventIdOrderByJoinedAtAscIdAsc(
                        eventId);

        java.util.List<java.util.Map<String, Object>> result =
                new java.util.ArrayList<>();

        int position = 0;

        for (EventWaitlist entry : entries) {
            if (entry.getStatus() == EventWaitlist.Status.WAITING) {
                position++;
            }

            java.util.Map<String, Object> item = new java.util.HashMap<>();
            item.put("id", entry.getId());
            item.put("userId", entry.getUser().getId());
            item.put("userName", entry.getUser().getFullName());
            item.put("status", entry.getStatus().name());
            item.put("position",
                    entry.getStatus() == EventWaitlist.Status.WAITING
                            ? position : 0);
            item.put("joinedAt", entry.getJoinedAt());

            if (entry.getOfferExpiresAt() != null) {
                item.put("offerExpiresAt", entry.getOfferExpiresAt());
            }

            result.add(item);
        }

        return result;
    }
    @Transactional(readOnly = true)
    public java.util.Map<String, Object> getAvailability(Long eventId) {

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        long occupied = registrationRepository.countByEventIdAndStatusIn(
                eventId,
                java.util.List.of(
                        Registration.Status.REGISTERED,
                        Registration.Status.ATTENDED));

        long reserved = waitlistRepository.countActiveOffers(
                eventId,
                EventWaitlist.Status.OFFERED,
                LocalDateTime.now());

        long waiting = waitlistRepository.countByEventIdAndStatus(
                eventId, EventWaitlist.Status.WAITING);

        long available = Math.max(
                0, event.getSeatLimit() - occupied - reserved);

        boolean open = event.getStatus() == Event.Status.UPCOMING
                && event.getEventDate().isAfter(LocalDateTime.now());

        java.util.Map<String, Object> result = new java.util.HashMap<>();
        result.put("occupiedSeats", occupied);
        result.put("reservedSeats", reserved);
        result.put("waitingCount", waiting);
        result.put("availableSeats", available);
        result.put("canRegisterDirectly",
                open && available > 0 && waiting == 0);

        return result;
    }

    @Transactional(readOnly = true)
    public java.util.Map<String, Object> getMyPosition(
            Long eventId, String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new AccessDeniedException("User not found"));

        EventWaitlist entry = waitlistRepository
                .findByEventIdAndUserId(eventId, user.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Not on waitlist"));

        long position = 0;

        if (entry.getStatus() == EventWaitlist.Status.WAITING) {
            java.util.List<EventWaitlist> queue = waitlistRepository
                    .findByEventIdAndStatusOrderByJoinedAtAscIdAsc(
                            eventId, EventWaitlist.Status.WAITING);

            for (int i = 0; i < queue.size(); i++) {
                if (queue.get(i).getId().equals(entry.getId())) {
                    position = i + 1;
                    break;
                }
            }
        }

        java.util.Map<String, Object> result =
                new java.util.HashMap<>();

        result.put("eventId", eventId);
        result.put("status", entry.getStatus().name());
        result.put("position", position);
        result.put("joinedAt", entry.getJoinedAt());

        if (entry.getOfferExpiresAt() != null) {
            result.put("offerExpiresAt", entry.getOfferExpiresAt());
        }

        return result;
    }
    @Transactional
    public String leaveWaitlist(Long eventId, String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new AccessDeniedException("User not found"));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new AccessDeniedException("Account disabled");
        }

        Event event = eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        EventWaitlist entry = waitlistRepository
                .findByEventIdAndUserId(event.getId(), user.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Not on waitlist"));

        if (entry.getStatus() != EventWaitlist.Status.WAITING) {
            throw new IllegalArgumentException(
                    "Only waiting entries can be cancelled");
        }

        entry.setStatus(EventWaitlist.Status.CANCELLED);
        waitlistRepository.save(entry);

        return "Successfully left the waitlist";
    }
    @Transactional
    public String joinWaitlist(Long eventId, String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new AccessDeniedException("User not found"));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new AccessDeniedException("Account disabled");
        }

        Event event = eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        if (event.getOrganizer() != null
                && event.getOrganizer().getId().equals(user.getId())) {
            throw new IllegalArgumentException(
                    "You cannot join your own event");
        }

        if (event.getStatus() != Event.Status.UPCOMING ||
                !event.getEventDate().isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException(
                    "Waitlist is available only for upcoming events");
        }

        boolean alreadyRegistered = registrationRepository
                .findByUserIdAndEventId(user.getId(), eventId)
                .map(r -> r.getStatus() == Registration.Status.REGISTERED
                        || r.getStatus() == Registration.Status.ATTENDED)
                .orElse(false);

        if (alreadyRegistered) {
            throw new IllegalArgumentException(
                    "You are already registered for this event");
        }

        EventWaitlist existing = waitlistRepository
                .findByEventIdAndUserId(eventId, user.getId())
                .orElse(null);

        if (existing != null &&
                (existing.getStatus() == EventWaitlist.Status.WAITING
                || existing.getStatus() == EventWaitlist.Status.OFFERED)) {
            throw new IllegalArgumentException(
                    "You are already on the waitlist");
        }

        long occupiedSeats = registrationRepository
                .countByEventIdAndStatusIn(
                        eventId,
                        java.util.List.of(
                                Registration.Status.REGISTERED,
                                Registration.Status.ATTENDED));

        expireStaleOffersForLockedEvent(event);

        long reservedSeats = waitlistRepository.countByEventIdAndStatus(
                eventId, EventWaitlist.Status.OFFERED);

        long waitingUsers = waitlistRepository.countByEventIdAndStatus(
                eventId, EventWaitlist.Status.WAITING);

        if (occupiedSeats + reservedSeats < event.getSeatLimit()
                && waitingUsers == 0) {
            throw new IllegalArgumentException(
                    "Seats are available. Register directly instead");
        }

        EventWaitlist entry;

        if (existing != null) {
            entry = existing;
            entry.setStatus(EventWaitlist.Status.WAITING);
            entry.setJoinedAt(LocalDateTime.now());
            entry.setOfferedAt(null);
            entry.setOfferExpiresAt(null);
        } else {
            entry = EventWaitlist.builder()
                    .event(event)
                    .user(user)
                    .status(EventWaitlist.Status.WAITING)
                    .joinedAt(LocalDateTime.now())
                    .build();
        }

        waitlistRepository.save(entry);

        return "Successfully joined the waitlist";
    }
}