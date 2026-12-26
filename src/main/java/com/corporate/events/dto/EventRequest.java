package com.corporate.events.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EventRequest {
    private String title;
    private String description;
    private LocalDateTime eventDate;
    private String location;
    private String category;
    private Integer seatLimit;
}