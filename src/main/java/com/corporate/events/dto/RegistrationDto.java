package com.corporate.events.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RegistrationDto {
    private Long id;
    private Long userId;
    private String userFullName;
    private Long eventId;
    private String eventTitle;
    private String status;
    private LocalDateTime registeredAt;
}