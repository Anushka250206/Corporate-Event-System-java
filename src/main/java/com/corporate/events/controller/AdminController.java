package com.corporate.events.controller;

import com.corporate.events.dto.*;
import com.corporate.events.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {
    private final AdminService adminService;

    @GetMapping("/stats")
    public ResponseEntity<AdminStatsDto> stats() {
        return ResponseEntity.ok(adminService.getStats());
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserDto>> users() {
        return ResponseEntity.ok(adminService.getAllUsers());
    }

    @PatchMapping("/users/{id}/role")
    public ResponseEntity<UserDto> updateRole(
            @PathVariable Long id,
            @RequestBody java.util.Map<String, String> body,
            java.security.Principal principal) {

        return ResponseEntity.ok(
                adminService.updateUserRole(
                        id, body.get("role"), principal.getName()));
    }
    @PatchMapping("/users/{id}/toggle")
    public ResponseEntity<Void> toggleUser(@PathVariable Long id, java.security.Principal principal) {
        adminService.toggleUserActive(id, principal.getName());
        return ResponseEntity.ok().build();
    }
}
