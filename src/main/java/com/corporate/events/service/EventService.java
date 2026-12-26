package com.corporate.events.service;

import com.corporate.events.dto.EventDto;
import com.corporate.events.dto.EventRequest;
import com.corporate.events.entity.Event;
import com.corporate.events.entity.User;
import com.corporate.events.repository.EventRepository;
import com.corporate.events.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class EventService {

    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<EventDto> getAllEvents() {
        return eventRepository.findAll()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public EventDto getById(Long id) {
        return toDto(findEvent(id));
    }

    @Transactional(readOnly = true)
    public List<EventDto> search(
            String title,
            String category,
            String status) {

        String titleFilter = title == null
                ? "" : title.trim().toLowerCase(Locale.ROOT);

        Event.Category categoryFilter =
                category == null || category.isBlank()
                ? null
                : parseCategory(category);

        Event.Status statusFilter =
                status == null || status.isBlank()
                ? null
                : parseStatus(status);

        return eventRepository.findAll().stream()
                .filter(e -> titleFilter.isEmpty()
                        || e.getTitle().toLowerCase(Locale.ROOT)
                                .contains(titleFilter))
                .filter(e -> categoryFilter == null
                        || e.getCategory() == categoryFilter)
                .filter(e -> statusFilter == null
                        || e.getStatus() == statusFilter)
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public EventDto create(EventRequest req, String email) {
        User organizer = findUser(email);
        requireOrganizerOrAdmin(organizer);
        validateRequest(req);

        Event event = Event.builder()
                .title(req.getTitle().trim())
                .description(req.getDescription())
                .eventDate(req.getEventDate())
                .location(req.getLocation().trim())
                .category(parseCategory(req.getCategory()))
                .status(Event.Status.UPCOMING)
                .seatLimit(req.getSeatLimit())
                .registeredCount(0)
                .organizer(organizer)
                .build();

        return toDto(eventRepository.save(event));
    }

    @Transactional
    public EventDto update(
            Long id,
            EventRequest req,
            String email) {

        Event event = findEvent(id);
        User currentUser = findUser(email);

        requireEventOwnerOrAdmin(event, currentUser);
        validateRequest(req);

        if (event.getStatus() == Event.Status.CANCELLED
                || event.getStatus() == Event.Status.COMPLETED) {
            throw new IllegalArgumentException(
                    "Completed or cancelled events cannot be edited");
        }

        if (req.getSeatLimit() < event.getRegisteredCount()) {
            throw new IllegalArgumentException(
                    "Seat limit cannot be lower than current registrations");
        }

        event.setTitle(req.getTitle().trim());
        event.setDescription(req.getDescription());
        event.setEventDate(req.getEventDate());
        event.setLocation(req.getLocation().trim());
        event.setCategory(parseCategory(req.getCategory()));
        event.setSeatLimit(req.getSeatLimit());

        return toDto(eventRepository.save(event));
    }

    @Transactional
    public void delete(Long id, String email) {
        Event event = findEvent(id);
        User currentUser = findUser(email);

        requireEventOwnerOrAdmin(event, currentUser);

        // Preserve registration and feedback history.
        event.setStatus(Event.Status.CANCELLED);
        eventRepository.save(event);
    }

    private Event findEvent(Long id) {
        return eventRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new AccessDeniedException("User not found"));
    }

    private void requireOrganizerOrAdmin(User user) {
        if (user.getRole() != User.Role.ADMIN
                && user.getRole() != User.Role.ORGANIZER) {
            throw new AccessDeniedException(
                    "Only administrators and organizers can manage events");
        }
    }

    private void requireEventOwnerOrAdmin(
            Event event,
            User user) {

        if (user.getRole() == User.Role.ADMIN) {
            return;
        }

        if (user.getRole() != User.Role.ORGANIZER
                || event.getOrganizer() == null
                || !event.getOrganizer().getId().equals(user.getId())) {
            throw new AccessDeniedException(
                    "You cannot modify another organizer's event");
        }
    }

    private void validateRequest(EventRequest req) {
        if (req == null
                || req.getTitle() == null
                || req.getTitle().isBlank()
                || req.getLocation() == null
                || req.getLocation().isBlank()
                || req.getEventDate() == null
                || req.getSeatLimit() == null
                || req.getSeatLimit() <= 0) {

            throw new IllegalArgumentException(
                    "Title, location, date and positive seat limit are required");
        }

        if (!req.getEventDate().isAfter(java.time.LocalDateTime.now())) {
            throw new IllegalArgumentException(
                    "Event date must be in the future");
        }
    }

    private Event.Category parseCategory(String value) {
        if (value == null || value.isBlank()) {
            return Event.Category.OTHER;
        }

        try {
            return Event.Category.valueOf(
                    value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException(
                    "Invalid event category");
        }
    }

    private Event.Status parseStatus(String value) {
        try {
            return Event.Status.valueOf(
                    value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException(
                    "Invalid event status");
        }
    }

    private EventDto toDto(Event event) {
        User organizer = event.getOrganizer();

        return EventDto.builder()
                .id(event.getId())
                .title(event.getTitle())
                .description(event.getDescription())
                .eventDate(event.getEventDate())
                .location(event.getLocation())
                .category(event.getCategory() == null
                        ? null : event.getCategory().name())
                .status(event.getStatus() == null
                        ? null : event.getStatus().name())
                .seatLimit(event.getSeatLimit())
                .registeredCount(event.getRegisteredCount())
                .availableSeats(Math.max(0,
                        event.getSeatLimit() - event.getRegisteredCount()))
                .organizerId(organizer == null
                        ? null : organizer.getId())
                .organizerName(organizer == null
                        ? null : organizer.getFullName())
                .build();
    }
}