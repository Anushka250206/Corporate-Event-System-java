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
    public void toggleUserActive(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        user.setActive(!Boolean.TRUE.equals(user.getActive()));
        userRepository.save(user);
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