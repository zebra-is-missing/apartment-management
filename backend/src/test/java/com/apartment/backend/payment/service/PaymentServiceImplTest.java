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

    @Test //TC01
    void confirmPayment_shouldCreatePaymentAndUpdateApartmentFees() {

        // 1. Kiểm tra dữ liệu ban đầu
        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(1L).orElseThrow().getPaymentStatus()
        );

        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(2L).orElseThrow().getPaymentStatus()
        );

        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(3L).orElseThrow().getPaymentStatus()
        );

        // 2. Gọi nghiệp vụ xác nhận thanh toán
        Payment payment = paymentService.confirmPayment(
                1L,
                List.of(1L, 2L, 3L),
                Payment.PaymentMethod.BANK_TRANSFER,
                1L
        );

        // 3. Đẩy thay đổi xuống database và đọc lại dữ liệu
        entityManager.flush();
        entityManager.clear();

        // 4. Kiểm tra Payment
        Payment savedPayment = paymentRepository
                .findById(payment.getPaymentId())
                .orElseThrow();

        assertNotNull(savedPayment.getPaymentId());

        assertEquals(
                0,
                new BigDecimal("750000.00").compareTo(savedPayment.getTotalAmount())
        );

        assertEquals(
                Payment.PaymentMethod.BANK_TRANSFER,
                savedPayment.getPaymentMethod()
        );

        assertEquals(1L, savedPayment.getApartmentId());
        assertEquals(1L, savedPayment.getReceivedBy());
        assertNotNull(savedPayment.getPaidAt());

        // 5. Kiểm tra PaymentDetail
        List<PaymentDetail> details =
                paymentDetailRepository.findByPaymentId(savedPayment.getPaymentId());

        assertEquals(3, details.size());

        Map<Long, PaymentDetail> detailMap = details.stream()
                .collect(Collectors.toMap(
                        PaymentDetail::getApartmentFeeId,
                        detail -> detail
                ));

        assertTrue(detailMap.containsKey(1L));
        assertTrue(detailMap.containsKey(2L));
        assertTrue(detailMap.containsKey(3L));

        assertEquals(
                0,
                new BigDecimal("500000.00")
                        .compareTo(detailMap.get(1L).getAmountPaid())
        );

        assertEquals(
                0,
                new BigDecimal("150000.00")
                        .compareTo(detailMap.get(2L).getAmountPaid())
        );

        assertEquals(
                0,
                new BigDecimal("100000.00")
                        .compareTo(detailMap.get(3L).getAmountPaid())
        );

        // 6. Kiểm tra trạng thái ApartmentFee
        assertEquals(
                ApartmentFee.PaymentStatus.PAID,
                apartmentFeeRepository.findById(1L).orElseThrow().getPaymentStatus()
        );

        assertEquals(
                ApartmentFee.PaymentStatus.PAID,
                apartmentFeeRepository.findById(2L).orElseThrow().getPaymentStatus()
        );

        assertEquals(
                ApartmentFee.PaymentStatus.PAID,
                apartmentFeeRepository.findById(3L).orElseThrow().getPaymentStatus()
        );

        // Khoản phí đã PAID từ trước vẫn giữ nguyên
        assertEquals(
                ApartmentFee.PaymentStatus.PAID,
                apartmentFeeRepository.findById(4L).orElseThrow().getPaymentStatus()
        );

        // Khoản phí của A102 không bị ảnh hưởng
        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(8L).orElseThrow().getPaymentStatus()
        );
    }

        @Test //TC02
        void confirmPayment_shouldRejectAlreadyPaidApartmentFee() {

        // 1. Xác nhận khoản phí ID 4 đã PAID từ trước
        ApartmentFee apartmentFee = apartmentFeeRepository
                .findById(4L)
                .orElseThrow();

        assertEquals(
                ApartmentFee.PaymentStatus.PAID,
                apartmentFee.getPaymentStatus()
        );

        // 2. Ghi nhận số Payment và PaymentDetail trước khi gọi Service
        long paymentCountBefore = paymentRepository.count();
        long detailCountBefore = paymentDetailRepository.count();

        // 3. Thử thanh toán lại khoản phí đã PAID
        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        1L,
                        List.of(4L),
                        Payment.PaymentMethod.BANK_TRANSFER,
                        1L
                )
        );

        // 4. Kiểm tra không phát sinh Payment hoặc PaymentDetail
        assertEquals(paymentCountBefore, paymentRepository.count());
        assertEquals(detailCountBefore, paymentDetailRepository.count());

        // 5. Trạng thái khoản phí vẫn là PAID
        assertEquals(
                ApartmentFee.PaymentStatus.PAID,
                apartmentFeeRepository.findById(4L)
                        .orElseThrow()
                        .getPaymentStatus()
        );
        }


        @Test //TC03
        void confirmPayment_shouldRejectFeeBelongingToAnotherApartment() {

        // 1. Xác nhận khoản phí ID 8 thuộc căn hộ A102
        ApartmentFee apartmentFee = apartmentFeeRepository
                .findById(8L)
                .orElseThrow();

        assertEquals(2L, apartmentFee.getApartmentId());

        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFee.getPaymentStatus()
        );

        // 2. Ghi nhận số lượng bản ghi trước khi kiểm thử
        long paymentCountBefore = paymentRepository.count();
        long detailCountBefore = paymentDetailRepository.count();

        // 3. Truyền apartmentId của A101 nhưng chọn phí của A102
        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        1L,
                        List.of(8L),
                        Payment.PaymentMethod.BANK_TRANSFER,
                        1L
                )
        );

        // 4. Không được tạo Payment hoặc PaymentDetail
        assertEquals(paymentCountBefore, paymentRepository.count());
        assertEquals(detailCountBefore, paymentDetailRepository.count());

        // 5. Khoản phí ID 8 vẫn UNPAID
        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(8L)
                        .orElseThrow()
                        .getPaymentStatus()
        );
        }


        @Test //TC04
        void confirmPayment_shouldRejectNonExistentApartmentFee() {

        long paymentCountBefore = paymentRepository.count();
        long detailCountBefore = paymentDetailRepository.count();

        assertFalse(apartmentFeeRepository.existsById(9999L));

        // Thử thanh toán ID không tồn tại
        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        1L,
                        List.of(9999L),
                        Payment.PaymentMethod.BANK_TRANSFER,
                        1L
                )
        );

        // Không được tạo dữ liệu thanh toán
        assertEquals(paymentCountBefore, paymentRepository.count());
        assertEquals(detailCountBefore, paymentDetailRepository.count());

        // ID 1 vẫn UNPAID
        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(1L)
                        .orElseThrow()
                        .getPaymentStatus()
        );
        }


        @Test //TC05
        void confirmPayment_shouldRejectDuplicateApartmentFeeIds() {

        long paymentCountBefore = paymentRepository.count();
        long detailCountBefore = paymentDetailRepository.count();

        // Đảm bảo các khoản phí ban đầu chưa thanh toán
        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(1L)
                        .orElseThrow()
                        .getPaymentStatus()
        );

        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(2L)
                        .orElseThrow()
                        .getPaymentStatus()
        );

        // ID 1 bị trùng
        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        1L,
                        List.of(1L, 2L, 1L),
                        Payment.PaymentMethod.BANK_TRANSFER,
                        1L
                )
        );

        // Không được tạo Payment hoặc PaymentDetail
        assertEquals(paymentCountBefore, paymentRepository.count());
        assertEquals(detailCountBefore, paymentDetailRepository.count());

        // Các khoản phí vẫn chưa thanh toán
        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(1L)
                        .orElseThrow()
                        .getPaymentStatus()
        );

        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(2L)
                        .orElseThrow()
                        .getPaymentStatus()
        );
        }


        @Test //TC06
        void confirmPayment_shouldRejectEntireRequestWhenOneFeeIdIsInvalid() {

        long paymentCountBefore = paymentRepository.count();
        long detailCountBefore = paymentDetailRepository.count();

        // ID 1 tồn tại và chưa thanh toán
        assertTrue(apartmentFeeRepository.existsById(1L));
        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(1L)
                        .orElseThrow()
                        .getPaymentStatus()
        );

        // ID 9999 không tồn tại
        assertFalse(apartmentFeeRepository.existsById(9999L));

        // Danh sách có một ID hợp lệ và một ID không hợp lệ
        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        1L,
                        List.of(1L, 9999L),
                        Payment.PaymentMethod.BANK_TRANSFER,
                        1L
                )
        );

        // Không được ghi bất kỳ dữ liệu thanh toán nào
        assertEquals(paymentCountBefore, paymentRepository.count());
        assertEquals(detailCountBefore, paymentDetailRepository.count());

        // ID 1 vẫn phải UNPAID
        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(1L)
                        .orElseThrow()
                        .getPaymentStatus()
        );
        }


        @Test //TC07
        void confirmPayment_shouldRejectEmptyApartmentFeeIds() {

        long paymentCountBefore = paymentRepository.count();
        long detailCountBefore = paymentDetailRepository.count();

        // Danh sách khoản phí rỗng phải bị từ chối
        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        1L,
                        List.of(),
                        Payment.PaymentMethod.BANK_TRANSFER,
                        1L
                )
        );

        // Không tạo dữ liệu thanh toán
        assertEquals(paymentCountBefore, paymentRepository.count());
        assertEquals(detailCountBefore, paymentDetailRepository.count());

        // Khoản phí ID 1 vẫn UNPAID
        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(1L)
                        .orElseThrow()
                        .getPaymentStatus()
        );
        }

        @Test //TC08
        void confirmPayment_shouldRejectNullApartmentFeeId() {

        long paymentCountBefore = paymentRepository.count();
        long detailCountBefore = paymentDetailRepository.count();

        // Danh sách chứa một ID null
        List<Long> apartmentFeeIds = java.util.Arrays.asList(1L, null);

        // Service phải từ chối yêu cầu
        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        1L,
                        apartmentFeeIds,
                        Payment.PaymentMethod.BANK_TRANSFER,
                        1L
                )
        );

        // Không được tạo Payment hoặc PaymentDetail
        assertEquals(paymentCountBefore, paymentRepository.count());
        assertEquals(detailCountBefore, paymentDetailRepository.count());

        // Khoản phí ID 1 vẫn phải UNPAID
        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(1L)
                        .orElseThrow()
                        .getPaymentStatus()
        );
        }

        @Test //TC09
        void confirmPayment_shouldRejectInvalidApartmentId() {

        long paymentCountBefore = paymentRepository.count();
        long detailCountBefore = paymentDetailRepository.count();

        // TC09.1: apartmentId = null
        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        null,
                        List.of(1L),
                        Payment.PaymentMethod.BANK_TRANSFER,
                        1L
                )
        );

        // TC09.2: apartmentId = 0
        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        0L,
                        List.of(1L),
                        Payment.PaymentMethod.BANK_TRANSFER,
                        1L
                )
        );

        // TC09.3: apartmentId < 0
        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        -1L,
                        List.of(1L),
                        Payment.PaymentMethod.BANK_TRANSFER,
                        1L
                )
        );

        // Không được tạo Payment hoặc PaymentDetail
        assertEquals(paymentCountBefore, paymentRepository.count());
        assertEquals(detailCountBefore, paymentDetailRepository.count());

        // Khoản phí ID 1 vẫn phải UNPAID
        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(1L)
                        .orElseThrow()
                        .getPaymentStatus()
        );
        }


        @Test //TC10
        void confirmPayment_shouldRejectInvalidReceivedBy() {

        long paymentCountBefore = paymentRepository.count();
        long detailCountBefore = paymentDetailRepository.count();

        // TC10.1: receivedBy = null
        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        1L,
                        List.of(1L),
                        Payment.PaymentMethod.BANK_TRANSFER,
                        null
                )
        );

        // TC10.2: receivedBy = 0
        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        1L,
                        List.of(1L),
                        Payment.PaymentMethod.BANK_TRANSFER,
                        0L
                )
        );

        // TC10.3: receivedBy < 0
        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        1L,
                        List.of(1L),
                        Payment.PaymentMethod.BANK_TRANSFER,
                        -1L
                )
        );

        // Không được tạo Payment hoặc PaymentDetail
        assertEquals(paymentCountBefore, paymentRepository.count());
        assertEquals(detailCountBefore, paymentDetailRepository.count());

        // Khoản phí ID 1 vẫn phải UNPAID
        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(1L)
                        .orElseThrow()
                        .getPaymentStatus()
        );
        }


        @Test //TC11
        void confirmPayment_shouldRejectNullPaymentMethod() {

        long paymentCountBefore = paymentRepository.count();
        long detailCountBefore = paymentDetailRepository.count();

        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        1L,
                        List.of(1L),
                        null,
                        1L
                )
        );

        // Không được tạo Payment hoặc PaymentDetail
        assertEquals(paymentCountBefore, paymentRepository.count());
        assertEquals(detailCountBefore, paymentDetailRepository.count());

        // Khoản phí ID 1 vẫn phải UNPAID
        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(1L)
                        .orElseThrow()
                        .getPaymentStatus()
        );
        }


        @Test //TC12.1
        void confirmPayment_shouldRejectZeroAmountDue() {

        long paymentCountBefore = paymentRepository.count();
        long detailCountBefore = paymentDetailRepository.count();

        // Đặt amountDue của khoản phí ID 1 bằng 0
        entityManager.createQuery(
                "UPDATE ApartmentFee af SET af.amountDue = :amount " +
                "WHERE af.apartmentFeeId = :id"
        )
        .setParameter("amount", BigDecimal.ZERO)
        .setParameter("id", 1L)
        .executeUpdate();

        entityManager.flush();
        entityManager.clear();

        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        1L,
                        List.of(1L),
                        Payment.PaymentMethod.BANK_TRANSFER,
                        1L
                )
        );

        assertEquals(paymentCountBefore, paymentRepository.count());
        assertEquals(detailCountBefore, paymentDetailRepository.count());

        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(1L)
                        .orElseThrow()
                        .getPaymentStatus()
        );
        }


        @Test //TC12.2
        void confirmPayment_shouldRejectNegativeAmountDue() {

        long paymentCountBefore = paymentRepository.count();
        long detailCountBefore = paymentDetailRepository.count();

        // Đặt amountDue của khoản phí ID 1 thành số âm
        entityManager.createQuery(
                "UPDATE ApartmentFee af SET af.amountDue = :amount " +
                "WHERE af.apartmentFeeId = :id"
        )
        .setParameter("amount", new BigDecimal("-100"))
        .setParameter("id", 1L)
        .executeUpdate();

        entityManager.flush();
        entityManager.clear();

        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.confirmPayment(
                        1L,
                        List.of(1L),
                        Payment.PaymentMethod.BANK_TRANSFER,
                        1L
                )
        );

        assertEquals(paymentCountBefore, paymentRepository.count());
        assertEquals(detailCountBefore, paymentDetailRepository.count());

        assertEquals(
                ApartmentFee.PaymentStatus.UNPAID,
                apartmentFeeRepository.findById(1L)
                        .orElseThrow()
                        .getPaymentStatus()
        );
        }

}
