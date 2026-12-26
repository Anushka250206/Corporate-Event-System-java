package com.corporate.events.service;

import com.corporate.events.dto.RegistrationDto;
import com.corporate.events.entity.Event;
import com.corporate.events.entity.Registration;
import com.corporate.events.entity.User;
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

    @Transactional
    public RegistrationDto register(Long eventId, String email) {
        User user = findUser(email);
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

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

        long occupiedSeats = registrationRepository
                .countByEventIdAndStatus(
                        eventId, Registration.Status.REGISTERED);

        if (occupiedSeats >= event.getSeatLimit()) {
            throw new IllegalArgumentException(
                    "Event is fully booked");
        }

        Registration registration;

        if (existing != null) {
            registration = existing;
            registration.setStatus(Registration.Status.REGISTERED);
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

        Registration registration = registrationRepository
                .findByUserIdAndEventId(user.getId(), eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Registration not found"));

        if (registration.getStatus() != Registration.Status.REGISTERED) {
            throw new IllegalArgumentException(
                    "Only active registrations can be cancelled");
        }

        Event event = registration.getEvent();

        if (event.getStatus() != Event.Status.UPCOMING ||
                !event.getEventDate().isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException(
                    "Registration can no longer be cancelled");
        }

        registration.setStatus(Registration.Status.CANCELLED);
        registrationRepository.save(registration);

        long occupiedSeats = registrationRepository
                .countByEventIdAndStatus(
                        eventId, Registration.Status.REGISTERED);

        event.setRegisteredCount(Math.toIntExact(occupiedSeats));
        eventRepository.save(event);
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
    public List<RegistrationDto> getEventRegistrations(Long eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        return registrationRepository.findByEventId(event.getId())
                .stream()
                .map(this::toDto)
                .toList();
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
                .eventId(registration.getEvent().getId())
                .eventTitle(registration.getEvent().getTitle())
                .status(registration.getStatus().name())
                .registeredAt(registration.getRegisteredAt())
                .build();
    }
}