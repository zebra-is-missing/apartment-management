#!/usr/bin/env python3
"""Generate an isolated, reproducible Payment QA dataset. Never connects to a database."""
from pathlib import Path
from decimal import Decimal
from collections import defaultdict
import calendar, json

ROOT = Path(__file__).resolve().parent
D = Decimal
FEE_TYPES = [
 (781,'Phí dịch vụ chung cư','MANDATORY','PER_AREA','5000','SERVICE'),
 (782,'Phí quản lý chung cư','MANDATORY','PER_AREA','7000','MANAGEMENT'),
 (783,'Quỹ vì người nghèo','VOLUNTARY','FIXED','50000','CONTRIBUTION'),
 (784,'Quỹ biển đảo','VOLUNTARY','FIXED','0','CONTRIBUTION'),
 (785,'Quỹ từ thiện','VOLUNTARY','FIXED','100000','CONTRIBUTION'),
 (786,'Phí gửi xe máy','MANDATORY','PER_VEHICLE','70000','PARKING'),
 (787,'Phí gửi ô tô','MANDATORY','PER_VEHICLE','1200000','PARKING'),
 (788,'Phí điện','MANDATORY','INVOICE','0','ELECTRICITY'),
 (789,'Phí nước','MANDATORY','INVOICE','0','WATER'),
 (790,'Phí Internet','MANDATORY','PROVIDER','0','INTERNET'),
 (791,'Quỹ QA mở thử','VOLUNTARY','DONATION','0','CONTRIBUTION'),
]
APT = [(131,'A101',60),(132,'A102',75),(133,'A201',80),(134,'A202',55),(135,'B101',65),(136,'B102',50),(137,'C101',90),(138,'C102',45),(139,'D101',50),(140,'D102',70),(141,'E101',100)]
COLLECTORS = [(66,'Nguyễn Lan Anh'),(67,'Trần Minh Đức'),(68,'Lê Thu Hà')]
TYPE = {f[0]:f for f in FEE_TYPES}
rows=[]; payments=[]; details=[]
def obligation(apt, fee, period, amount, due):
    assert not any(r['apartmentId']==apt and r['feeId']==fee and r['feePeriod']==period for r in rows)
    r=dict(apartmentFeeId=1001+len(rows),apartmentId=apt,feeId=fee,feePeriod=period,amountDue=D(str(amount)),due=due,status='UNPAID',actual=D(0))
    rows.append(r);return r

def receipt(pid, apt, date, method, collector, selected, amounts=None):
    assert all(r['apartmentId']==apt and r['status']=='UNPAID' for r in selected)
    actual=amounts or {}
    p=dict(paymentId=pid,apartmentId=apt,paidAt=date,paymentMethod=method,receivedBy=collector,totalAmount=D(0))
    for r in selected:
        amount=D(str(actual.get(r['feeId'],r['amountDue'])))
        assert amount>0
        r['status']='PAID';r['actual']=amount;p['totalAmount']+=amount
        details.append(dict(paymentDetailId=3001+len(details),paymentId=pid,apartmentFeeId=r['apartmentFeeId'],amountPaid=amount))
    payments.append(p)

def batch(apt, period, amounts, due):
    return {fid:obligation(apt,fid,period,amount,due.get(fid,due.get('default','2026-11-20')) if isinstance(due,dict) else due) for fid,amount in amounts.items()}

