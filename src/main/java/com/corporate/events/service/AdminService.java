package com.corporate.events.service;

import com.corporate.events.dto.*;
import com.corporate.events.entity.*;
import com.corporate.events.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final RegistrationRepository registrationRepository;

    @Transactional(readOnly = true)
    public AdminStatsDto getStats() {
        return AdminStatsDto.builder()
                .totalUsers(userRepository.count())
                .totalEvents(eventRepository.count())
                .totalRegistrations(registrationRepository.count())
                .adminCount(userRepository.countByRole(User.Role.ADMIN))
                .organizerCount(userRepository.countByRole(User.Role.ORGANIZER))
                .attendeeCount(userRepository.countByRole(User.Role.ATTENDEE))
                .upcomingEvents(eventRepository.findByStatus(
                        Event.Status.UPCOMING).size())
                .completedEvents(eventRepository.findByStatus(
                        Event.Status.COMPLETED).size())
                .build();
    }

    @Transactional(readOnly = true)
    public List<UserDto> getAllUsers() {
        return userRepository.findAll()
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public void toggleUserActive(Long id, String actorEmail) {
        User actor = userRepository.findByEmail(actorEmail)
                .orElseThrow(() ->
                        new org.springframework.security.access.AccessDeniedException(
                                "Administrator not found"));

        if (actor.getRole() != User.Role.ADMIN ||
                !Boolean.TRUE.equals(actor.getActive())) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Administrator access required");
        }

        if (actor.getId().equals(id)) {
            throw new IllegalArgumentException(
                    "You cannot deactivate your own administrator account");
        }

        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        if (user.getRole() == User.Role.ADMIN
                && Boolean.TRUE.equals(user.getActive())
                && userRepository.countByRoleAndActive(User.Role.ADMIN, true) <= 1) {
            throw new IllegalArgumentException(
                    "Cannot deactivate the last active administrator");
        }

        user.setActive(!Boolean.TRUE.equals(user.getActive()));
        userRepository.save(user);
    }

    @Transactional
    public UserDto updateUserRole(Long userId, String roleName, String actorEmail) {

        User actor = userRepository.findByEmail(actorEmail)
                .orElseThrow(() ->
                        new org.springframework.security.access.AccessDeniedException(
                                "Administrator not found"));

        if (actor.getRole() != User.Role.ADMIN ||
                !Boolean.TRUE.equals(actor.getActive())) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Administrator access required");
        }

        User target = userRepository.findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        if (target.getId().equals(actor.getId())) {
            throw new IllegalArgumentException(
                    "You cannot change your own role");
        }

        if (target.getRole() == User.Role.ADMIN) {
            throw new IllegalArgumentException(
                    "Administrator roles cannot be changed here");
        }

        User.Role newRole;

        try {
            newRole = User.Role.valueOf(roleName.trim().toUpperCase());
        } catch (Exception ex) {
            throw new IllegalArgumentException("Invalid role");
        }

        if (newRole != User.Role.ATTENDEE &&
                newRole != User.Role.ORGANIZER) {
            throw new IllegalArgumentException(
                    "Only ATTENDEE and ORGANIZER roles are allowed");
        }

        target.setRole(newRole);

        return toDto(userRepository.save(target));
    }
    private UserDto toDto(User user) {
        return UserDto.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .role(user.getRole().name())
                .companyId(user.getCompany() == null
                        ? null : user.getCompany().getId())
                .departmentId(user.getDepartment() == null
                        ? null : user.getDepartment().getId())
                .active(user.getActive())
                .createdAt(user.getCreatedAt())
                .build();
    }
}