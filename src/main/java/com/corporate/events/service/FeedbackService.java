package com.corporate.events.service;

import com.corporate.events.dto.*;
import com.corporate.events.entity.*;
import com.corporate.events.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final RegistrationRepository registrationRepository;

    @Transactional
    public FeedbackDto submit(FeedbackRequest req, String email) {

        if (req == null || req.getEventId() == null ||
                req.getRating() == null ||
                req.getRating() < 1 || req.getRating() > 5) {
            throw new IllegalArgumentException(
                    "Event ID and rating between 1 and 5 are required");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        Event event = eventRepository.findById(req.getEventId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        Registration registration = registrationRepository
                .findByUserIdAndEventId(user.getId(), event.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "You must attend the event before giving feedback"));

        if (registration.getStatus() != Registration.Status.ATTENDED) {
            throw new IllegalArgumentException(
                    "Feedback is allowed only after attendance");
        }

        if (feedbackRepository.existsByUserIdAndEventId(
                user.getId(), event.getId())) {
            throw new IllegalArgumentException(
                    "Feedback already submitted");
        }

        Feedback feedback = Feedback.builder()
                .user(user)
                .event(event)
                .rating(req.getRating())
                .comment(req.getComment())
                .build();

        return toDto(feedbackRepository.save(feedback));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getEventStats(Long eventId) {

        if (!eventRepository.existsById(eventId)) {
            throw new IllegalArgumentException("Event not found");
        }

        List<Feedback> feedbackList =
                feedbackRepository.findByEventId(eventId);

        double average = feedbackList.stream()
                .mapToInt(Feedback::getRating)
                .average()
                .orElse(0.0);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("eventId", eventId);
        result.put("totalFeedback", feedbackList.size());
        result.put("averageRating", average);
        result.put("feedback", feedbackList.stream()
                .map(this::toDto)
                .toList());

        return result;
    }

    private FeedbackDto toDto(Feedback feedback) {
        return FeedbackDto.builder()
                .id(feedback.getId())
                .eventId(feedback.getEvent().getId())
                .userId(feedback.getUser().getId())
                .userName(feedback.getUser().getFullName())
                .rating(feedback.getRating())
                .comment(feedback.getComment())
                .createdAt(feedback.getCreatedAt())
                .build();
    }
}