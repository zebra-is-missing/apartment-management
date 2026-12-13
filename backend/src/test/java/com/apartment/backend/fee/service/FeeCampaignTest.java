package com.apartment.backend.fee.service;

import com.apartment.backend.fee.dto.*;
import com.apartment.backend.fee.entity.*;
import com.apartment.backend.fee.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class FeeCampaignTest {
    FeeRepository fees;
    ApartmentFeeRepository charges;
    FeeApartmentRepository apartments;
    FeeService service;
    ApartmentFeeService chargeService;
    @BeforeEach void init() {
        fees=mock(FeeRepository.class); charges=mock(ApartmentFeeRepository.class); apartments=mock(FeeApartmentRepository.class);
        service=new FeeService(fees,charges,apartments);
        chargeService=new ApartmentFeeService(charges,fees,apartments);
        when(fees.saveAndFlush(any(Fee.class))).thenAnswer(i->{Fee f=i.getArgument(0);f.setFeeId(10L);return f;});
        when(fees.save(any(Fee.class))).thenAnswer(i->{Fee f=i.getArgument(0);f.setFeeId(10L);return f;});
        var occupied = List.of(new FeeApartment(1L,"A101",new BigDecimal("80.00"),2,1),new FeeApartment(2L,"B201",new BigDecimal("65.50"),0,0));
        when(apartments.findOccupiedInPeriod(any(YearMonth.class))).thenReturn(occupied);
        when(apartments.findAll()).thenReturn(List.of(occupied.get(0), occupied.get(1), new FeeApartment(3L,"C301",BigDecimal.TEN,1,1)));
    }
    FeeRequest monthly(String code,String price){return new FeeRequest(code,null,price==null?null:new BigDecimal(price),java.time.YearMonth.from(FeeRules.today()).minusMonths(1).toString(),null,null,"Test");}
    @SuppressWarnings({"rawtypes","unchecked"}) List<ApartmentFee> generated(){
        ArgumentCaptor<Iterable<ApartmentFee>> cap=(ArgumentCaptor)ArgumentCaptor.forClass(Iterable.class);
        verify(charges).saveAll(cap.capture()); List<ApartmentFee> result=new ArrayList<>();cap.getValue().forEach(result::add);return result;
    }
    @Test void currentAndFuturePeriodsRejected(){
        var now=java.time.YearMonth.from(FeeRules.today());
        for(var period: List.of(now, now.plusMonths(1))) {
            var ex=assertThrows(ResponseStatusException.class,()->service.createFee(new FeeRequest("WATER",null,null,period.toString(),null,null,"")));
            assertEquals("Chưa đến kỳ mở khoản thu",ex.getReason());
        }
        verify(charges,never()).saveAll(any());
    }
    @Test void zeroUtilityCompletesAndCanBeCorrected(){
        Fee fee=new Fee(); fee.setFeeCode("WATER"); fee.setFeeCategory("MANDATORY");
        ApartmentFee charge=new ApartmentFee();
        FeeRules.setUtilityAmount(charge, BigDecimal.ZERO);
        assertEquals("PAID",charge.getPaymentStatus());
        assertEquals("COMPLETED",FeeRules.status(fee,List.of(charge)));
        FeeRules.setUtilityAmount(charge, BigDecimal.TEN);
        assertEquals("UNPAID",charge.getPaymentStatus());
    }
    @Test void serviceFeeCreatesOnlyForOccupiedApartments(){
        assertEquals("OPEN",service.createFee(monthly("SERVICE","10000")).status());
        var rows=generated();assertEquals(2,rows.size());
        assertEquals(0,new BigDecimal("800000").compareTo(rows.get(0).getAmountDue()));
        assertEquals(0,new BigDecimal("655000").compareTo(rows.get(1).getAmountDue()));
        assertEquals("UNPAID",rows.get(0).getPaymentStatus());assertEquals(java.time.YearMonth.from(FeeRules.today()).atEndOfMonth(),rows.get(0).getDueDate());
        verify(apartments).findOccupiedInPeriod(YearMonth.parse(monthly("SERVICE", "10000").feePeriod()));
        verify(apartments, never()).findAll();
    }
    @Test void noOccupiedApartmentsRejectsEmptyCampaign() {
        when(apartments.findOccupiedInPeriod(any(YearMonth.class))).thenReturn(List.of());
        assertThrows(ResponseStatusException.class, () -> service.createFee(monthly("SERVICE", "10000")));
        verify(fees, never()).saveAndFlush(any());
        verify(charges, never()).saveAll(any());
    }
    @Test void otherFeeRejectsVacantApartment() {
        String period = monthly("SERVICE", "10000").feePeriod();
        var error = assertThrows(ResponseStatusException.class, () -> chargeService.createApartmentFee(
                new ApartmentFeeRequest(3L, null, "OTHER", BigDecimal.TEN, "", "Thẻ", period)));
        assertTrue(error.getReason().contains("không có cư dân"));
        verify(charges, never()).save(any());
    }
    @Test void otherFeeSavesSelectedPeriod() {
        String period = monthly("SERVICE", "10000").feePeriod();
        when(charges.save(any(ApartmentFee.class))).thenAnswer(i -> i.getArgument(0));
        var result = chargeService.createApartmentFee(new ApartmentFeeRequest(1L, null, "OTHER", BigDecimal.TEN, "", "Thẻ", period));
        assertEquals(period, result.feePeriod());
        assertEquals(java.time.YearMonth.parse(period).plusMonths(1).atEndOfMonth(), result.dueDate());
    }
    @Test void invalidPriceAndDuplicateAreRejected(){
        assertThrows(ResponseStatusException.class,()->service.createFee(monthly("SERVICE","2499")));
        assertThrows(ResponseStatusException.class,()->service.createFee(monthly("SERVICE","16501")));
        assertThrows(ResponseStatusException.class,()->service.createFee(monthly("MANAGEMENT","6999")));
        when(fees.findByFeeCodeAndFeePeriod("SERVICE", monthly("SERVICE", "10000").feePeriod()))
                .thenReturn(Optional.of(new Fee()));
        assertThrows(ResponseStatusException.class,()->service.createFee(monthly("SERVICE","10000")));
        verify(charges,never()).saveAll(any());
    }
    @Test void parkingBillsOnlyOccupiedApartmentsWithVehicles() {
        when(apartments.findAllForParkingGeneration()).thenReturn(List.of(
                new FeeApartment(1L, "A101", new BigDecimal("80.00"), 2, 1),
                new FeeApartment(2L, "B201", new BigDecimal("65.50"), 0, 0),
                new FeeApartment(3L, "C301", new BigDecimal("80.00"), 1, 1)));

        service.createFee(monthly("PARKING", null));

        var rows = generated();
        assertEquals(List.of(1L, 1L), rows.stream().map(ApartmentFee::getApartmentId).toList());
        assertEquals(0, new BigDecimal("140000").compareTo(rows.get(0).getAmountDue()));
        assertEquals(2, rows.get(0).getMotorbikeSnapshot());
        assertEquals(0, new BigDecimal("1200000").compareTo(rows.get(1).getAmountDue()));
        assertEquals(1, rows.get(1).getCarSnapshot());
    }

    @Test void existingParkingCampaignSkipsVacantApartmentsWhenBillingRemainingVehicles() {
        Fee fee = new Fee();
        fee.setFeeId(10L);
        fee.setFeePeriod(monthly("PARKING", null).feePeriod());
        fee.setCalculationType(ParkingChargeService.INCREMENTAL);
        when(fees.findByFeeCodeAndFeePeriod("PARKING", fee.getFeePeriod())).thenReturn(Optional.of(fee));
        when(apartments.remainingForParking(10L)).thenReturn(List.of(
                new FeeApartment(1L, "A101", new BigDecimal("80.00"), 1, 0),
                new FeeApartment(3L, "C301", new BigDecimal("80.00"), 1, 1)));

        service.createFee(monthly("PARKING", null));

        assertEquals(List.of(1L), generated().stream().map(ApartmentFee::getApartmentId).toList());
        verify(apartments).findAllForParkingGeneration();
    }
    @Test void utilitiesStartWithNullAmount(){service.createFee(monthly("WATER",null));var rows=generated();assertEquals(2,rows.size());assertNull(rows.get(0).getAmountDue());}
    @Test void donationDoesNotGenerateCharges(){var now=FeeRules.today();service.createFee(new FeeRequest("DONATION","Quỹ A",null,null,now,now.plusDays(1),""));verify(charges,never()).saveAll(any());}
    @Test void expiredDonationCannotBeUsed(){Fee f=new Fee();f.setFeeCode("DONATION");f.setIsActive(true);f.setOpenUntil(FeeRules.today().minusDays(1));when(fees.findForUpdate(10L)).thenReturn(Optional.of(f));assertThrows(ResponseStatusException.class,()->chargeService.createApartmentFee(new ApartmentFeeRequest(1L,10L,"VOLUNTARY",BigDecimal.TEN,"")));verify(charges,never()).save(any());}
    @Test void autoCalculatedChargeCannotBeEdited(){Fee f=new Fee();f.setFeeCode("SERVICE");ApartmentFee c=new ApartmentFee();c.setFeeId(10L);when(charges.findAllByIdsForUpdate(List.of(1L))).thenReturn(List.of(c));when(fees.findById(10L)).thenReturn(Optional.of(f));assertThrows(ResponseStatusException.class,()->chargeService.updateApartmentFee(1L,new ApartmentFeeRequest(null,null,null,BigDecimal.TEN,null)));}
    @Test void completionAndOverdueAreDerived(){Fee f=new Fee();f.setFeeCategory("MANDATORY");ApartmentFee c=new ApartmentFee();c.setDueDate(FeeRules.today().minusDays(1));c.setAmountDue(BigDecimal.TEN);assertEquals("OVERDUE",FeeRules.paymentStatus(c));assertEquals("OPEN",FeeRules.status(f,List.of(c)));c.setPaymentStatus("PAID");assertEquals("COMPLETED",FeeRules.status(f,List.of(c)));}
    @Test void providerAmountCanBeSavedAndReadAgain(){
        Fee f=new Fee();f.setFeeId(10L);f.setFeeName("Phí điện");f.setFeeCode("ELECTRICITY");f.setFeeCategory("MANDATORY");f.setCalculationType("PROVIDER");
        ApartmentFee c=new ApartmentFee();c.setApartmentFeeId(1L);c.setFeeId(10L);c.setApartmentId(1L);c.setFeePeriod(java.time.YearMonth.from(FeeRules.today()).minusMonths(1).toString());
        when(charges.findAllByIdsForUpdate(List.of(1L))).thenReturn(List.of(c));
        when(charges.findById(1L)).thenReturn(Optional.of(c));when(fees.findById(10L)).thenReturn(Optional.of(f));when(fees.findAll()).thenReturn(List.of(f));when(charges.save(c)).thenReturn(c);
        assertEquals(0,BigDecimal.valueOf(350000).compareTo(chargeService.updateApartmentFee(1L,new ApartmentFeeRequest(null,null,null,BigDecimal.valueOf(350000),null)).amountDue()));
        assertEquals(0,BigDecimal.valueOf(350000).compareTo(chargeService.getApartmentFeeById(1L).amountDue()));verify(charges).save(c);
    }
}
