package com.corporate.events.controller;

import com.corporate.events.service.TicketService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/tickets")
@RequiredArgsConstructor
public class TicketController {

    private final TicketService ticketService;

    @PostMapping("/registrations/{registrationId}/issue")
    public ResponseEntity<Map<String, String>> issueTicket(
            @PathVariable Long registrationId,
            Principal principal) {

        String token = ticketService.issueTicket(
                registrationId, principal.getName());

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(Map.of("token", token));
    }

    @PostMapping("/check-in")
    public ResponseEntity<Map<String, String>> checkIn(
            @RequestBody Map<String, String> request,
            Principal principal) {

        String token = request.get("token");

        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException(
                    "Ticket token is required");
        }

      Long eventId;

try {
    eventId = Long.valueOf(request.get("eventId"));
} catch (Exception ex) {
    throw new IllegalArgumentException("Valid event ID is required");
}

String result = ticketService.checkIn(
        token, eventId, principal.getName());

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(Map.of("message", result));
    }
}