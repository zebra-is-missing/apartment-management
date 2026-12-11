#!/usr/bin/env python3
"""Validate this fixture offline using SQLite and Decimal, without touching MySQL."""
from pathlib import Path
from decimal import Decimal
import sqlite3,re,json
ROOT=Path(__file__).resolve().parent
expected=json.loads((ROOT/'expected.json').read_text())
con=sqlite3.connect(':memory:');con.row_factory=sqlite3.Row;con.execute('PRAGMA foreign_keys=ON')
text=(ROOT/'init/01-schema.sql').read_text()
for name,body in re.findall(r'CREATE TABLE `(\w+)` \((.*?)\) ENGINE=',text,re.S):
    lines=[]
    for line in body.splitlines():
        if re.match(r'\s*(?:UNIQUE )?KEY ',line):
            if 'UNIQUE KEY' not in line:continue
            line=re.sub(r'UNIQUE KEY `[^`]+`','UNIQUE',line)
        lines.append(re.sub(r' COLLATE utf8mb4_unicode_ci','',line).replace(' AUTO_INCREMENT',''))
    con.execute(f'CREATE TABLE `{name}` ('+'\n'.join(lines)+')')
seed=(ROOT/'init/02-seed.sql').read_text(encoding="utf-8")
seed=re.sub(r'^USE .*?;|^SET NAMES .*?;', '',seed,flags=re.M).replace('START TRANSACTION;','BEGIN;')
seed=re.sub(r'DATE_(ADD|SUB)\(CURRENT_DATE\(\), INTERVAL (\d+) DAY\)',lambda m:"date('2026-11-14','"+('+' if m[1]=='ADD' else '-')+m[2]+" days')",seed)
seed=seed.replace('CURRENT_DATE()',"'2026-11-14'")
con.executescript(seed)
assert not con.execute('PRAGMA foreign_key_check').fetchall()
for table,key in [('apartments','apartments'),('fees','fees'),('apartment_fees','obligations'),('payments','payments'),('payment_details','details')]:assert con.execute(f'SELECT COUNT(*) FROM {table}').fetchone()[0]==expected['counts'][key]
D=lambda value:Decimal(str(value))
rows=[dict(r) for r in con.execute('''SELECT a.*,f.fee_category,f.fee_name,d.amount_paid,p.payment_method,p.paid_at FROM apartment_fees a
JOIN fees f ON f.fee_id=a.fee_id LEFT JOIN payment_details d ON d.apartment_fee_id=a.apartment_fee_id LEFT JOIN payments p ON p.payment_id=d.payment_id''')]
def summary(selected):
    mandatory=[r for r in selected if r['fee_category']=='MANDATORY'];voluntary=[r for r in selected if r['fee_category']=='VOLUNTARY']
    due=sum((D(r['amount_due']) for r in mandatory),Decimal(0));collected=sum((D(r['amount_paid']) for r in mandatory if r['amount_paid'] is not None),Decimal(0))
    return {'due':due,'collected':collected,'outstanding':due-collected,'contributions':sum((D(r['amount_paid']) for r in voluntary if r['amount_paid'] is not None),Decimal(0))}
for month in range(1,13):
    period=f'2026-{month:02}'
    selected=[r for r in rows if (r['fee_period'] if re.fullmatch(r'\d{4}-\d{2}',r['fee_period']) else r['due_date'][:7])==period]
    assert summary(selected)=={k:D(v) for k,v in expected['months'][period].items()}
# Receipt amounts are compared with Decimal, not SQLite floating-point SUM.
for p in con.execute('SELECT * FROM payments'):
    actual=sum((D(d[0]) for d in con.execute('SELECT amount_paid FROM payment_details WHERE payment_id=?',(p['payment_id'],))),Decimal(0))
    assert actual==D(p['total_amount'])
