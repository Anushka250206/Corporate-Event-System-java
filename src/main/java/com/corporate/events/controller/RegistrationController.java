package com.corporate.events.controller;

import com.corporate.events.dto.RegistrationDto;
import com.corporate.events.service.RegistrationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;   // ✅ added
import java.util.List;

@RestController
@RequestMapping("/api/registrations")
@RequiredArgsConstructor
public class RegistrationController {
    private final RegistrationService registrationService;

    @PostMapping("/events/{eventId}")
    public ResponseEntity<RegistrationDto> register(@PathVariable Long eventId, Authentication principal) {
        return ResponseEntity.ok(registrationService.register(eventId, principal.getName()));
    }

    @DeleteMapping("/events/{eventId}")
    public ResponseEntity<Void> cancel(@PathVariable Long eventId, Authentication principal) {
        registrationService.cancel(eventId, principal.getName());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/events/{eventId}/attendance/{registrationId}")
    @org.springframework.security.access.prepost.PreAuthorize(
            "hasAnyRole('ADMIN','ORGANIZER')")
    public ResponseEntity<RegistrationDto> markAttendance(
            @PathVariable Long eventId,
            @PathVariable Long registrationId,
            Authentication authentication) {

        return ResponseEntity.ok(
                registrationService.markAttendance(
                        eventId,
                        registrationId,
                        authentication.getName()));
    }
    @GetMapping("/my")
    public ResponseEntity<List<RegistrationDto>> myRegistrations(Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(registrationService.getMyRegistrations(email));
    }

    @GetMapping("/events/{eventId}")
    public ResponseEntity<List<RegistrationDto>> eventRegistrations(
            @PathVariable Long eventId,
            Authentication authentication) {

        return ResponseEntity.ok(
                registrationService.getEventRegistrations(
                        eventId, authentication.getName()));
    }
}