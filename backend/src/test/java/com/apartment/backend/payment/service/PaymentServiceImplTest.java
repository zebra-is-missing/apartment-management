package com.apartment.backend.payment.service;
import com.apartment.backend.fee.entity.ApartmentFee;
import com.apartment.backend.payment.entity.Payment;
import com.apartment.backend.payment.entity.PaymentDetail;
import com.apartment.backend.payment.repository.PaymentDetailRepository;
import com.apartment.backend.payment.repository.PaymentRepository;
import com.apartment.backend.fee.repository.ApartmentFeeRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import static org.junit.jupiter.api.Assertions.*;
@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:mysql://127.0.0.1:3310/apartment_junit_test?connectionTimeZone=%2B07:00&forceConnectionTimeZoneToSession=true",
    "spring.datasource.username=junit_only",
    "spring.datasource.password=junit-local-only",
    "spring.jpa.hibernate.ddl-auto=validate",
    "spring.jpa.properties.hibernate.jdbc.time_zone=Asia/Ho_Chi_Minh",
    "spring.sql.init.mode=never"
})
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
   @Autowired
   private com.apartment.backend.payment.reporting.FeeCorrectionService corrections;
   @Autowired
   private com.apartment.backend.payment.reporting.FundCollectionService fundCollection;
   @PersistenceContext

   private EntityManager entityManager;

   private Long apartmentId;

   private Long otherApartmentId;

   private Long receivedByUserId;

   private List<Long> feeIds;

   @BeforeEach
   void setUp() {
       Object database = entityManager.createNativeQuery("SELECT DATABASE()").getSingleResult();
       assertEquals("apartment_junit_test", database, "Không được xóa dữ liệu ngoài DB JUnit");
       entityManager.createNativeQuery("DELETE FROM fee_correction_audit").executeUpdate();
       entityManager.createNativeQuery("DELETE FROM payment_details").executeUpdate();
       entityManager.createNativeQuery("DELETE FROM payments").executeUpdate();
       entityManager.createNativeQuery("DELETE FROM apartment_fees").executeUpdate();
       entityManager.createNativeQuery("DELETE FROM fees").executeUpdate();
       entityManager.createNativeQuery("DELETE FROM apartments").executeUpdate();
       entityManager.createNativeQuery("DELETE FROM users").executeUpdate();
       receivedByUserId = insertUser(
               "mgmt_user_fixture",
               "mgmt.user.fixture@example.com",
               "hashed-password",
               "Management User Fixture",
               "0900000001",
               "COLLECTOR",
               "ACTIVE"
       );
       apartmentId = insertApartment("A-101", 1, new BigDecimal("42.50"), "STUDIO");
       otherApartmentId = insertApartment("A-102", 1, new BigDecimal("48.00"), "2BR");
       feeIds = new ArrayList<>();
       for (int i = 1; i <= 12; i++) {
           Long feeId = insertFee(
                   "Fixture Fee " + i,
                   "MANDATORY",
                   "FIXED",
                   new BigDecimal("10000.00").multiply(BigDecimal.valueOf(i)),
                   true,
                   "fixture fee " + i
           );
           feeIds.add(feeId);
       }
       insertApartmentFee(apartmentId, feeIds.get(0), "2024-01", new BigDecimal("500000.00"), "UNPAID");
       insertApartmentFee(apartmentId, feeIds.get(1), "2024-02", new BigDecimal("150000.00"), "UNPAID");
       insertApartmentFee(apartmentId, feeIds.get(2), "2024-03", new BigDecimal("100000.00"), "UNPAID");
       insertApartmentFee(apartmentId, feeIds.get(3), "2024-04", new BigDecimal("200000.00"), "PAID");
       insertApartmentFee(otherApartmentId, feeIds.get(4), "2024-05", new BigDecimal("250000.00"), "UNPAID");
       insertApartmentFee(otherApartmentId, feeIds.get(5), "2024-06", new BigDecimal("300000.00"), "PAID");
   }

   private Long insertUser(
           String username,
           String email,
           String passwordHash,
           String fullName,
           String phone,
           String role,
           String status
   ) {
       entityManager.createNativeQuery(
                       "INSERT INTO users (username, email, password_hash, full_name, phone, role, status) " +
                               "VALUES (:username, :email, :passwordHash, :fullName, :phone, :role, :status)"
               )
               .setParameter("username", username)
               .setParameter("email", email)
               .setParameter("passwordHash", passwordHash)
               .setParameter("fullName", fullName)
               .setParameter("phone", phone)
               .setParameter("role", role)
               .setParameter("status", status)
               .executeUpdate();
       Number result = (Number) entityManager
               .createNativeQuery("SELECT LAST_INSERT_ID()")
               .getSingleResult();
       assertNotNull(result, "Management user fixture insert did not return an ID.");
       return result.longValue();
   }

   private Long insertApartment(String apartmentNumber, int floor, BigDecimal area, String apartmentType) {
       entityManager.createNativeQuery(
                       "INSERT INTO apartments (apartment_number, floor, area, apartment_type) VALUES (:number, :floor, :area, :type)"
               )
               .setParameter("number", apartmentNumber)
               .setParameter("floor", floor)
               .setParameter("area", area)
               .setParameter("type", apartmentType)
               .executeUpdate();
       Number result = (Number) entityManager
               .createNativeQuery("SELECT LAST_INSERT_ID()")
               .getSingleResult();
       assertNotNull(result, "Apartment fixture insert did not return an ID.");
       return result.longValue();
   }

   private Long insertFee(String feeName, String feeCategory, String calculationType, BigDecimal unitPrice, boolean isActive, String description) {
       entityManager.createNativeQuery(
                       "INSERT INTO fees (fee_name, fee_category, calculation_type, unit_price, is_active, description) " +
                               "VALUES (:feeName, :feeCategory, :calculationType, :unitPrice, :isActive, :description)"
               )
               .setParameter("feeName", feeName)
               .setParameter("feeCategory", feeCategory)
               .setParameter("calculationType", calculationType)
               .setParameter("unitPrice", unitPrice)
               .setParameter("isActive", isActive)
               .setParameter("description", description)
               .executeUpdate();
       Number result = (Number) entityManager
               .createNativeQuery("SELECT LAST_INSERT_ID()")
               .getSingleResult();
       assertNotNull(result, "Fee fixture insert did not return an ID.");
       return result.longValue();
   }

   private Long insertApartmentFee(Long apartmentIdValue, Long feeIdValue, String feePeriod, BigDecimal amountDue, String status) {
       entityManager.createNativeQuery(
                       "INSERT INTO apartment_fees (apartment_id, fee_id, fee_period, amount_due, due_date, payment_status) " +
                               "VALUES (:apartmentId, :feeId, :feePeriod, :amountDue, :dueDate, :paymentStatus)"
               )
               .setParameter("apartmentId", apartmentIdValue)
               .setParameter("feeId", feeIdValue)
               .setParameter("feePeriod", feePeriod)
               .setParameter("amountDue", amountDue)
               .setParameter("dueDate", LocalDate.now())
               .setParameter("paymentStatus", status)
               .executeUpdate();
       Number result = (Number) entityManager
               .createNativeQuery("SELECT LAST_INSERT_ID()")
               .getSingleResult();
       assertNotNull(result, "ApartmentFee fixture insert did not return an ID.");
       return result.longValue();
   }

   private Long getExistingApartmentId() {
       assertNotNull(apartmentId, "No apartment fixture was created in setUp().");
       return apartmentId;
   }

   private Long getDifferentApartmentId(Long excludeApartmentId) {
       Long candidate = apartmentId.equals(excludeApartmentId) ? otherApartmentId : apartmentId;
       assertNotNull(candidate, "No second apartment fixture exists for cross-apartment validation.");
       return candidate;
   }

   private List<Long> getExistingFeeIds(int count) {
       assertTrue(feeIds.size() >= count,
               "Not enough fee fixture rows exist to generate valid test data.");
       return new ArrayList<>(feeIds.subList(0, count));
   }

   private ApartmentFee createApartmentFeeWithCustomReference(
           Long apartmentId,
           Long feeId,
           BigDecimal amountDue,
           String status,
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

   @Test
   void cancelReceiptRestoresObligationsAndPreservesAudit() {
       Long id = insertApartmentFee(apartmentId, feeIds.get(0), "2023-01", new BigDecimal("100000"), "UNPAID");
       Long other = insertApartmentFee(apartmentId, feeIds.get(1), "2023-01", new BigDecimal("50000"), "UNPAID");
       var payment = paymentService.confirmPayment(apartmentId, List.of(id, other), Payment.PaymentMethod.CASH, receivedByUserId);
       entityManager.flush(); entityManager.clear();
       corrections.cancelPayment(payment.getPaymentId(), "Thu nhầm", true, receivedByUserId);
       entityManager.clear();
       assertTrue(paymentRepository.findById(payment.getPaymentId()).isEmpty());
       assertEquals("UNPAID", apartmentFeeRepository.findById(id).orElseThrow().getPaymentStatus());
       assertEquals("UNPAID", apartmentFeeRepository.findById(other).orElseThrow().getPaymentStatus());
       assertEquals("CANCEL_PAYMENT", corrections.history(0).get(0).get("actionType"));
       corrections.deleteCharge(other, "Tạo nhầm", receivedByUserId);
       entityManager.clear();
       assertTrue(apartmentFeeRepository.findById(other).isEmpty());
       assertEquals("DELETE_CHARGE", corrections.history(0).get(0).get("actionType"));
       var newPayment = paymentService.confirmPayment(apartmentId, List.of(id), Payment.PaymentMethod.CASH, receivedByUserId);
       assertNotEquals(payment.getPaymentId(), newPayment.getPaymentId());
   }

   @Test
   void fundAllowsMultipleReceiptsAndRefundOnlyOne() {
       Long fund = insertFee("Quỹ thử", "VOLUNTARY", "DONATION", BigDecimal.ZERO, true, "fixture");
       entityManager.createNativeQuery("UPDATE fees SET fee_code='DONATION', open_from=CURRENT_DATE() - INTERVAL 2 DAY, open_until=CURRENT_DATE() + INTERVAL 2 DAY WHERE fee_id=:id")
               .setParameter("id", fund).executeUpdate();
       var first = fundCollection.collect(new com.apartment.backend.payment.reporting.FundCollectionRequest(fund, Payment.PaymentMethod.CASH,
               List.of(new com.apartment.backend.payment.reporting.FundCollectionRequest.Item(apartmentId, new BigDecimal("100000"), BigDecimal.ZERO, null))), receivedByUserId);
       entityManager.flush(); entityManager.clear();
       var second = fundCollection.collect(new com.apartment.backend.payment.reporting.FundCollectionRequest(fund, Payment.PaymentMethod.CASH,
               List.of(new com.apartment.backend.payment.reporting.FundCollectionRequest.Item(apartmentId, new BigDecimal("50000"), new BigDecimal("100000"), first.receipts().get(0).paymentId()))), receivedByUserId);
       entityManager.flush(); entityManager.clear();
       assertNotEquals(first.receipts().get(0).paymentId(), second.receipts().get(0).paymentId());
       var household = fundCollection.households(fund).households().stream().filter(h -> apartmentId.equals(h.apartmentId())).findFirst().orElseThrow();
       assertEquals(0, new BigDecimal("150000").compareTo(household.collectedAmount()));
       corrections.cancelPayment(second.receipts().get(0).paymentId(), "Hoàn lần hai", true, receivedByUserId);
       entityManager.clear();
       household = fundCollection.households(fund).households().stream().filter(h -> apartmentId.equals(h.apartmentId())).findFirst().orElseThrow();
       assertEquals(0, new BigDecimal("100000").compareTo(household.collectedAmount()));
   }

   @Test //TC01
   void confirmPayment_shouldCreatePaymentAndUpdateApartmentFees() {
       Long apartmentId = getExistingApartmentId();
       List<Long> feeIds = getExistingFeeIds(3);
       ApartmentFee feeOne = createApartmentFeeWithCustomReference(
               apartmentId, feeIds.get(0), new BigDecimal("500000.00"), "UNPAID", "2025-01"
       );
       ApartmentFee feeTwo = createApartmentFeeWithCustomReference(
               apartmentId, feeIds.get(1), new BigDecimal("150000.00"), "UNPAID", "2025-02"
       );
       ApartmentFee feeThree = createApartmentFeeWithCustomReference(
               apartmentId, feeIds.get(2), new BigDecimal("100000.00"), "UNPAID", "2025-03"
       );
       Long previousPaidApartmentId = getDifferentApartmentId(apartmentId);
       Long previousPaidFeeId = getExistingFeeIds(1).get(0);
       ApartmentFee alreadyPaidFee = createApartmentFeeWithCustomReference(
               previousPaidApartmentId,
               previousPaidFeeId,
               new BigDecimal("100000.00"),
               "PAID",
               "2025-04"
       );
       Long otherApartmentId = getDifferentApartmentId(apartmentId);
       Long unrelatedFeeId = getExistingFeeIds(1).get(0);
       ApartmentFee unrelatedFee = createApartmentFeeWithCustomReference(
               otherApartmentId,
               unrelatedFeeId,
               new BigDecimal("900000.00"),
               "UNPAID",
               "2025-05"
       );
       Payment payment = paymentService.confirmPayment(
               apartmentId,
               List.of(feeOne.getApartmentFeeId(), feeTwo.getApartmentFeeId(), feeThree.getApartmentFeeId()),
               Payment.PaymentMethod.BANK_TRANSFER,
                        receivedByUserId
       );
       entityManager.flush();
       entityManager.clear();
       Payment savedPayment = paymentRepository.findById(payment.getPaymentId()).orElseThrow();
       assertNotNull(savedPayment.getPaymentId());
       assertEquals(0, new BigDecimal("750000.00").compareTo(savedPayment.getTotalAmount()));
       assertEquals(Payment.PaymentMethod.BANK_TRANSFER, savedPayment.getPaymentMethod());
       assertEquals(apartmentId, savedPayment.getApartmentId());
       assertEquals(receivedByUserId, savedPayment.getReceivedBy());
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
       assertEquals("PAID", apartmentFeeRepository.findById(feeOne.getApartmentFeeId()).orElseThrow().getPaymentStatus());
       assertEquals("PAID", apartmentFeeRepository.findById(feeTwo.getApartmentFeeId()).orElseThrow().getPaymentStatus());
       assertEquals("PAID", apartmentFeeRepository.findById(feeThree.getApartmentFeeId()).orElseThrow().getPaymentStatus());
       assertEquals("PAID", apartmentFeeRepository.findById(alreadyPaidFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
       assertEquals("UNPAID", apartmentFeeRepository.findById(unrelatedFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }

   @Test //TC02
   void confirmPayment_shouldRejectAlreadyPaidApartmentFee() {
       Long apartmentId = getExistingApartmentId();
       Long feeId = getExistingFeeIds(1).get(0);
       ApartmentFee apartmentFee = createApartmentFeeWithCustomReference(
               apartmentId,
               feeId,
               new BigDecimal("250000.00"),
               "PAID",
               "2025-06"
       );
       long paymentCountBefore = paymentRepository.count();
       long detailCountBefore = paymentDetailRepository.count();
       assertEquals("PAID", apartmentFee.getPaymentStatus());
       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(apartmentFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                        receivedByUserId
               )
       );
       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals("PAID", apartmentFeeRepository.findById(apartmentFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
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
               "UNPAID",
               "2025-07"
       );
       long paymentCountBefore = paymentRepository.count();
       long detailCountBefore = paymentDetailRepository.count();
       assertEquals(otherApartmentId, apartmentFee.getApartmentId());
       assertEquals("UNPAID", apartmentFee.getPaymentStatus());
       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(apartmentFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                        receivedByUserId
               )
       );
       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals("UNPAID", apartmentFeeRepository.findById(apartmentFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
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
                        receivedByUserId
               )
       );
       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       Long validFeeId = getExistingFeeIds(1).get(0);
       ApartmentFee validFee = createApartmentFeeWithCustomReference(
               apartmentId,
               validFeeId,
               new BigDecimal("100000.00"),
               "UNPAID",
               "2025-08"
       );
       assertEquals("UNPAID", apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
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
               "UNPAID",
               "2025-09"
       );
       ApartmentFee feeTwo = createApartmentFeeWithCustomReference(
               apartmentId,
               feeIds.get(1),
               new BigDecimal("200000.00"),
               "UNPAID",
               "2025-10"
       );
       assertEquals("UNPAID", apartmentFeeRepository.findById(feeOne.getApartmentFeeId()).orElseThrow().getPaymentStatus());
       assertEquals("UNPAID", apartmentFeeRepository.findById(feeTwo.getApartmentFeeId()).orElseThrow().getPaymentStatus());
       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(feeOne.getApartmentFeeId(), feeTwo.getApartmentFeeId(), feeOne.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                        receivedByUserId
               )
       );
       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals("UNPAID", apartmentFeeRepository.findById(feeOne.getApartmentFeeId()).orElseThrow().getPaymentStatus());
       assertEquals("UNPAID", apartmentFeeRepository.findById(feeTwo.getApartmentFeeId()).orElseThrow().getPaymentStatus());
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
               "UNPAID",
               "2025-11"
       );
       Long invalidFeeId = Long.MAX_VALUE;
       assertFalse(apartmentFeeRepository.existsById(invalidFeeId));
       assertEquals("UNPAID", apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(validFee.getApartmentFeeId(), invalidFeeId),
                       Payment.PaymentMethod.BANK_TRANSFER,
                        receivedByUserId
               )
       );
       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals("UNPAID", apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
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
               "UNPAID",
               "2025-12"
       );
       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(),
                       Payment.PaymentMethod.BANK_TRANSFER,
                        receivedByUserId
               )
       );
       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals("UNPAID", apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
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
               "UNPAID",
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
                        receivedByUserId
               )
       );
       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals("UNPAID", apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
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
               "UNPAID",
               "2026-02"
       );
       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       null,
                       List.of(validFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                        receivedByUserId
               )
       );
       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       0L,
                       List.of(validFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                        receivedByUserId
               )
       );
       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       -1L,
                       List.of(validFee.getApartmentFeeId()),
                       Payment.PaymentMethod.BANK_TRANSFER,
                        receivedByUserId
               )
       );
       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals("UNPAID", apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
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
               "UNPAID",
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
       assertEquals("UNPAID", apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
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
               "UNPAID",
               "2026-04"
       );
       assertThrows(
               IllegalArgumentException.class,
               () -> paymentService.confirmPayment(
                       apartmentId,
                       List.of(validFee.getApartmentFeeId()),
                       null,
                       receivedByUserId
               )
       );
       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals("UNPAID", apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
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
               "UNPAID",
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
                        receivedByUserId
               )
       );
       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals("UNPAID", apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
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
               "UNPAID",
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
                        receivedByUserId
               )
       );
       assertEquals(paymentCountBefore, paymentRepository.count());
       assertEquals(detailCountBefore, paymentDetailRepository.count());
       assertEquals("UNPAID", apartmentFeeRepository.findById(validFee.getApartmentFeeId()).orElseThrow().getPaymentStatus());
   }
}