# Relative due dates are evaluated by MySQL in Vietnam time on FIRST initialization.
a=batch(131,'2026-11',{781:300000,782:420000,786:70000,787:1200000,788:850000,789:180000,790:220000,783:50000,784:0,785:100000},{781:'REL:-7',782:'REL:10',786:'REL:0',787:'REL:15',788:'REL:-2',789:'REL:5',790:'REL:10','default':'2020-01-01'})
b=batch(132,'2026-11',{781:375000,782:525000,786:140000,787:1200000,788:1250000,789:230000,790:220000,783:50000,784:0,785:100000},{782:'REL:-3',787:'REL:20',789:'REL:0','default':'2026-11-20'})
receipt(2001,132,'2026-11-03 09:00:00','CASH',66,[b[781],b[790]])
receipt(2002,132,'2026-11-05 10:30:00','BANK_TRANSFER',67,[b[786],b[788]])
receipt(2003,132,'2026-11-07 14:00:00','CASH',68,[b[783],b[785]],{783:10000,785:200000})
c=batch(133,'2026-11',{781:400000,782:560000,786:70000,787:1200000,788:650000,789:120000,790:220000,783:50000,784:0,785:100000},'2026-11-20')
receipt(2004,133,'2026-11-12 09:00:00','CASH',66,[c[781],c[782]])
receipt(2005,133,'2026-11-13 09:00:00','BANK_TRANSFER',67,[c[786],c[787],c[788],c[789],c[790]])
receipt(2006,133,'2026-11-13 15:00:00','CASH',68,[c[783],c[784],c[785]],{784:30000})
d=batch(134,'2026-11',{781:275000,782:385000,783:50000,784:0,785:100000},{781:'REL:15',782:'REL:15','default':'2020-01-01'})
e=batch(135,'2026-10',{781:325000,782:455000,786:70000,788:915000,789:195000,790:220000,783:50000},'2026-10-20')
receipt(2007,135,'2026-11-08 10:00:00','BANK_TRANSFER',66,[e[781],e[782],e[786]])
receipt(2008,135,'2026-10-28 08:30:00','CASH',67,[e[789],e[790]])
receipt(2009,135,'2026-11-08 10:10:00','CASH',68,[e[783]],{783:25000})
obligation(135,784,'Đợt biển đảo 2026',0,'2026-10-20')
f=batch(136,'2026-09',{781:250000,782:350000,790:220000,785:100000},'2026-09-20')
receipt(2010,136,'2026-09-15 09:00:00','CASH',66,[f[781],f[782]])
receipt(2011,136,'2026-09-16 09:00:00','BANK_TRANSFER',68,[f[785]])
g=batch(137,'2026-12',{781:450000,782:630000,788:900000,789:210000,790:220000,783:50000},'REL:40')
h=batch(138,'2025-12',{781:225000,782:315000,790:220000},'2025-12-20')
receipt(2012,138,'2026-01-05 09:00:00','CASH',67,[h[781],h[782]])
i=batch(140,'2026-11',{781:350000,782:490000,786:70000,787:1200000,788:'1234567.89',789:'123456.78',790:220000,783:1,784:0,785:0},{781:'REL:0',782:'REL:-1',786:'REL:10',787:'REL:30',788:'REL:-5',789:'REL:3',790:'REL:5','default':'2020-01-01'})
receipt(2013,140,'2026-11-14 10:00:00','BANK_TRANSFER',68,[i[783],i[784]],{783:'0.01',784:'999999.99'})
batch(141,'2027-01',{781:500000,782:700000},'2027-01-20')
# Extra receipts make history longer than the 20-row page size. No duplicate apartment/fee/period.
for index,month in enumerate([1,2,3,4,5,6,7,8,11]):
    period=f'2026-{month:02}'
    historic=batch(136,period,{781:250000,782:350000},f'{period}-20')
    receipt(2101+index,136,f'{period}-{10 if month==11 else 15:02} 09:00:00','CASH' if index%2==0 else 'BANK_TRANSFER',66 if index%2==0 else 67,[historic[781],historic[782]])

# All expected financial totals are computed using Decimal from the SAME source.
def effective_period(r):
    if len(r['feePeriod'])==7 and r['feePeriod'][4]=='-':return r['feePeriod']
    return r['due'][:7]
def summarize(selected):
    required=[r for r in selected if TYPE[r['feeId']][2]=='MANDATORY']
    optional=[r for r in selected if TYPE[r['feeId']][2]=='VOLUNTARY']
    return dict(due=sum((r['amountDue'] for r in required),D(0)),collected=sum((r['actual'] for r in required),D(0)),outstanding=sum((r['amountDue']-r['actual'] for r in required),D(0)),contributions=sum((r['actual'] for r in optional),D(0)))
def received_totals(year,month=None):
    ids={p['paymentId'] for p in payments if p['paidAt'].startswith(str(year)+(f'-{month:02}' if month else ''))}
    return sum((d['amountPaid'] for d in details if d['paymentId'] in ids),D(0))
def fmt(value):
    if isinstance(value,int):return str(value)
    return f'{value:,.2f}'.replace(',','X').replace('.',',').replace('X','.')
def quote(value):return "'"+str(value).replace('\\','\\\\').replace("'","''")+"'"
def date_sql(value):
    if value.startswith('REL:'):
        offset=int(value.split(':')[1]);return 'CURRENT_DATE()' if offset==0 else f'DATE_{"ADD" if offset>0 else "SUB"}(CURRENT_DATE(), INTERVAL {abs(offset)} DAY)'
    return quote(value)
def insert(table,columns,values):return f'INSERT INTO {table} ({", ".join(columns)}) VALUES\n'+',\n'.join('('+', '.join(v)+')' for v in values)+';\n'

