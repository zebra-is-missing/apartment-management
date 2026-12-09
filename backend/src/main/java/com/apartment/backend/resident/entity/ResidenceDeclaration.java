package com.apartment.backend.resident.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "declarations")
public class ResidenceDeclaration {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "declaration_id")
    private Long id;

    @Column(name = "resident_id", nullable = false)
    private Long residentId;

    @Column(name = "declaration_type", nullable = false, length = 50)
    private String type;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(columnDefinition = "text")
    private String reason;

    @Column(name = "destination_address", columnDefinition = "text")
    private String destinationAddress;

    @Column(name = "permanent_address", columnDefinition = "text")
    private String permanentAddress;

    public enum Type { TEMPORARY_RESIDENCE, TEMPORARY_ABSENCE }

    protected ResidenceDeclaration() {}

    public ResidenceDeclaration(Long residentId) {
        this.residentId = residentId;
    }

    public void update(Type type, LocalDate startDate, LocalDate endDate, String reason,
                       String destinationAddress, String permanentAddress) {
        this.type = type.name();
        this.startDate = startDate;
        this.endDate = endDate;
        this.reason = reason;
        this.destinationAddress = destinationAddress;
        this.permanentAddress = permanentAddress;
    }

    public Long getId() { return id; }
    public Long getResidentId() { return residentId; }
    public Type getType() { return Type.valueOf(type); }
    public LocalDate getStartDate() { return startDate; }
    public LocalDate getEndDate() { return endDate; }
    public String getReason() { return reason; }
    public String getDestinationAddress() { return destinationAddress; }
    public String getPermanentAddress() { return permanentAddress; }
}