assert sum((D(p[0]) for p in con.execute("SELECT total_amount FROM payments WHERE paid_at>='2026-11-01' AND paid_at<'2026-12-01'")),Decimal(0))==D(expected['received_2026_11'])
# Relative date cases on the fixed validation anchor.
assert con.execute('SELECT due_date FROM apartment_fees WHERE apartment_fee_id=1003').fetchone()[0]=='2026-11-14'
assert con.execute('SELECT due_date FROM apartment_fees WHERE apartment_fee_id=1001').fetchone()[0]=='2026-11-07'
# Verify exact mapping for B01-B06; never rely on rounded fixture suggestion amounts.
operations=[([1001,1002],None),([1004],None),([1008],{1008:'10000'}),([1009],{1009:'123456.78'}),([1010],{1010:'200000'}),([1061,1062],None)]
next_detail=3048
for index,(ids,amounts) in enumerate(operations):
    selected=con.execute('SELECT * FROM apartment_fees WHERE apartment_fee_id IN ('+','.join('?' for _ in ids)+')',ids).fetchall()
    assert len(selected)==len(ids) and all(r['payment_status']=='UNPAID' for r in selected)
    values={r['apartment_fee_id']:D(amounts[r['apartment_fee_id']]) if amounts else D(r['amount_due']) for r in selected}
    total=sum(values.values(),Decimal(0));pid=2110+index
    con.execute('INSERT INTO payments(payment_id,apartment_id,total_amount,payment_method,paid_at,received_by) VALUES(?,?,?,\'CASH\',\'2026-11-14 18:00:00\',66)',(pid,selected[0]['apartment_id'],str(total)))
    for row in selected:
        con.execute('INSERT INTO payment_details(payment_detail_id,payment_id,apartment_fee_id,amount_paid) VALUES(?,?,?,?)',(next_detail,pid,row['apartment_fee_id'],str(values[row['apartment_fee_id']])));next_detail+=1
        con.execute("UPDATE apartment_fees SET payment_status='PAID' WHERE apartment_fee_id=?",(row['apartment_fee_id'],))
assert con.execute('SELECT COUNT(*) FROM payments').fetchone()[0]==28
all_rows=[dict(r) for r in con.execute('''SELECT a.*,f.fee_category,d.amount_paid FROM apartment_fees a JOIN fees f ON f.fee_id=a.fee_id LEFT JOIN payment_details d ON d.apartment_fee_id=a.apartment_fee_id WHERE a.fee_period='2026-11' ''')]
assert summary(all_rows)=={'due':D('15348024.67'),'collected':D('9083024.67'),'outstanding':D('6265000'),'contributions':D('1723456.78')}
assert not con.execute('PRAGMA foreign_key_check').fetchall()
try:
    con.execute('INSERT INTO payment_details(payment_detail_id,payment_id,apartment_fee_id,amount_paid) VALUES(9999,2110,1001,300000)')
    raise AssertionError('Duplicate obligation was accepted')
except sqlite3.IntegrityError:pass
# Parse and run invariant checks, adapting only exact-decimal comparisons for SQLite storage.
verify=re.sub(r'--[^\n]*','',(ROOT/'verify.sql').read_text());verify=re.sub(r'^USE .*?;', '',verify,flags=re.M)
verify=verify.replace('p.total_amount <> (SELECT COALESCE(SUM(d.amount_paid),0) FROM payment_details d WHERE d.payment_id=p.payment_id)', 'ABS(p.total_amount - (SELECT COALESCE(SUM(d.amount_paid),0) FROM payment_details d WHERE d.payment_id=p.payment_id)) > 0.005')
for statement in verify.split(';'):
    if not statement.strip():continue
    cursor=con.execute(statement)
    if cursor.description and cursor.description[0][0].startswith(('invalid_','wrong_','non_positive_','mixed_')):assert cursor.fetchone()[0]==0,cursor.description
print('PASS: SQL fixtures (SQLite adaptation), all foreign keys, 11/11/86/22/47 counts, exact Decimal monthly/receipt totals, date edge cases, duplicate constraint and B01-B06 financial totals.')
