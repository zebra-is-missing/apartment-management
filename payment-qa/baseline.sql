USE apartment_payment_qa;
-- Run immediately after first initialization/reset, before any write test.
SELECT (SELECT COUNT(*) FROM apartments) AS apartments_11,
 (SELECT COUNT(*) FROM fees) AS fees_10,
 (SELECT COUNT(*) FROM apartment_fees) AS obligations_86,
 (SELECT COUNT(*) FROM payments) AS receipts_22,
 (SELECT COUNT(*) FROM payment_details) AS details_47;
-- November mandatory expected 15348024.67 / 5805000.00 / 9543024.67.
SELECT SUM(a.amount_due) AS mandatory_due,
 SUM(CASE WHEN a.payment_status='PAID' THEN COALESCE(d.amount_paid,0) ELSE 0 END) AS mandatory_collected,
 SUM(a.amount_due-CASE WHEN a.payment_status='PAID' THEN COALESCE(d.amount_paid,0) ELSE 0 END) AS mandatory_outstanding
FROM apartment_fees a JOIN fees f ON f.fee_id=a.fee_id LEFT JOIN payment_details d ON d.apartment_fee_id=a.apartment_fee_id
WHERE f.fee_category='MANDATORY' AND a.fee_period='2026-11';
-- November contributions expected 1390000.00. Not added to debt or mandatory due.
SELECT SUM(d.amount_paid) AS contributions_received FROM apartment_fees a
JOIN fees f ON f.fee_id=a.fee_id JOIN payment_details d ON d.apartment_fee_id=a.apartment_fee_id
WHERE f.fee_category='VOLUNTARY' AND a.fee_period='2026-11';
-- RECEIVED basis: November CASH=2570000.00, BANK_TRANSFER=5500000.00.
SELECT payment_method,SUM(total_amount) AS received FROM payments
WHERE paid_at>='2026-11-01' AND paid_at<'2026-12-01' GROUP BY payment_method;
-- November participation: 3 participating apartments / 5 apartments with campaign records.
SELECT COUNT(DISTINCT a.apartment_id) AS invited_apartments,
 COUNT(DISTINCT CASE WHEN a.payment_status='PAID' THEN a.apartment_id END) AS participating_apartments
FROM apartment_fees a JOIN fees f ON f.fee_id=a.fee_id WHERE a.fee_period='2026-11' AND f.fee_category='VOLUNTARY';
