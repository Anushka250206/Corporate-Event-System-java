package com.corporate.events.controller;

import com.corporate.events.service.EventWaitlistService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/waitlist")
@RequiredArgsConstructor
public class EventWaitlistController {

    private final EventWaitlistService waitlistService;

    @GetMapping("/events/{eventId}/my-position")
    public ResponseEntity<Map<String, Object>> myPosition(
            @PathVariable Long eventId,
            Principal principal) {

        return ResponseEntity.ok(
                waitlistService.getMyPosition(
                        eventId, principal.getName()));
    }

    @DeleteMapping("/events/{eventId}/leave")
    public ResponseEntity<Map<String, String>> leave(
            @PathVariable Long eventId,
            Principal principal) {

        String message = waitlistService.leaveWaitlist(
                eventId, principal.getName());

        return ResponseEntity.ok(Map.of("message", message));
    }
    @PostMapping("/events/{eventId}/accept")
    public ResponseEntity<Map<String, String>> accept(
            @PathVariable Long eventId,
            Principal principal) {

        String message = waitlistService.acceptOffer(
                eventId, principal.getName());

        return ResponseEntity.ok(Map.of("message", message));
    }

    @PostMapping("/events/{eventId}/decline")
    public ResponseEntity<Map<String, String>> decline(
            @PathVariable Long eventId,
            Principal principal) {

        String message = waitlistService.declineOffer(
                eventId, principal.getName());

        return ResponseEntity.ok(Map.of("message", message));
    }
    @GetMapping("/events/{eventId}/availability")
    public ResponseEntity<Map<String, Object>> availability(
            @PathVariable Long eventId) {

        return ResponseEntity.ok(
                waitlistService.getAvailability(eventId));
    }
    @GetMapping("/events/{eventId}/manage")
    public ResponseEntity<java.util.List<Map<String, Object>>> manage(
            @PathVariable Long eventId,
            Principal principal) {

        return ResponseEntity.ok(
                waitlistService.getEventWaitlist(
                        eventId, principal.getName()));
    }
    @PostMapping("/events/{eventId}/join")
    public ResponseEntity<Map<String, String>> join(
            @PathVariable Long eventId,
            Principal principal) {

        String message = waitlistService.joinWaitlist(
                eventId, principal.getName());

        return ResponseEntity.ok(Map.of("message", message));
    }
}