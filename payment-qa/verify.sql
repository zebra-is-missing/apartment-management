USE apartment_payment_qa;
SELECT * FROM qa_metadata;
-- Every following invariant must be 0, before AND after valid test payments.
SELECT COUNT(*) AS invalid_receipt_totals FROM payments p
WHERE p.total_amount <> (SELECT COALESCE(SUM(d.amount_paid),0) FROM payment_details d WHERE d.payment_id=p.payment_id);
SELECT COUNT(*) AS wrong_apartment FROM payment_details d JOIN payments p ON p.payment_id=d.payment_id
JOIN apartment_fees a ON a.apartment_fee_id=d.apartment_fee_id WHERE p.apartment_id<>a.apartment_id;
SELECT COUNT(*) AS invalid_mandatory_amount FROM payment_details d JOIN apartment_fees a ON a.apartment_fee_id=d.apartment_fee_id
JOIN fees f ON f.fee_id=a.fee_id WHERE f.fee_category='MANDATORY' AND d.amount_paid<>a.amount_due;
SELECT COUNT(*) AS invalid_paid_status FROM apartment_fees a WHERE
(a.payment_status='PAID' AND NOT EXISTS(SELECT 1 FROM payment_details d WHERE d.apartment_fee_id=a.apartment_fee_id)) OR
(a.payment_status='UNPAID' AND EXISTS(SELECT 1 FROM payment_details d WHERE d.apartment_fee_id=a.apartment_fee_id));
SELECT COUNT(*) AS non_positive_receipts FROM payments WHERE total_amount<=0;
SELECT COUNT(*) AS non_positive_details FROM payment_details WHERE amount_paid<=0;
SELECT COUNT(*) AS mixed_nature_receipts FROM (
 SELECT d.payment_id FROM payment_details d JOIN apartment_fees a ON a.apartment_fee_id=d.apartment_fee_id
 JOIN fees f ON f.fee_id=a.fee_id GROUP BY d.payment_id HAVING COUNT(DISTINCT f.fee_category)>1
) mixed;
-- Voluntary money deliberately differs from suggestions. These are NOT errors.
SELECT a.apartment_fee_id,a.apartment_id,f.fee_name,a.amount_due AS suggested_amount,d.amount_paid AS actual_amount
FROM apartment_fees a JOIN fees f ON f.fee_id=a.fee_id JOIN payment_details d ON d.apartment_fee_id=a.apartment_fee_id
WHERE f.fee_category='VOLUNTARY' ORDER BY a.apartment_fee_id;
