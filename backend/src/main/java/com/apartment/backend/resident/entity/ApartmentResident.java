package com.apartment.backend.resident.entity;

import com.apartment.backend.apartment.entity.Apartment;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "apartment_residents")
public class ApartmentResident {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "apartment_id", nullable = false)
    private Apartment apartment;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "resident_id", nullable = false)
    private Resident resident;

    @Column(name = "is_head_of_household", nullable = false)
    private Boolean isHeadOfHousehold = false;

    @Column(name = "relationship_to_head", length = 50)
    private String relationshipToHead;

    @Column(name = "move_in_date", nullable = false)
    private LocalDate moveInDate;

    @Column(name = "move_out_date")
    private LocalDate moveOutDate;

    @Column(name = "household_split", nullable = false)
    private boolean householdSplit;

    public ApartmentResident() {
    }

    public Long getId() {
        return id;
    }

    public Apartment getApartment() {
        return apartment;
    }

    public void setApartment(Apartment apartment) {
        this.apartment = apartment;
    }

    public Resident getResident() {
        return resident;
    }

    public void setResident(Resident resident) {
        this.resident = resident;
    }

    public Boolean getIsHeadOfHousehold() {
        return isHeadOfHousehold;
    }

    public void setIsHeadOfHousehold(Boolean isHeadOfHousehold) {
        this.isHeadOfHousehold = isHeadOfHousehold != null ? isHeadOfHousehold : false;
    }

    public String getRelationshipToHead() {
        return relationshipToHead;
    }

    public void setRelationshipToHead(String relationshipToHead) {
        this.relationshipToHead = relationshipToHead;
    }

    public LocalDate getMoveInDate() {
        return moveInDate;
    }

    public void setMoveInDate(LocalDate moveInDate) {
        this.moveInDate = moveInDate;
    }

    public LocalDate getMoveOutDate() {
        return moveOutDate;
    }

    public void setMoveOutDate(LocalDate moveOutDate) {
        this.moveOutDate = moveOutDate;
    }

    public boolean isHouseholdSplit() {
        return householdSplit;
    }

    public void setHouseholdSplit(boolean householdSplit) {
        this.householdSplit = householdSplit;
    }
}
