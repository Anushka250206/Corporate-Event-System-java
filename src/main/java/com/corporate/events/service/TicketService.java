package com.corporate.events.service;

import com.corporate.events.entity.*;
import com.corporate.events.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.AccessDeniedException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

@Service
@RequiredArgsConstructor
public class TicketService {

    private final RegistrationRepository registrationRepository;
    private final UserRepository userRepository;
    private final SecureRandom secureRandom = new SecureRandom();

    private String generateToken() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);
    }

    private String hashToken(String token) {
        try {
            byte[] digest = MessageDigest
                    .getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8));

            return HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to hash ticket token", ex);
        }
    }

    @Transactional
    public String issueTicket(Long registrationId, String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new AccessDeniedException("User not found"));

        Registration registration = registrationRepository.findById(registrationId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Registration not found"));

        if (!registration.getUser().getId().equals(user.getId())) {
            throw new AccessDeniedException("This ticket does not belong to you");
        }

        if (registration.getStatus() != Registration.Status.REGISTERED) {
            throw new IllegalArgumentException(
                    "Tickets are available only for active registrations");
        }

        if (!registration.getEvent().getEventDate().isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException(
                    "Ticket issuance is closed for this event");
        }

        String token = generateToken();

        registration.setTicketTokenHash(hashToken(token));
        registration.setTicketVersion(registration.getTicketVersion() + 1);

        registrationRepository.save(registration);

        return token;
    }

    @Transactional
    public String checkIn(String token, Long eventId, String actorEmail)  {

        User actor = userRepository.findByEmail(actorEmail)
                .orElseThrow(() ->
                        new AccessDeniedException("User not found"));

        Registration registration = registrationRepository
                .findByTicketTokenHashForUpdate(hashToken(token))
                .orElseThrow(() ->
                        new IllegalArgumentException("Invalid ticket"));

        Event event = registration.getEvent();
        if (eventId == null || !event.getId().equals(eventId)) {
            throw new IllegalArgumentException(
            "This ticket belongs to a different event");
}

        boolean isAdmin = actor.getRole() == User.Role.ADMIN;
        boolean isOwner = actor.getRole() == User.Role.ORGANIZER
                && event.getOrganizer() != null
                && event.getOrganizer().getId().equals(actor.getId());

        if (!Boolean.TRUE.equals(actor.getActive()) ||
                (!isAdmin && !isOwner)) {
            throw new AccessDeniedException(
                    "You are not authorized to check in attendees");
        }

        if (registration.getStatus() != Registration.Status.REGISTERED) {
            throw new IllegalArgumentException(
                    "Ticket already used, cancelled or invalid");
        }

        if (event.getStatus() == Event.Status.CANCELLED) {
            throw new IllegalArgumentException("Event is cancelled");
        }

        if (event.getEventDate().isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException(
                    "Check-in is not open yet");
        }

        registration.setStatus(Registration.Status.ATTENDED);
        registration.setCheckedInAt(LocalDateTime.now());
        registration.setTicketTokenHash(null);

        registrationRepository.save(registration);

        return "Check-in successful";
    }
}