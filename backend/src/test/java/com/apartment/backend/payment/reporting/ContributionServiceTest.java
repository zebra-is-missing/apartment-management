package com.apartment.backend.payment.reporting;

import com.apartment.backend.payment.entity.*;
import com.apartment.backend.payment.repository.*;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import java.math.BigDecimal;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import com.apartment.backend.fee.entity.ApartmentFee;
import com.apartment.backend.fee.repository.ApartmentFeeRepository;

class ContributionServiceTest {
    @Test void recordsActualVoluntaryAmountWithoutChangingSuggestedAmount() {
        ApartmentFeeRepository fees = mock(ApartmentFeeRepository.class);
        PaymentRepository payments = mock(PaymentRepository.class);
        PaymentDetailRepository details = mock(PaymentDetailRepository.class);
        NamedParameterJdbcTemplate jdbc = mock(NamedParameterJdbcTemplate.class);
        ApartmentFee fee = new ApartmentFee(); fee.setApartmentFeeId(1003L); fee.setApartmentId(131L); fee.setFeeId(783L);
        fee.setAmountDue(new BigDecimal("50000")); fee.setPaymentStatus("UNPAID");
        when(fees.findAllByIdsForUpdate(List.of(1003L))).thenReturn(List.of(fee));
        when(jdbc.queryForList(anyString(), anyMap())).thenReturn(List.of(new HashMap<>(Map.of("fee_id", 783L, "fee_name", "Quỹ vì người nghèo", "fee_category", "VOLUNTARY"))));
        when(payments.save(any(Payment.class))).thenAnswer(call -> { Payment p = call.getArgument(0); p.setPaymentId(2003L); return p; });
        ContributionService service = new ContributionService(fees, payments, details, jdbc, java.time.Clock.systemUTC());
        Map<String,Object> result = service.record(new ContributionRequest(131L, 999L, Payment.PaymentMethod.CASH, List.of(new ContributionRequest.Item(1003L, new BigDecimal("123456.50")))), 66L);
        assertEquals(new BigDecimal("123456.50"), result.get("totalAmount"));
        ArgumentCaptor<Payment> paymentCaptor = ArgumentCaptor.forClass(Payment.class);
        verify(payments).save(paymentCaptor.capture());
        assertEquals(66L, paymentCaptor.getValue().getReceivedBy());
        ArgumentCaptor<PaymentDetail> captured = ArgumentCaptor.forClass(PaymentDetail.class);
        verify(details).save(captured.capture());
        assertEquals(new BigDecimal("123456.50"), captured.getValue().getAmountPaid());
        assertEquals(new BigDecimal("50000"), fee.getAmountDue());
        assertEquals("PAID", fee.getPaymentStatus());
        // A second submission cannot create another receipt for the same obligation.
        assertThrows(IllegalArgumentException.class, () -> service.record(new ContributionRequest(131L, 999L, Payment.PaymentMethod.CASH, List.of(new ContributionRequest.Item(1003L, new BigDecimal("123456.50")))), 66L));
        verify(payments, times(1)).save(any(Payment.class));
    }

    @Test void voluntaryNeverCreatesDebtOrOverdueEvenWhenSuggestedAmountExceedsDonation() {
        Map<String,Object> row = new HashMap<>(); row.put("feeName", "Quỹ từ thiện"); row.put("feeCategory", "VOLUNTARY");
        row.put("amountDue", new BigDecimal("50000")); row.put("amountPaid", new BigDecimal("10000")); row.put("paymentStatus", "PAID"); row.put("dueDate", "2020-01-01");
        PaymentWorkspaceService.enrich(row);
        assertEquals("VOLUNTARY", row.get("requirement")); assertEquals(new BigDecimal("10000"), row.get("collectedAmount"));
        assertEquals(BigDecimal.ZERO, row.get("outstandingAmount")); assertEquals(false, row.get("overdue"));
        row.put("paymentStatus", "UNPAID"); row.put("amountPaid", null); PaymentWorkspaceService.enrich(row);
        assertEquals(BigDecimal.ZERO, row.get("outstandingAmount")); assertEquals(false, row.get("overdue"));
    }

    @Test void codeWinsOverDisplayNameAndOtherIsMandatory() {
        assertEquals(FeeGroup.WATER, FeeGroup.classify("WATER", "MANDATORY", "Tên tùy ý"));
        assertEquals(FeeGroup.OTHER, FeeGroup.classify("OTHER", "MANDATORY", "Phí điện bổ sung"));
        assertEquals(FeePolicy.MANDATORY, FeePolicy.resolve(FeeGroup.OTHER, "OTHER"));
        assertEquals(FeeGroup.CONTRIBUTION, FeeGroup.classify("DONATION", "VOLUNTARY", "Tên tùy ý"));
    }

    @Test void assignmentMandatoryNamesCannotBeMadeVoluntaryByLegacyCategoryMismatch() {
        assertEquals(FeeGroup.CONTRIBUTION, FeeGroup.classify("VOLUNTARY", "Quỹ nước sạch"));
        assertEquals(FeePolicy.MANDATORY, FeePolicy.resolve(FeeGroup.classify("VOLUNTARY", "Phí dịch vụ chung cư"), "VOLUNTARY"));
        assertEquals(FeePolicy.MANDATORY, FeePolicy.resolve(FeeGroup.classify("VOLUNTARY", "Phí quản lý chung cư"), "VOLUNTARY"));
    }
}
