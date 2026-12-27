package com.corporate.events.service;

import com.corporate.events.dto.RegistrationDto;
import com.corporate.events.entity.Event;
import com.corporate.events.entity.Registration;
import com.corporate.events.entity.User;
import com.corporate.events.entity.EventWaitlist;
import com.corporate.events.repository.EventWaitlistRepository;
import com.corporate.events.repository.EventRepository;
import com.corporate.events.repository.RegistrationRepository;
import com.corporate.events.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RegistrationService {

    private final RegistrationRepository registrationRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final EventWaitlistRepository waitlistRepository;
    private final EventWaitlistService waitlistService;

    @Transactional
    public RegistrationDto register(Long eventId, String email) {
        User user = findUser(email);
        Event event = eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        waitlistService.expireStaleOffersForLockedEvent(event);
        if (event.getOrganizer() != null
                && event.getOrganizer().getId().equals(user.getId())) {
            throw new IllegalArgumentException(
                    "You cannot register for an event you organize");
        }
        if (event.getStatus() != Event.Status.UPCOMING) {
            throw new IllegalArgumentException(
                    "Registration is only allowed for upcoming events");
        }

        if (!event.getEventDate().isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException(
                    "Cannot register for a past event");
        }

        Registration existing = registrationRepository
                .findByUserIdAndEventId(user.getId(), eventId)
                .orElse(null);

        if (existing != null &&
                existing.getStatus() != Registration.Status.CANCELLED) {
            throw new IllegalArgumentException(
                    "You are already registered for this event");
        }

        long occupiedSeats = registrationRepository.countByEventIdAndStatusIn(
                eventId,
                java.util.List.of(
                        Registration.Status.REGISTERED,
                        Registration.Status.ATTENDED));

        long waitingUsers = waitlistRepository.countByEventIdAndStatus(
                eventId, EventWaitlist.Status.WAITING);

        if (waitingUsers > 0) {
            throw new IllegalArgumentException(
                    "This event has an active waitlist. New bookings must use the waitlist.");
        }
        long reservedSeats = waitlistRepository.countByEventIdAndStatus(
                eventId, EventWaitlist.Status.OFFERED);

        if (occupiedSeats + reservedSeats >= event.getSeatLimit()) {
            throw new IllegalArgumentException(
                    "Event is fully booked");
        }

        Registration registration;

        if (existing != null) {
            registration = existing;
            registration.setStatus(Registration.Status.REGISTERED);
            registration.setTicketTokenHash(null);
            registration.setCheckedInAt(null);
            registration.setRegisteredAt(LocalDateTime.now());
        } else {
            registration = Registration.builder()
                    .user(user)
                    .event(event)
                    .status(Registration.Status.REGISTERED)
                    .registeredAt(LocalDateTime.now())
                    .build();
        }

        Registration saved = registrationRepository.save(registration);

        event.setRegisteredCount(Math.toIntExact(occupiedSeats + 1));
        eventRepository.save(event);

        return toDto(saved);
    }

    @Transactional
    public void cancel(Long eventId, String email) {
        User user = findUser(email);

        Event lockedEvent = eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        Registration registration = registrationRepository
                .findByUserIdAndEventId(user.getId(), eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Registration not found"));

        if (registration.getStatus() != Registration.Status.REGISTERED) {
            throw new IllegalArgumentException(
                    "Only active registrations can be cancelled");
        }

        Event event = lockedEvent;

        if (event.getStatus() != Event.Status.UPCOMING ||
                !event.getEventDate().isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException(
                    "Registration can no longer be cancelled");
        }

        registration.setStatus(Registration.Status.CANCELLED);
        registration.setTicketTokenHash(null);
        registration.setCheckedInAt(null);
        registration.setTicketVersion(
                (registration.getTicketVersion() == null
                        ? 1 : registration.getTicketVersion()) + 1);
        registrationRepository.save(registration);

        long occupiedSeats = registrationRepository.countByEventIdAndStatusIn(
                eventId,
                java.util.List.of(
                        Registration.Status.REGISTERED,
                        Registration.Status.ATTENDED));

        event.setRegisteredCount(Math.toIntExact(occupiedSeats));
        eventRepository.save(event);

        // Offer the released seat to the next waiting attendee.
        waitlistService.allocateOffersForLockedEvent(event);
    }

    @Transactional(readOnly = true)
    public List<RegistrationDto> getMyRegistrations(String email) {
        User user = findUser(email);

        return registrationRepository.findByUserId(user.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RegistrationDto> getEventRegistrations(Long eventId, String actorEmail) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        User actor = findUser(actorEmail);

        boolean isAdmin = actor.getRole() == User.Role.ADMIN;
        boolean isOwner = actor.getRole() == User.Role.ORGANIZER
                && event.getOrganizer() != null
                && event.getOrganizer().getId().equals(actor.getId());

        if (!isAdmin && !isOwner) {
            throw new AccessDeniedException(
                    "Only the event organizer or administrator can view attendees");
        }

        return registrationRepository.findByEventId(event.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public RegistrationDto markAttendance(
            Long eventId,
            Long registrationId,
            String actorEmail) {

        User actor = findUser(actorEmail);

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        boolean isAdmin = actor.getRole() == User.Role.ADMIN;
        boolean isOwner = actor.getRole() == User.Role.ORGANIZER
                && event.getOrganizer() != null
                && event.getOrganizer().getId().equals(actor.getId());

        if (!isAdmin && !isOwner) {
            throw new AccessDeniedException(
                    "Only the event organizer or an administrator can mark attendance");
        }

        if (event.getEventDate().isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException(
                    "Attendance cannot be marked before the event starts");
        }

        if (event.getStatus() == Event.Status.CANCELLED) {
            throw new IllegalArgumentException(
                    "Attendance cannot be marked for cancelled events");
        }

        Registration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Registration not found"));

        if (!registration.getEvent().getId().equals(eventId)) {
            throw new IllegalArgumentException(
                    "Registration does not belong to this event");
        }

        if (registration.getStatus() != Registration.Status.REGISTERED) {
            throw new IllegalArgumentException(
                    "Only active registrations can be marked attended");
        }

        registration.setStatus(Registration.Status.ATTENDED);

        return toDto(registrationRepository.save(registration));
    }
    private User findUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new AccessDeniedException("User not found"));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new AccessDeniedException("Account is disabled");
        }

        return user;
    }

    private RegistrationDto toDto(Registration registration) {
        return RegistrationDto.builder()
                .id(registration.getId())
                .userId(registration.getUser().getId())
                .userFullName(registration.getUser().getFullName())
                .eventId(registration.getEvent().getId())
                .eventTitle(registration.getEvent().getTitle())
                .status(registration.getStatus().name())
                .registeredAt(registration.getRegisteredAt())
                .build();
    }
}