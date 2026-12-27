package com.corporate.events.service;

import com.corporate.events.entity.EventWaitlist;
import com.corporate.events.repository.EventWaitlistRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
public class WaitlistExpirationJob {

    private final EventWaitlistRepository waitlistRepository;
    private final EventWaitlistService waitlistService;

    @Scheduled(fixedDelay = 60000)
    public void expireOffers() {

        List<Long> eventIds = waitlistRepository
                .findByStatusAndOfferExpiresAtBefore(
                        EventWaitlist.Status.OFFERED,
                        LocalDateTime.now())
                .stream()
                .map(entry -> entry.getEvent().getId())
                .distinct()
                .toList();

        for (Long eventId : eventIds) {
            try {
                waitlistService.expireOffersForEvent(eventId);
            } catch (Exception ex) {
                System.err.println(
                        "Failed to expire waitlist offers for event "
                        + eventId + ": " + ex.getMessage());
            }
        }
    }
}