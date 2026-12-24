package com.corporate.events.dto;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class AdminStatsDto {
    public long totalUsers;
    public long totalEvents;
    public long totalRegistrations;
    public long adminCount;
    public long organizerCount;
    public long attendeeCount;
    public long upcomingEvents;
    public long completedEvents;
}
