package com.corporate.events.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FeedbackRequest {
    private Long eventId;
    private Integer rating;
    private String comment;
}