USE apartment_payment_test;
-- Fresh fixtures: due 1825000.50; collected 775000.00; outstanding 1050000.50.
SELECT
  SUM(amount_due) AS totalAmountDue,
  SUM(CASE WHEN payment_status = 'PAID' THEN amount_due ELSE 0 END) AS totalCollected,
  SUM(CASE WHEN payment_status = 'UNPAID' THEN amount_due ELSE 0 END) AS totalOutstanding
FROM apartment_fees;

-- Every check below must return 0, including after recording new payments.
SELECT COUNT(*) AS invalid_payment_totals
FROM payments p
WHERE p.total_amount <> (SELECT COALESCE(SUM(d.amount_paid), 0) FROM payment_details d WHERE d.payment_id = p.payment_id);

SELECT COUNT(*) AS invalid_payment_details
FROM payment_details d
JOIN payments p ON p.payment_id = d.payment_id
JOIN apartment_fees f ON f.apartment_fee_id = d.apartment_fee_id
WHERE p.apartment_id <> f.apartment_id OR d.amount_paid <> f.amount_due OR f.payment_status <> 'PAID';

SELECT COUNT(*) AS paid_without_detail
FROM apartment_fees f
WHERE f.payment_status = 'PAID'
AND NOT EXISTS (SELECT 1 FROM payment_details d WHERE d.apartment_fee_id = f.apartment_fee_id);
