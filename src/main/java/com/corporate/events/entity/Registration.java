package com.corporate.events.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "registrations",
    uniqueConstraints = @UniqueConstraint(
        name = "unique_registration",
        columnNames = {"user_id", "event_id"}
    )
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Registration {

    public enum Status {
        REGISTERED,
        CANCELLED,
        ATTENDED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Status status = Status.REGISTERED;

    @Column(name = "registered_at")
    private LocalDateTime registeredAt;
    @Column(name = "ticket_token_hash", length = 64, unique = true)
private String ticketTokenHash;

@Column(name = "checked_in_at")
private LocalDateTime checkedInAt;

@Builder.Default
@Column(name = "ticket_version", nullable = false)
private Integer ticketVersion = 1;

    @PrePersist
    public void onCreate() {
        if (registeredAt == null) {
            registeredAt = LocalDateTime.now();
        }
    }
}
