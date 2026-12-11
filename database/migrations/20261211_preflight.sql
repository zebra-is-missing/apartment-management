-- READ ONLY: review returned rows before adding constraints. No updates/deletes.
SELECT apartment_id,fee_id,fee_period,COUNT(*) AS duplicates FROM apartment_fees GROUP BY apartment_id,fee_id,fee_period HAVING COUNT(*)>1;
SELECT payment_detail_id,amount_paid FROM payment_details WHERE amount_paid<=0 OR amount_paid IS NULL;
SELECT payment_id,total_amount FROM payments WHERE total_amount<=0 OR total_amount IS NULL;
SELECT payment_status,COUNT(*) FROM apartment_fees GROUP BY payment_status;
SELECT fee_category,fee_code,COUNT(*) FROM fees GROUP BY fee_category,fee_code;
SELECT role,status,COUNT(*) FROM users GROUP BY role,status;
SELECT fee_name,COUNT(*) AS duplicates FROM fees WHERE fee_code='OTHER' GROUP BY fee_name HAVING COUNT(*)>1;
SELECT table_name,column_name FROM information_schema.columns WHERE table_schema=DATABASE() AND column_name IN ('motorbike_count','car_count','fee_code','fee_period','open_from','open_until','area_snapshot','motorbike_snapshot','car_snapshot','description','created_at');
SELECT table_name,index_name, GROUP_CONCAT(column_name ORDER BY seq_in_index) AS columns_in_index FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name IN ('payments','apartment_fees','fees') GROUP BY table_name,index_name;
