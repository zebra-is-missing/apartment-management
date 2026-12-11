#!/usr/bin/env python3
"""Read-only baseline smoke check; stdlib only. Run before recording any payments."""
import argparse,json,sys
from pathlib import Path
from decimal import Decimal
from urllib.request import urlopen
from urllib.parse import urlencode
from urllib.error import HTTPError,URLError

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--base-url',default='http://localhost:8080')
args=parser.parse_args();base=args.base_url.rstrip('/')+'/api/payment-workspace'
expected=json.loads((Path(__file__).parent/'expected.json').read_text())
checks=0

def get(path,params=None):
    with urlopen(base+path+('?' + urlencode(params) if params else ''),timeout=15) as response:
        return json.load(response,parse_float=Decimal)
def equal(actual,value,label):
    global checks
    if Decimal(str(actual))!=Decimal(str(value)):raise AssertionError(f'{label}: nhận {actual}, kỳ vọng {value}')
    checks+=1

def totals(report,reference,label):
    for key in ['due','collected','outstanding','contributions']:equal(report['overall'][key],reference[key],f'{label}/{key}')

try:
    catalog=get('/options')
    for key,n in [('apartments',11),('fees',expected['counts']['fees']),('collectors',3)]:equal(len(catalog[key]),n,key)
    required={'SERVICE','MANAGEMENT','CONTRIBUTION','PARKING','ELECTRICITY','WATER','INTERNET'}
    if not required.issubset({fee['group'] for fee in catalog['fees']}):raise AssertionError('Thiếu nhóm phí trong catalog')
    for month in [9,10,11,12]:totals(get('/statistics',{'year':2026,'month':month,'granularity':'MONTH'}),expected['months'][f'2026-{month:02}'],f'2026-{month:02}')
    for quarter in [3,4]:totals(get('/statistics',{'year':2026,'quarter':quarter,'granularity':'QUARTER'}),expected['months'][f'2026-Q{quarter}'],f'Q{quarter}')
    for year in [2025,2026,2027]:totals(get('/statistics',{'year':year,'granularity':'YEAR'}),expected['months'][str(year)],str(year))
    november=get('/statistics',{'year':2026,'month':11,'granularity':'MONTH'})
    for group in november['groups']:
        if group['id'] in expected['groups_2026_11']:
            for key in ['due','collected','outstanding','contributions']:equal(group[key],expected['groups_2026_11'][group['id']][key],f'{group["id"]}/{key}')
    contribution=next(g for g in november['groups'] if g['id']=='CONTRIBUTION')
    equal(contribution['participants'],3,'participating apartments');equal(contribution['invited'],5,'invited apartments')
    received=get('/statistics',{'year':2026,'month':11,'granularity':'MONTH','basis':'RECEIVED'})
    equal(received['totalCollected'],expected['received_2026_11'],'received November')
    for method in received['methods']:
        if method['label'] in ['Tiền mặt','Chuyển khoản']:
            equal(method['amount'],expected['methods_received_2026_11']['CASH' if method['label']=='Tiền mặt' else 'BANK_TRANSFER'],method['label'])
    all_rows=get('/obligations');equal(len(all_rows),86,'obligations')
    optional=[r for r in all_rows if r['requirement']=='VOLUNTARY']
    for row in optional:
        equal(row['outstandingAmount'],0,f'voluntary debt {row["apartmentFeeId"]}')
        if row['overdue']:raise AssertionError(f'Đóng góp bị đánh dấu quá hạn: {row["apartmentFeeId"]}')
    equal(len(get('/obligations',{'apartmentId':139})),0,'empty apartment')
    first=get('/history',{'page':0,'size':20});second=get('/history',{'page':1,'size':20})
    equal(first['total'],22,'history total');equal(len(first['items']),20,'first page');equal(len(second['items']),2,'second page')
    if len({r['paymentId'] for r in first['items']+second['items']})!=22:raise AssertionError('Lặp phiếu qua hai trang')
    receipt=get('/receipts/2003');equal(receipt['receiptTotal'],210000,'receipt 2003')
    details={r['feeId']:r['amountPaid'] for r in receipt['items']}
    equal(details[783],10000,'donation below suggestion');equal(details[785],200000,'donation above suggestion')
    print(f'PASS: {checks} đối chiếu baseline; đủ 7 nhóm phí, báo cáo/kỳ, đóng góp không nợ, phân trang, thực thu và phương thức.')
except (AssertionError,KeyError,StopIteration,URLError,HTTPError,TimeoutError,ValueError) as error:
    print(f'FAIL: {error}\nKiểm tra backend trỏ đúng database cổng 3309 và đang dùng bản Payment mới nhất. Chạy trước các ca ghi tiền hoặc reset riêng bộ QA.',file=sys.stderr)
    sys.exit(1)
