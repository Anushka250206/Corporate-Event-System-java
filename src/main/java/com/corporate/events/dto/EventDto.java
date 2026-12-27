package com.corporate.events.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventDto {
    private Long id;
    private String title;
    private String description;
    private LocalDateTime eventDate;
    private String location;
    private String category;
    private String status;
    private Integer seatLimit;
    private Integer registeredCount;
    private Integer availableSeats;
    private Long organizerId;
    private String organizerName;
}