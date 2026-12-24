package com.corporate.events.dto;
import lombok.*;

@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class AuthResponse {
    public String token;
    public String email;
    public String fullName;
    public String role;
    public Long userId;
}
