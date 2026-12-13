import { useState } from 'react'
import { Link } from 'react-router-dom'
import { monthPeriod } from '../hooks/useDashboard'
import useRemote from '../hooks/useRemote'
import { workspaceApi } from '../api/workspaceApi'
import { Metric, Progress } from '../components/DashboardUI'
import { MethodBadge } from '../components/FeeVisuals'
import { Feedback } from '../components/WorkspaceControls'
import PaymentIcon from '../components/PaymentIcon'
import { formatCurrency, formatDate } from '../utils/formatters'
import { readableLabel } from '../utils/labels'
import { sumMoney } from '../utils/money'

import { getRoleLabel, isAdminRole } from '../../account/utils/roles'
import { previousFeeMonth } from '../../fees/feeUi'

function PaymentHome({ account }) {
 const [year, month] = previousFeeMonth().split('-').map(Number)
 const current = useRemote(workspaceApi.statistics, monthPeriod(0, year, month))
 const t = current.data?.overall
 const isAdmin = isAdminRole(account?.role)
 const roleLabel = getRoleLabel(account?.role)
 const displayName = account?.fullName || account?.username

 return <div className="page-container focused-home">
  <div className="page-header"><div><div className="page-eyebrow">BLUEMOON RESIDENCE · {roleLabel.toUpperCase()}</div><h2>{displayName?`Xin chào, ${displayName}`:'Không gian quản lý'}</h2><p className="muted-text">{isAdmin?'Bạn đang đăng nhập với quyền Ban quản trị (toàn quyền quản lý dữ liệu và thu phí).':'Bạn đang đăng nhập với quyền Người thu tiền (thu phí hộ dân và xem dữ liệu, không sửa dữ liệu).'}</p></div></div>
  <Feedback error={current.error} retry={current.reload}/>
  <div className="metric-grid focused-three">
   <Metric label={`Phải thu kỳ tháng ${month}/${year}`} value={t?.due} hint="Chỉ phí bắt buộc" loading={current.loading} error={current.error}/>
   <Metric label="Đã thu cho kỳ phí" value={t?.collected} hint="Lũy kế đến hiện tại" tone="green" loading={current.loading} error={current.error}/>
   <Metric label="Còn thiếu của kỳ" value={t?.outstanding} hint="Không gồm đóng góp tự nguyện" tone="amber" loading={current.loading} error={current.error}/>
  </div>
  <div className="home-shortcuts">{[['/payments','Tổng quan thanh toán','Nắm tiến độ và các khoản cần xử lý.','wallet'],['/payments/fees','Thu phí định kỳ','Tìm khoản, chọn và lập phiếu thu.','debt'],['/payments/history','Tra cứu phiếu thu','Xem giao dịch, biên lai và xuất lịch sử.','history'],['/reports','Báo cáo thu phí','Tổng hợp theo kỳ phí hoặc ngày nhận tiền.','chart']].map(([to,title,description,icon])=><Link className="surface home-shortcut" key={to} to={to}><span className="fee-icon tone-purple"><PaymentIcon name={icon}/></span><div><h3>{title}</h3><p>{description}</p></div><PaymentIcon name="chevron" size={17}/></Link>)}</div>
 </div>
}
function PaymentOverview() {
 const [period,setPeriod]=useState(previousFeeMonth)
 const [year,month]=period.split('-').map(Number)
 const current=useRemote(workspaceApi.statistics,monthPeriod(0,year,month))
 const obligations=useRemote(workspaceApi.obligations)
 const history=useRemote(workspaceApi.history,{page:0,size:5})
 const t=current.data?.overall
 const overdue=(obligations.data??[]).filter(r=>r.requirement==='MANDATORY'&&r.overdue&&Number(r.outstandingAmount)>0)
 const rate=Number(t?.due)>0?Number(t.collected)/Number(t.due)*100:null
 const reload=()=>{current.reload();obligations.reload();history.reload()}
 return <div className="page-container focused-overview"><div className="page-header"><div><div className="page-eyebrow">THANH TOÁN</div><h2>Tổng quan thanh toán</h2><p className="muted-text">Tiến độ thu của kỳ đang chọn và các khoản cần xử lý.</p></div><div className="page-actions"><button className="btn btn-secondary" onClick={reload}>Làm mới</button><Link className="btn btn-primary" to="/payments/fees"><PaymentIcon name="wallet"/>Ghi nhận thanh toán</Link></div></div><div className="overview-period"><label>Kỳ phí <input aria-label="Kỳ phí tổng quan" type="month" min="1900-01" max="9998-12" value={period} onChange={e=>{if(/^\d{4}-\d{2}$/.test(e.target.value))setPeriod(e.target.value)}}/></label><span>Đã thu và còn thiếu cập nhật đến hiện tại.</span></div><Feedback error={current.error} retry={current.reload}/><div className="metric-grid focused-three"><Metric label="Phải thu của kỳ" value={t?.due} hint={`Tháng ${month}/${year} · phí bắt buộc`} icon="debt" loading={current.loading} error={current.error}/><Metric label="Đã thu cho kỳ phí" value={t?.collected} hint="Kể cả khoản nhận sau kỳ" tone="green" icon="cash" loading={current.loading} error={current.error}/><Metric label="Còn thiếu của kỳ" value={t?.outstanding} hint="Không gồm đóng góp tự nguyện" tone="amber" icon="pie" loading={current.loading} error={current.error}/></div>
 {!current.loading&&current.data&&<div className="surface focused-progress"><span>Hoàn thành <strong>{rate===null?'—':`${rate.toLocaleString('vi-VN',{maximumFractionDigits:1})}%`}</strong></span><Progress label="Tỷ lệ thu của kỳ" value={rate}/><span>Đóng góp riêng <strong>{formatCurrency(t.contributions)}</strong></span></div>}
 <section className="surface action-panel"><div className="surface-heading"><div><h3>Cần xử lý</h3><p>Quá hạn tính trên tất cả kỳ phí, chỉ gồm khoản bắt buộc.</p></div><Link className="btn btn-soft btn-sm" to="/payments/debts?overdue=true">Xem khoản quá hạn →</Link></div>{obligations.loading?<div className="state-box">Đang kiểm tra công nợ…</div>:obligations.error?<Feedback error={obligations.error} retry={obligations.reload}/>:overdue.length?<div className="overdue-banner"><span className="notice-icon">!</span><div><strong>{overdue.length} khoản phí quá hạn · {formatCurrency(sumMoney(overdue.map(r=>r.outstandingAmount)))}</strong><p>Mở Công nợ để xem căn hộ, khoản phí và số ngày chậm đóng.</p></div></div>:<div className="state-box">Hiện không có khoản bắt buộc quá hạn.</div>}</section>
 <section className="surface"><div className="surface-heading"><div><h3>Giao dịch gần đây</h3><p>5 phiếu mới nhất · tất cả kỳ phí.</p></div><Link to="/payments/history">Xem tất cả →</Link></div>{history.loading?<div className="state-box">Đang tải giao dịch…</div>:history.error?<Feedback error={history.error} retry={history.reload}/>:!history.data?.items.length?<div className="state-box">Chưa có giao dịch.</div>:<div className="table-responsive"><table className="data-table"><thead><tr><th>Phiếu thu</th><th>Căn hộ</th><th className="text-right">Tổng phiếu</th><th>Ngày nhận tiền</th><th>Phương thức</th></tr></thead><tbody>{history.data.items.slice(0,5).map(row=><tr key={row.paymentId}><td><Link to="/payments/history">#{row.paymentId}</Link></td><td>{readableLabel(row.apartmentNumber)}</td><td className="text-right"><strong>{formatCurrency(row.receiptTotal)}</strong></td><td>{formatDate(row.paidAt)}</td><td><MethodBadge method={row.paymentMethod}/></td></tr>)}</tbody></table></div>}</section></div>
}
export default function PaymentOverviewPage({home=false, account}) {return home?<PaymentHome account={account}/>:<PaymentOverview/>}
