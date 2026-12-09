
package com.apartment.backend.apartment.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public class ApartmentRequest {

    @NotBlank(message = "Số căn hộ không được để trống")
    @Size(max = 20)
    private String apartmentNumber;

    @NotNull(message = "Tầng không được để trống")
    @Min(value = 1, message = "Tầng phải lớn hơn hoặc bằng 1")
    private Integer floor;

    @NotNull(message = "Diện tích không được để trống")
    @DecimalMin(value = "0.01", message = "Diện tích phải lớn hơn 0")
    @Digits(integer = 6, fraction = 2)
    private BigDecimal area;

    @Size(max = 50)
    private String apartmentType;

    @Min(value = 0, message = "Số xe máy phải lớn hơn hoặc bằng 0")
    @Max(value = Integer.MAX_VALUE, message = "Số xe máy vượt giới hạn cho phép")
    @Digits(integer = 10, fraction = 0, message = "Số xe máy phải là số nguyên")
    private BigDecimal motorbikeCount;

    @Min(value = 0, message = "Số ô tô phải lớn hơn hoặc bằng 0")
    @Max(value = Integer.MAX_VALUE, message = "Số ô tô vượt giới hạn cho phép")
    @Digits(integer = 10, fraction = 0, message = "Số ô tô phải là số nguyên")
    private BigDecimal carCount;

    public String getApartmentNumber() {
        return apartmentNumber;
    }

    public void setApartmentNumber(String apartmentNumber) {
        this.apartmentNumber = apartmentNumber;
    }

    public Integer getFloor() {
        return floor;
    }

    public void setFloor(Integer floor) {
        this.floor = floor;
    }

    public BigDecimal getArea() {
        return area;
    }

    public void setArea(BigDecimal area) {
        this.area = area;
    }

    public String getApartmentType() {
        return apartmentType;
    }

    public void setApartmentType(String apartmentType) {
        this.apartmentType = apartmentType;
    }

    public BigDecimal getMotorbikeCount() {
        return motorbikeCount;
    }

    public void setMotorbikeCount(BigDecimal motorbikeCount) {
        this.motorbikeCount = motorbikeCount;
    }

    public BigDecimal getCarCount() {
        return carCount;
    }

    public void setCarCount(BigDecimal carCount) {
        this.carCount = carCount;
    }
}
