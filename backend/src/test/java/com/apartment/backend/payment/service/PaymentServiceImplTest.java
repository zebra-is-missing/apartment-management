package com.apartment.backend.payment.service;

import com.apartment.backend.payment.entity.ApartmentFee;
import com.apartment.backend.payment.entity.Payment;
import com.apartment.backend.payment.entity.PaymentDetail;
import com.apartment.backend.payment.repository.ApartmentFeeRepository;
import com.apartment.backend.payment.repository.PaymentDetailRepository;
import com.apartment.backend.payment.repository.PaymentRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class PaymentServiceImplTest {

   @Autowired
   private PaymentServiceImpl paymentService;

   @Autowired
   private PaymentRepository paymentRepository;

   @Autowired
   private PaymentDetailRepository paymentDetailRepository;

   @Autowired
   private ApartmentFeeRepository apartmentFeeRepository;

   @PersistenceContext
   private EntityManager entityManager;

   private Long getExistingApartmentId() {
       Number result = (Number) entityManager
               .createNativeQuery("SELECT MIN(apartment_id) FROM apartments")
               .getSingleResult();
       assertNotNull(result, "No apartments exist in the current test database.");
       return result.longValue();
   }

   private Long getDifferentApartmentId(Long excludeApartmentId) {
       Number result = (Number) entityManager
               .createNativeQuery(
                       "SELECT apartment_id FROM apartments WHERE apartment_id != :exclude ORDER BY apartment_id LIMIT 1"
               )
               .setParameter("exclude", excludeApartmentId)
               .getSingleResult();
       assertNotNull(result, "No second apartment exists for cross-apartment validation.");
       return result.longValue();
   }

   private List<Long> getExistingFeeIds(int count) {
       @SuppressWarnings("unchecked")
       List<Number> results = entityManager
               .createNativeQuery("SELECT fee_id FROM fees ORDER BY fee_id")
               .getResultList();

       assertTrue(results.size() >= count,
               "Not enough fee rows exist in the current test database to generate valid fixture data.");

       return results.stream()
               .limit(count)
               .map(Number::longValue)
               .collect(Collectors.toList());
   }

   private ApartmentFee createApartmentFeeWithCustomReference(
           Long apartmentId,
           Long feeId,
           BigDecimal amountDue,
           ApartmentFee.PaymentStatus status,
           String feePeriod
   ) {
       Long validApartmentId = apartmentId != null ? apartmentId : getExistingApartmentId();
       Long validFeeId = feeId != null ? feeId : getExistingFeeIds(1).get(0);

       ApartmentFee apartmentFee = new ApartmentFee();
       apartmentFee.setApartmentId(validApartmentId);
       apartmentFee.setFeeId(validFeeId);
       apartmentFee.setFeePeriod(feePeriod);
       apartmentFee.setAmountDue(amountDue);
       apartmentFee.setDueDate(LocalDate.now());
       apartmentFee.setPaymentStatus(status);

       return apartmentFeeRepository.saveAndFlush(apartmentFee);
   }

   @Test //TC01
   void confirmPayment_shouldCreatePaymentAndUpdateApartmentFees() {
       Long apartmentId = getExistingApartmentId();
       List<Long> feeIds = getExistingFeeIds(3);

       ApartmentFee feeOne = createApartmentFeeWithCustomReference(
               apartmentId, feeIds.get(0), new BigDecimal("500000.00"), ApartmentFee.PaymentStatus.UNPAID, "2025-01"
       );
       ApartmentFee feeTwo = createApartmentFeeWithCustomReference(
               apartmentId, feeIds.get(1), new BigDecimal("150000.00"), ApartmentFee.PaymentStatus.UNPAID, "2025-02"
       );
       ApartmentFee feeThree = createApartmentFeeWithCustomReference(
               apartmentId, feeIds.get(2), new BigDecimal("100000.00"), ApartmentFee.PaymentStatus.UNPAID, "2025-03"
       );

       Long previousPaidApartmentId = getDifferentApartmentId(apartmentId);
       Long previousPaidFeeId = getExistingFeeIds(1).get(0);
       ApartmentFee alreadyPaidFee = createApartmentFeeWithCustomReference(
               previousPaidApartmentId,
               previousPaidFeeId,
               new BigDecimal("100000.00"),
               ApartmentFee.PaymentStatus.PAID,
               "2025-04"
       );

       Long otherApartmentId = getDifferentApartmentId(apartmentId);
       Long unrelatedFeeId = getExistingFeeIds(1).get(0);
       ApartmentFee unrelatedFee = createApartmentFeeWithCustomReference(
               otherApartmentId,
               unrelatedFeeId,
               new BigDecimal("900000.00"),
               ApartmentFee.PaymentStatus.UNPAID,
               "2025-05"
       );

       Payment payment = paymentService.confirmPayment(
               apartmentId,
               List.of(feeOne.getApartmentFeeId(), feeTwo.getApartmentFeeId(), feeThree.getApartmentFeeId()),
               Payment.PaymentMethod.BANK_TRANSFER,
               1L
       );

       entityManager.flush();
       entityManager.clear();

       Payment savedPayment = paymentRepository.findById(payment.getPaymentId()).orElseThrow();

       assertNotNull(savedPayment.getPaymentId());
       assertEquals(0, new BigDecimal("750000.00").compareTo(savedPayment.getTotalAmount()));
       assertEquals(Payment.PaymentMethod.BANK_TRANSFER, savedPayment.getPaymentMethod());
       assertEquals(apartmentId, savedPayment.getApartmentId());
       assertEquals(1L, savedPayment.getReceivedBy());
       assertNotNull(savedPayment.getPaidAt());

       List<PaymentDetail> details = paymentDetailRepository.findByPaymentId(savedPayment.getPaymentId());
       assertEquals(3, details.size());

       Map<Long, PaymentDetail> detailMap = details.stream()
               .collect(Collectors.toMap(PaymentDetail::getApartmentFeeId, detail -> detail));

       assertTrue(detailMap.containsKey(feeOne.getApartmentFeeId()));
       assertTrue(detailMap.containsKey(feeTwo.getApartmentFeeId()));
       assertTrue(detailMap.containsKey(feeThree.getApartmentFeeId()));

       assertEquals(0, new BigDecimal("500000.00").compareTo(detailMap.get(feeOne.getApartmentFeeId()).getAmountPaid()));
       assertEquals(0, new BigDecimal("150000.00").compareTo(detailMap.get(feeTwo.getApartmentFeeId()).getAmountPaid()));
       assertEquals(0, new BigDecimal("100000.00").compareTo(detailMap.get(feeThree.getApartmentFeeId()).getAmountPaid()));

       assertEquals(ApartmentFee.PaymentStatus.PAID, apartmentFeeRepository.findById(feeOne.getApartmentFeeId()).orElseThrow().getPaymentStatus());
       assertEquals(ApartmentFee.PaymentStatus.PAID, apartmentFeeRepository.findById(feeTwo.getApartmentFeeId()).orElseThrow().getPaymentStatus());
       assertEquals(ApartmentFee.PaymentStatus.PAID, apartmentFeeRepository.findById(feeThree.getApartmentFeeId()).orElseThrow().getPaymentStatus());

       assertEquals(ApartmentFee.PaymentStatus.PAID, apartmentFeeRepository.findById(alreadyPaidFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(unrelatedFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }

   @Test //TC02
   void confirmPayment_shouldRejectAlreadyPaidApartmentFee() {
       Long apartmentId = getExistingApartmentId();
       Long feeId = getExistingFeeIds(1).get(0);
       ApartmentFee apartmentFee = createApartmentFeeWithCustomReference(
               apartmentId,
               feeId,
               new BigDecimal("250000.00"),
               ApartmentFee.PaymentStatus.PAID,
               "2025-06"
       );

       long paymentCountBefore = paymentRepository.count();
       long detailCountBefore = paymentDetailRepository.count();

       assertEquals(ApartmentFee.PaymentStatus.PAID, apartmentFee.getPaymentStatus());

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(apartmentFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                       1L
               )
       );

       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals(ApartmentFee.PaymentStatus.PAID, apartmentFeeRepository.findById(apartmentFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }

   @Test //TC03
   void confirmPayment_shouldRejectFeeBelongingToAnotherApartment() {
       Long apartmentId = getExistingApartmentId();
       Long otherApartmentId = getDifferentApartmentId(apartmentId);
       Long feeId = getExistingFeeIds(1).get(0);
       ApartmentFee apartmentFee = createApartmentFeeWithCustomReference(
               otherApartmentId,
               feeId,
               new BigDecimal("350000.00"),
               ApartmentFee.PaymentStatus.UNPAID,
               "2025-07"
       );

       long paymentCountBefore = paymentRepository.count();
       long detailCountBefore = paymentDetailRepository.count();

       assertEquals(otherApartmentId, apartmentFee.getApartmentId());
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFee.getPaymentStatus());

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(apartmentFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                       1L
               )
       );

       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(apartmentFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }

   @Test //TC04
   void confirmPayment_shouldRejectNonExistentApartmentFee() {
       Long apartmentId = getExistingApartmentId();
       long paymentCountBefore = paymentRepository.count();
       long detailCountBefore = paymentDetailRepository.count();

       Long missingFeeId = Long.MAX_VALUE;
       assertFalse(apartmentFeeRepository.existsById(missingFeeId));

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(missingFeeId),
                       Payment.PaymentMethod.BANK_TRANSFER,
                       1L
               )
       );

       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());

       Long validFeeId = getExistingFeeIds(1).get(0);
       ApartmentFee validFee = createApartmentFeeWithCustomReference(
               apartmentId,
               validFeeId,
               new BigDecimal("100000.00"),
               ApartmentFee.PaymentStatus.UNPAID,
               "2025-08"
       );
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }

   @Test //TC05
   void confirmPayment_shouldRejectDuplicateApartmentFeeIds() {
       Long apartmentId = getExistingApartmentId();
       List<Long> feeIds = getExistingFeeIds(2);
       long paymentCountBefore = paymentRepository.count();
       long detailCountBefore = paymentDetailRepository.count();

       ApartmentFee feeOne = createApartmentFeeWithCustomReference(
               apartmentId,
               feeIds.get(0),
               new BigDecimal("100000.00"),
               ApartmentFee.PaymentStatus.UNPAID,
               "2025-09"
       );
       ApartmentFee feeTwo = createApartmentFeeWithCustomReference(
               apartmentId,
               feeIds.get(1),
               new BigDecimal("200000.00"),
               ApartmentFee.PaymentStatus.UNPAID,
               "2025-10"
       );

       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(feeOne.getApartmentFeeId()).orElseThrow().getPaymentStatus());
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(feeTwo.getApartmentFeeId()).orElseThrow().getPaymentStatus());

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(feeOne.getApartmentFeeId(), feeTwo.getApartmentFeeId(), feeOne.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                       1L
               )
       );

       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(feeOne.getApartmentFeeId()).orElseThrow().getPaymentStatus());
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(feeTwo.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }

   @Test //TC06
   void confirmPayment_shouldRejectEntireRequestWhenOneFeeIdIsInvalid() {
       Long apartmentId = getExistingApartmentId();
       List<Long> feeIds = getExistingFeeIds(2);
       long paymentCountBefore = paymentRepository.count();
       long detailCountBefore = paymentDetailRepository.count();

       ApartmentFee validFee = createApartmentFeeWithCustomReference(
               apartmentId,
               feeIds.get(0),
               new BigDecimal("120000.00"),
               ApartmentFee.PaymentStatus.UNPAID,
               "2025-11"
       );

       Long invalidFeeId = Long.MAX_VALUE;
       assertFalse(apartmentFeeRepository.existsById(invalidFeeId));
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(validFee.getApartmentFeeId(), invalidFeeId),
                       Payment.PaymentMethod.BANK_TRANSFER,
                       1L
               )
       );

       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }

   @Test //TC07
   void confirmPayment_shouldRejectEmptyApartmentFeeIds() {
       Long apartmentId = getExistingApartmentId();
       long paymentCountBefore = paymentRepository.count();
       long detailCountBefore = paymentDetailRepository.count();

       Long validFeeId = getExistingFeeIds(1).get(0);
       ApartmentFee validFee = createApartmentFeeWithCustomReference(
               apartmentId,
               validFeeId,
               new BigDecimal("140000.00"),
               ApartmentFee.PaymentStatus.UNPAID,
               "2025-12"
       );

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(),
                       Payment.PaymentMethod.BANK_TRANSFER,
                       1L
               )
       );

       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }

   @Test //TC08
   void confirmPayment_shouldRejectNullApartmentFeeId() {
       Long apartmentId = getExistingApartmentId();
       long paymentCountBefore = paymentRepository.count();
       long detailCountBefore = paymentDetailRepository.count();

       Long validFeeId = getExistingFeeIds(1).get(0);
       ApartmentFee validFee = createApartmentFeeWithCustomReference(
               apartmentId,
               validFeeId,
               new BigDecimal("160000.00"),
               ApartmentFee.PaymentStatus.UNPAID,
               "2026-01"
       );

       List<Long> apartmentFeeIds = new ArrayList<>();
       apartmentFeeIds.add(validFee.getApartmentFeeId());
       apartmentFeeIds.add(null);

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       apartmentFeeIds,
                       Payment.PaymentMethod.BANK_TRANSFER,
                       1L
               )
       );

       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }

   @Test //TC09
   void confirmPayment_shouldRejectInvalidApartmentId() {
       Long apartmentId = getExistingApartmentId();
       Long validFeeId = getExistingFeeIds(1).get(0);
       long paymentCountBefore = paymentRepository.count();
       long detailCountBefore = paymentDetailRepository.count();

       ApartmentFee validFee = createApartmentFeeWithCustomReference(
               apartmentId,
               validFeeId,
               new BigDecimal("170000.00"),
               ApartmentFee.PaymentStatus.UNPAID,
               "2026-02"
       );

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       null,
                       List.of(validFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                       1L
               )
       );

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       0L,
                       List.of(validFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                       1L
               )
       );

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       -1L,
                       List.of(validFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                       1L
               )
       );

       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }

   @Test //TC10
   void confirmPayment_shouldRejectInvalidReceivedBy() {
       Long apartmentId = getExistingApartmentId();
       Long validFeeId = getExistingFeeIds(1).get(0);
       long paymentCountBefore = paymentRepository.count();
       long detailCountBefore = paymentDetailRepository.count();

       ApartmentFee validFee = createApartmentFeeWithCustomReference(
               apartmentId,
               validFeeId,
               new BigDecimal("180000.00"),
               ApartmentFee.PaymentStatus.UNPAID,
               "2026-03"
       );

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(validFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                       null
               )
       );

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(validFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                       0L
               )
       );

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(validFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                       -1L
               )
       );

       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }

   @Test //TC11
   void confirmPayment_shouldRejectNullPaymentMethod() {
       Long apartmentId = getExistingApartmentId();
       Long validFeeId = getExistingFeeIds(1).get(0);
       long paymentCountBefore = paymentRepository.count();
       long detailCountBefore = paymentDetailRepository.count();

       ApartmentFee validFee = createApartmentFeeWithCustomReference(
               apartmentId,
               validFeeId,
               new BigDecimal("190000.00"),
               ApartmentFee.PaymentStatus.UNPAID,
               "2026-04"
       );

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(validFee.getApartmentFeeId()),
                       null,
                       1L
               )
       );

       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }

   @Test //TC12.1
   void confirmPayment_shouldRejectZeroAmountDue() {
       Long apartmentId = getExistingApartmentId();
       Long validFeeId = getExistingFeeIds(1).get(0);
       long paymentCountBefore = paymentRepository.count();
       long detailCountBefore = paymentDetailRepository.count();

       ApartmentFee validFee = createApartmentFeeWithCustomReference(
               apartmentId,
               validFeeId,
               new BigDecimal("200000.00"),
               ApartmentFee.PaymentStatus.UNPAID,
               "2026-05"
       );

       entityManager.createQuery(
                       "UPDATE ApartmentFee af SET af.amountDue = :amount WHERE af.apartmentFeeId = :id"
               )
               .setParameter("amount", BigDecimal.ZERO)
               .setParameter("id", validFee.getApartmentFeeId())
               .executeUpdate();

       entityManager.flush();
       entityManager.clear();

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(validFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                       1L
               )
       );

       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }

   @Test //TC12.2
   void confirmPayment_shouldRejectNegativeAmountDue() {
       Long apartmentId = getExistingApartmentId();
       Long validFeeId = getExistingFeeIds(1).get(0);
       long paymentCountBefore = paymentRepository.count();
       long detailCountBefore = paymentDetailRepository.count();

       ApartmentFee validFee = createApartmentFeeWithCustomReference(
               apartmentId,
               validFeeId,
               new BigDecimal("210000.00"),
               ApartmentFee.PaymentStatus.UNPAID,
               "2026-06"
       );

       entityManager.createQuery(
                       "UPDATE ApartmentFee af SET af.amountDue = :amount WHERE af.apartmentFeeId = :id"
               )
               .setParameter("amount", new BigDecimal("-100"))
               .setParameter("id", validFee.getApartmentFeeId())
               .executeUpdate();

       entityManager.flush();
       entityManager.clear();

       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(validFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                       1L
               )
       );

       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals(ApartmentFee.PaymentStatus.UNPAID, apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }
}
