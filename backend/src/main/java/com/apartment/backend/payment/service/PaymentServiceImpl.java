package com.apartment.backend.payment.service;

import com.apartment.backend.payment.dto.ApartmentFeeResponse;
import com.apartment.backend.payment.dto.PaymentStatisticsResponse;
import com.apartment.backend.fee.entity.ApartmentFee;
import com.apartment.backend.payment.entity.Payment;
import com.apartment.backend.payment.entity.PaymentDetail;
import com.apartment.backend.fee.repository.ApartmentFeeRepository;
import com.apartment.backend.payment.repository.PaymentDetailRepository;
import com.apartment.backend.payment.repository.PaymentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class PaymentServiceImpl implements PaymentService {

private final ApartmentFeeRepository apartmentFeeRepository;
private final PaymentRepository paymentRepository;
private final PaymentDetailRepository paymentDetailRepository;

public PaymentServiceImpl(
           ApartmentFeeRepository apartmentFeeRepository,
           PaymentRepository paymentRepository,
           PaymentDetailRepository paymentDetailRepository
) {
    this.apartmentFeeRepository = apartmentFeeRepository;
    this.paymentRepository = paymentRepository;
    this.paymentDetailRepository = paymentDetailRepository;
}

@Override
@Transactional
public Payment confirmPayment(
           Long apartmentId,
           List<Long> apartmentFeeIds,
           Payment.PaymentMethod paymentMethod,
           Long receivedBy
) {
    validatePositiveId(apartmentId, "apartmentId");
    validatePositiveId(receivedBy, "receivedBy");

    if (apartmentFeeIds == null || apartmentFeeIds.isEmpty()) {
           throw new IllegalArgumentException("apartmentFeeIds must not be null or empty.");
    }

    if (paymentMethod == null) {
           throw new IllegalArgumentException("paymentMethod must not be null.");
    }

    Set<Long> uniqueFeeIds = new HashSet<>();

    for (Long apartmentFeeId : apartmentFeeIds) {
           if (apartmentFeeId == null || apartmentFeeId <= 0) {
               throw new IllegalArgumentException(
                       "apartmentFeeIds must contain only positive values."
               );
           }

           if (!uniqueFeeIds.add(apartmentFeeId)) {
               throw new IllegalArgumentException(
                       "Duplicate apartment fee IDs are not permitted."
               );
           }
    }

    List<ApartmentFee> apartmentFees =
               apartmentFeeRepository.findAllByIdsForUpdate(apartmentFeeIds);

    if (apartmentFees.size() != apartmentFeeIds.size()) {
           throw new IllegalArgumentException(
                   "One or more apartment fee IDs are invalid."
           );
    }

    Map<Long, ApartmentFee> feeById = apartmentFees.stream()
               .collect(Collectors.toMap(
                       ApartmentFee::getApartmentFeeId,
                       fee -> fee
               ));

    for (Long apartmentFeeId : apartmentFeeIds) {
           ApartmentFee apartmentFee = feeById.get(apartmentFeeId);

           if (apartmentFee == null) {
               throw new IllegalArgumentException(
                       "Apartment fee not found for id: " + apartmentFeeId
               );
           }

           if (!apartmentFee.getApartmentId().equals(apartmentId)) {
               throw new IllegalArgumentException(
                       "Apartment fee does not belong to the provided apartment."
               );
           }

           if (apartmentFeeRepository.countDonationFee(apartmentFee.getFeeId()) > 0) {
               throw new IllegalArgumentException("Vui lòng ghi nhận quỹ này tại màn Thu quỹ.");
           }
           if (!"UNPAID".equals(apartmentFee.getPaymentStatus())) {
    throw new IllegalArgumentException(
        "Apartment fee with id " + apartmentFeeId + " is not unpaid."
    );
}

           if (apartmentFee.getAmountDue() == null
                   || apartmentFee.getAmountDue().compareTo(BigDecimal.ZERO) <= 0) {
               throw new IllegalArgumentException(
                       "Apartment fee amount must be greater than zero."
               );
           }
    }

    BigDecimal totalAmount = apartmentFees.stream()
               .map(ApartmentFee::getAmountDue)
               .reduce(BigDecimal.ZERO, BigDecimal::add);

    Payment payment = new Payment();
    payment.setApartmentId(apartmentId);
    payment.setTotalAmount(totalAmount);
    payment.setPaymentMethod(paymentMethod);
    payment.setPaidAt(LocalDateTime.now());
    payment.setReceivedBy(receivedBy);

    Payment savedPayment = paymentRepository.save(payment);

    for (ApartmentFee apartmentFee : apartmentFees) {
           PaymentDetail paymentDetail = new PaymentDetail();

           paymentDetail.setPaymentId(savedPayment.getPaymentId());
           paymentDetail.setApartmentFeeId(apartmentFee.getApartmentFeeId());
           paymentDetail.setAmountPaid(apartmentFee.getAmountDue());

           paymentDetailRepository.save(paymentDetail);

           apartmentFee.setPaymentStatus("PAID");
apartmentFeeRepository.save(apartmentFee);
    }

    return savedPayment;
}

@Override
@Transactional(readOnly = true)
public Payment getPaymentById(Long paymentId) {
    validatePositiveId(paymentId, "paymentId");
    return paymentRepository.findById(paymentId)
               .orElseThrow(() -> new NoSuchElementException("Payment not found with id: " + paymentId));
}

@Override
@Transactional(readOnly = true)
public List<Payment> getPaymentsByApartmentId(Long apartmentId) {
    validatePositiveId(apartmentId, "apartmentId");
    return paymentRepository.findByApartmentIdOrderByPaidAtDesc(apartmentId);
}

@Override
@Transactional(readOnly = true)
public List<Payment> getPaymentsByReceivedBy(Long receivedBy) {
    validatePositiveId(receivedBy, "receivedBy");
    return paymentRepository.findByReceivedByOrderByPaidAtDesc(receivedBy);
}

@Override
@Transactional(readOnly = true)
public List<PaymentDetail> getPaymentDetailsByPaymentId(Long paymentId) {
    validatePositiveId(paymentId, "paymentId");
    paymentRepository.findById(paymentId)
               .orElseThrow(() -> new NoSuchElementException("Payment not found with id: " + paymentId));
    return paymentDetailRepository.findByPaymentId(paymentId);
}

@Override
@Transactional(readOnly = true)
public List<ApartmentFeeResponse> getApartmentFeesByApartmentId(Long apartmentId) {
    validatePositiveId(apartmentId, "apartmentId");

    return apartmentFeeRepository.findByApartmentId(apartmentId).stream()
               .sorted(Comparator.comparing(ApartmentFee::getDueDate)
                       .thenComparing(ApartmentFee::getFeePeriod))
               .map(this::toApartmentFeeResponse)
               .toList();
}


@Override
@Transactional(readOnly = true)
public PaymentStatisticsResponse getPaymentStatistics() {

    BigDecimal totalAmountDue =
            apartmentFeeRepository.sumTotalAmountDue();

    BigDecimal totalCollected =
            apartmentFeeRepository.sumAmountDueByStatus("PAID");

    BigDecimal totalOutstanding =
            apartmentFeeRepository.sumAmountDueByStatus("UNPAID");

    BigDecimal safeTotalAmountDue =
            totalAmountDue == null ? BigDecimal.ZERO : totalAmountDue;

    BigDecimal safeTotalCollected =
            totalCollected == null ? BigDecimal.ZERO : totalCollected;

    BigDecimal safeTotalOutstanding =
            totalOutstanding == null ? BigDecimal.ZERO : totalOutstanding;

    return new PaymentStatisticsResponse(
            safeTotalAmountDue,
            safeTotalCollected,
            safeTotalOutstanding
    );
}


private ApartmentFeeResponse toApartmentFeeResponse(ApartmentFee apartmentFee) {
    return new ApartmentFeeResponse(
               apartmentFee.getApartmentFeeId(),
               apartmentFee.getApartmentId(),
               apartmentFee.getFeeId(),
               apartmentFee.getFeePeriod(),
               apartmentFee.getAmountDue(),
               apartmentFee.getDueDate(),
               apartmentFee.getPaymentStatus()
    );
}

private void validatePositiveId(Long id, String fieldName) {
    if (id == null || id <= 0) {
           throw new IllegalArgumentException(fieldName + " must not be null or <= 0.");
    }
}
}