schema=(ROOT.parent/'database/schema.sql').read_text()
(ROOT/'init').mkdir(exist_ok=True)
(ROOT/'init/01-schema.sql').write_text('USE apartment_payment_qa;\n'+schema)
seed=['-- Payment QA v2 · synthetic data only\nUSE apartment_payment_qa;\nSET NAMES utf8mb4;\nSTART TRANSACTION;\n']
seed.append(insert('users',['user_id','username','email','password_hash','full_name','role','status'],[[str(cid),quote(f'qa_collector_{cid}'),quote(f'collector{cid}@example.invalid'),quote('NO_LOGIN_PAYMENT_FIXTURE'),quote(name),quote('COLLECTOR'),quote('ACTIVE')] for cid,name in COLLECTORS]))
seed.append(insert('apartments',['apartment_id','apartment_number','floor','area','apartment_type'],[[str(a),quote(label),str(int(label[1])),str(area),quote('2BR')] for a,label,area in APT]))
seed.append(insert('fees',['fee_id','fee_name','fee_category','calculation_type','unit_price','is_active','description','fee_code','open_from','open_until'],[[str(fid),quote(name),quote(category),quote(calc),unit,'1',quote('Khoản thu do ban quản trị lập'),quote('DONATION' if fid==791 else group), 'DATE_SUB(CURRENT_DATE(), INTERVAL 1 DAY)' if fid==791 else 'NULL', 'DATE_ADD(CURRENT_DATE(), INTERVAL 30 DAY)' if fid==791 else 'NULL'] for fid,name,category,calc,unit,group in FEE_TYPES]))
seed.append(insert('apartment_fees',['apartment_fee_id','apartment_id','fee_id','fee_period','amount_due','due_date','payment_status'],[[str(r['apartmentFeeId']),str(r['apartmentId']),str(r['feeId']),quote(r['feePeriod']),str(r['amountDue']),date_sql(r['due']),quote(r['status'])] for r in rows]))
seed.append(insert('payments',['payment_id','apartment_id','total_amount','payment_method','paid_at','received_by'],[[str(p['paymentId']),str(p['apartmentId']),str(p['totalAmount']),quote(p['paymentMethod']),quote(p['paidAt']),str(p['receivedBy'])] for p in payments]))
seed.append(insert('payment_details',['payment_detail_id','payment_id','apartment_fee_id','amount_paid'],[[str(d['paymentDetailId']),str(d['paymentId']),str(d['apartmentFeeId']),str(d['amountPaid'])] for d in details]))
seed.append('COMMIT;\nCREATE TABLE qa_metadata (name varchar(64) PRIMARY KEY, value varchar(255) NOT NULL);\nINSERT INTO qa_metadata VALUES (\'seed_version\',\'payment-qa-v2-full-catalog\'), (\'initialized_on\',CAST(CURRENT_DATE() AS CHAR));\n')
(ROOT/'init/02-seed.sql').write_text('\n'.join(seed))

expected={'counts':{'apartments':len(APT),'fees':len(FEE_TYPES),'obligations':len(rows),'payments':len(payments),'details':len(details)},'baseline_all':summarize(rows),'months':{},'apartments':{},'receipts':{str(p['paymentId']):p for p in payments},'received_2026':received_totals(2026),'received_2026_11':received_totals(2026,11)}
for year in [2025,2026,2027]:
    expected['months'][str(year)]=summarize([r for r in rows if effective_period(r).startswith(str(year))])
