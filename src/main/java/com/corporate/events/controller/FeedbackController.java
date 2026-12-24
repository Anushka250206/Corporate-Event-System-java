package com.corporate.events.controller;

import com.corporate.events.dto.*;
import com.corporate.events.service.FeedbackService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/feedback")
@RequiredArgsConstructor
public class FeedbackController {
    private final FeedbackService feedbackService;

    @PostMapping
    public ResponseEntity<FeedbackDto> submit(@Valid @RequestBody FeedbackRequest req, Principal principal) {
        return ResponseEntity.ok(feedbackService.submit(req, principal.getName()));
    }

    @GetMapping("/events/{eventId}")
    public ResponseEntity<Map<String, Object>> getEventFeedback(@PathVariable Long eventId) {
        return ResponseEntity.ok(feedbackService.getEventStats(eventId));
    }
}
