package com.apartment.backend.apartment.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.LocalDate;

@Entity
@Table(name = "apartment_vehicles")
public class ApartmentVehicle {
    public enum Type { MOTORBIKE, CAR }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "vehicle_id")
    private Long id;

    @Column(name = "apartment_id", nullable = false)
    private Long apartmentId;

    @Column(name = "plate_number", nullable = false, length = 20)
    private String plateNumber;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "vehicle_type", nullable = false, length = 10)
    private Type type;

    @Column(name = "vehicle_model", length = 80)
    private String model;

    @Column(name = "registered_on", nullable = false)
    private LocalDate registeredOn;

    @Column(name = "cancelled_on")
    private LocalDate cancelledOn;

    protected ApartmentVehicle() {}

    public ApartmentVehicle(Long apartmentId, String plateNumber, Type type, String model, LocalDate registeredOn) {
        this.apartmentId = apartmentId;
        this.plateNumber = plateNumber;
        this.type = type;
        this.model = model;
        this.registeredOn = registeredOn;
    }

    public Long getId() { return id; }
    public Long getApartmentId() { return apartmentId; }
    public String getPlateNumber() { return plateNumber; }
    public Type getType() { return type; }
    public String getModel() { return model; }
    public LocalDate getRegisteredOn() { return registeredOn; }
    public LocalDate getCancelledOn() { return cancelledOn; }
    public void setPlateNumber(String plateNumber) { this.plateNumber = plateNumber; }
    public void setModel(String model) { this.model = model; }
    public void cancel(LocalDate day) { this.cancelledOn = day; }
}