for month in range(1,13):expected['months'][f'2026-{month:02}']=summarize([r for r in rows if effective_period(r)==f'2026-{month:02}'])
for q in range(1,5):expected['months'][f'2026-Q{q}']=summarize([r for r in rows if effective_period(r)[:4]=='2026' and (int(effective_period(r)[5:7])-1)//3+1==q])
for apt,_,_ in APT:expected['apartments'][str(apt)]=summarize([r for r in rows if r['apartmentId']==apt])
expected['groups_2026_11'] = {group: summarize([r for r in rows if effective_period(r)=='2026-11' and TYPE[r['feeId']][5]==group]) for group in dict.fromkeys(f[5] for f in FEE_TYPES)}
expected['methods_received_2026_11'] = {method: sum((p['totalAmount'] for p in payments if p['paidAt'].startswith('2026-11') and p['paymentMethod']==method),D(0)) for method in ['CASH','BANK_TRANSFER']}
(ROOT/'expected.json').write_text(json.dumps(expected,ensure_ascii=False,indent=2,default=str))
(ROOT/'fixtures.json').write_text(json.dumps({'fees':FEE_TYPES,'apartments':APT,'collectors':COLLECTORS,'obligations':rows,'payments':payments,'details':details},ensure_ascii=False,indent=2,default=str))

lines=['# Số liệu kỳ vọng — dữ liệu ban đầu','',f'**{len(APT)} căn hộ · {len(FEE_TYPES)} khoản phí · {len(rows)} nghĩa vụ/đợt · {len(payments)} phiếu · {len(details)} dòng thực thu.**','','Chỉ đối chiếu trước khi ghi nhận thêm tiền. Các tổng theo kỳ loại toàn bộ đóng góp khỏi phải thu/công nợ. Đơn vị: đồng.','','## Theo kỳ phí','','| Kỳ | Phải thu bắt buộc | Đã thu bắt buộc | Còn thiếu | Đóng góp thực nhận |','|---|---:|---:|---:|---:|']
for label in ['2026-09','2026-10','2026-11','2026-12','2026-Q3','2026-Q4','2026','2025','2027']:
    stat=expected['months'][label];lines.append('| '+label+' | '+' | '.join(fmt(stat[k]) for k in ['due','collected','outstanding','contributions'])+' |')
lines+=['','## Theo ngày nhận tiền','','| Khoảng nhận tiền | Tổng thực thu, gồm đóng góp |','|---|---:|',f'| Tháng 11/2026 | {fmt(expected["received_2026_11"])} |',f'| Năm 2026 | {fmt(expected["received_2026"])} |','','## Theo căn hộ — tất cả kỳ','','| ID | Căn | Phải thu bắt buộc | Đã thu bắt buộc | Còn thiếu | Đóng góp thực nhận |','|---|---|---:|---:|---:|---:|']
for apt,label,_ in APT:
    stat=expected['apartments'][str(apt)];lines.append(f'| {apt} | {label} | '+' | '.join(fmt(stat[k]) for k in ['due','collected','outstanding','contributions'])+' |')
lines+=['','## Phương thức — tháng nhận tiền 11/2026','','| Phương thức | Số tiền |','|---|---:|']
for method in ['CASH','BANK_TRANSFER']:
    value=sum((p['totalAmount'] for p in payments if p['paymentMethod']==method and p['paidAt'].startswith('2026-11')),D(0));lines.append(f'| {method} | {fmt(value)} |')
lines+=['','Không dùng tổng toàn bộ kỳ để so với báo cáo tháng. Theo ngày nhận tiền có thể gồm khoản của tháng trước. Ngày quá hạn dựa vào ngày khởi tạo trong qa_metadata; xem README.']
(ROOT/'EXPECTED_TOTALS.md').write_text('\n'.join(lines)+'\n')

lines=['# Bản đồ dữ liệu kiểm thử','','## Khoản phí','','| Mã phí | Tên | Nhóm | Tính chất |','|---|---|---|---|']
for fid,name,category,calc,unit,group in FEE_TYPES:lines.append(f'| {fid} | {name} | {group} | {"Tự nguyện" if category=="VOLUNTARY" else "Bắt buộc nếu đã có nghĩa vụ"} |')
lines+=['','## Nghĩa vụ và đợt đóng góp','','REL:-7 nghĩa là trước ngày khởi tạo 7 ngày; REL:0 là đúng ngày khởi tạo; REL:10 là sau 10 ngày. Ngày cố định giữ nguyên.','','| ID nghĩa vụ | Căn hộ | Phí | Kỳ/Đợt | Phải đóng / Gợi ý | Thực thu | Trạng thái | Hạn |','|---|---|---|---|---:|---:|---|---|']
aptlabels={a:l for a,l,_ in APT}
for r in rows:lines.append(f'| {r["apartmentFeeId"]} | {r["apartmentId"]} / {aptlabels[r["apartmentId"]]} | {TYPE[r["feeId"]][1]} | {r["feePeriod"]} | {fmt(r["amountDue"])} | {fmt(r["actual"])} | {r["status"]} | {r["due"]} |')
lines+=['','## Phiếu thu','','| Phiếu | Căn hộ | Người thu | Ngày nhận | Phương thức | Tổng |','|---|---|---|---|---|---:|']
for p in sorted(payments,key=lambda x:x['paymentId']):lines.append(f'| {p["paymentId"]} | {p["apartmentId"]} | {p["receivedBy"]} | {p["paidAt"]} | {p["paymentMethod"]} | {fmt(p["totalAmount"])} |')
(ROOT/'DATA_MAP.md').write_text('\n'.join(lines)+'\n')
print(json.dumps(expected['counts']), 'Nov:',expected['months']['2026-11'],'received Nov:',expected['received_2026_11'])
