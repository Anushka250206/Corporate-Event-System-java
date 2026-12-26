package com.corporate.events.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserDto {
    private Long id;
    private String fullName;
    private String email;
    private String role;
    private Long companyId;
    private Long departmentId;
    private Boolean active;
    private LocalDateTime createdAt;
}