import useRemote from '../hooks/useRemote'
import { workspaceApi } from '../api/workspaceApi'
import { comparisonPeriods, overdueForPeriod } from '../utils/reportPeriods'
import { sumMoney } from '../utils/money'
import { getFeeVisual } from '../utils/feeVisual'
import { formatCurrency } from '../utils/formatters'
import { downloadWorkbook } from '../utils/xlsx'
import { Metric, Progress } from './DashboardUI'
import CollectionChart from './CollectionChart'
import { Feedback } from './WorkspaceControls'

export default function PeriodComparison({ filters }) {
 const periods=comparisonPeriods(filters)
 const first=useRemote(workspaceApi.statistics,periods[0].params)
 const second=useRemote(workspaceApi.statistics,periods[1].params)
 const third=useRemote(workspaceApi.statistics,periods[2].params)
 const fourth=useRemote(workspaceApi.statistics,periods[3].params)
 const obligations=useRemote(workspaceApi.obligations)
 const responses=[first,second,third,fourth]
 const loading=responses.some(r=>r.loading)||obligations.loading
 const error=responses.find(r=>r.error)?.error||obligations.error
 const ready=!loading&&!error
 const rows=periods.map((p,i)=>{
  const total=responses[i].data?.overall
  const outstanding=Number(total?.outstanding??0)
  const overdue=ready?Math.min(outstanding,overdueForPeriod(obligations.data??[],p)):0
  return {...p,due:Number(total?.due??0),collected:Number(total?.collected??0),outstanding,overdue,notDue:sumMoney([outstanding])-overdue,contributions:Number(total?.contributions??0)}
 })
 const due=sumMoney(rows.map(r=>r.due)),collected=sumMoney(rows.map(r=>r.collected)),outstanding=sumMoney(rows.map(r=>r.outstanding)),overdue=sumMoney(rows.map(r=>r.overdue)),contributions=sumMoney(rows.map(r=>r.contributions))
 const rate=due?collected/due*100:null
 const groups=Object.values(responses.reduce((all,response)=>{
  for(const g of response.data?.groups??[]){all[g.id]??={id:g.id,label:g.label,amounts:[]};all[g.id].amounts.push(sumMoney([g.collected,g.contributions,g.unclassified]))}
  return all
 },{})).map(g=>({...g,amount:sumMoney(g.amounts),color:getFeeVisual(g.id).color}))
 const actual=sumMoney(groups.map(g=>g.amount))
 const max=Math.max(1,...rows.map(r=>r.due))
 const ticks=[1,.75,.5,.25,0]
 const retry=()=>{responses.forEach(r=>r.reload());obligations.reload()}
 const exportPeriods=()=>downloadWorkbook('so-sanh-4-ky-phi.xlsx',{title:'BLUEMOON · SO SÁNH 4 KỲ PHÍ',subtitle:`${periods[0].label} – ${periods[3].label} · Phí bắt buộc; đóng góp tách riêng; quá hạn tính đến hiện tại`,columns:[{key:'label',label:'Kỳ thu'},{key:'due',label:'Phải thu',type:'money'},{key:'collected',label:'Đã thu',type:'money'},{key:'outstanding',label:'Còn thiếu',type:'money'},{key:'overdue',label:'Trong đó quá hạn',type:'money'},{key:'contributions',label:'Đóng góp riêng',type:'money'}],rows:[...rows,{label:'TỔNG 4 KỲ',due,collected,outstanding,overdue,contributions}]})
 return <section className="period-comparison"><div className="comparison-heading"><div><h3>So sánh 4 kỳ phí</h3><p>{periods[0].label} – {periods[3].label} · số đã thu và quá hạn cập nhật đến hiện tại.</p></div><button className="btn btn-secondary btn-sm" disabled={!ready} onClick={exportPeriods}>Xuất Excel 4 kỳ</button></div><Feedback error={error} retry={retry}/><div className="metric-grid"><Metric label="Tổng phải thu 4 kỳ" value={due} hint="Chỉ gồm nghĩa vụ bắt buộc" loading={loading} error={error} icon="wallet"/><Metric label="Đã thu 4 kỳ" value={collected} hint="Lũy kế tiền nhận cho các kỳ này" tone="green" icon="cash" loading={loading} error={error}/><Metric label="Còn phải thu" value={outstanding} hint={ready?`Trong đó ${formatCurrency(overdue)} đã quá hạn`:'Chưa có số liệu đầy đủ'} tone="amber" icon="pie" loading={loading} error={error}/><Metric label="Tỷ lệ thu phí" value={rate===null?'—':`${rate.toLocaleString('vi-VN',{maximumFractionDigits:1})}%`} money={false} hint={ready?`Đóng góp tự nguyện riêng: ${formatCurrency(contributions)}`:'Chưa có số liệu đầy đủ'} tone="blue" icon="gauge" loading={loading} error={error}/></div>
 {loading?<div className="state-box">Đang tổng hợp 4 kỳ phí…</div>:ready&&<><div className="comparison-charts"><section className="surface"><div className="surface-heading"><div><h3>Đã thu và còn nợ theo kỳ</h3><p>Phí bắt buộc · tách phần quá hạn khỏi số còn thiếu để tránh tính trùng.</p></div></div><div className="stacked-plot"><div className="plot-axis">{ticks.map(t=><span key={t}>{(max*t/1000000).toLocaleString('vi-VN',{maximumFractionDigits:1})} tr</span>)}</div><div className="stacked-columns">{rows.map(row=><div className="stacked-column motion-tip-anchor" tabIndex={0} key={row.label}><div className="stacked-track"><div className="stacked-bar" style={{height:`${row.due/max*100}%`}}><span className="stack-overdue" style={{height:`${row.due?row.overdue/row.due*100:0}%`}}/><span className="stack-unpaid" style={{height:`${row.due?row.notDue/row.due*100:0}%`}}/><span className="stack-paid" style={{height:`${row.due?row.collected/row.due*100:0}%`}}/></div></div><small>{row.label}</small><span className="motion-tooltip" role="tooltip"><strong>{row.label}</strong><br/>Đã thu: {formatCurrency(row.collected)}<br/>Chưa đến hạn: {formatCurrency(row.notDue)}<br/>Quá hạn: {formatCurrency(row.overdue)}<br/>Phải thu: {formatCurrency(row.due)}</span></div>)}</div></div><div className="stack-legend"><span><i className="stack-paid"/>Đã thu</span><span><i className="stack-unpaid"/>Chưa đến hạn</span><span><i className="stack-overdue"/>Quá hạn</span></div></section><CollectionChart title="Cơ cấu thu theo danh mục" caption="Tỷ trọng tiền đã nhận cho 4 kỳ, gồm đóng góp tự nguyện thống kê riêng" centerValue={formatCurrency(actual)} centerLabel="tổng tiền đã nhận" segments={groups}/></div>
 <section className="surface"><div className="surface-heading"><div><h3>Thống kê thu phí theo kỳ</h3><p>Đối chiếu phải thu, đã thu và tỷ lệ hoàn thành từng kỳ. Không gồm đóng góp tự nguyện.</p></div></div><div className="table-responsive"><table className="data-table"><thead><tr><th>Kỳ thu</th><th className="text-right">Phải thu</th><th className="text-right">Đã thu</th><th className="text-right">Còn lại</th><th>Tỷ lệ hoàn thành</th></tr></thead><tbody>{[...rows,{label:'Tổng 4 kỳ',due,collected,outstanding}].map(row=><tr key={row.label}><td><strong>{row.label}</strong></td><td className="text-right">{formatCurrency(row.due)}</td><td className="text-right text-green">{formatCurrency(row.collected)}</td><td className="text-right">{formatCurrency(row.outstanding)}</td><td><div className="completion-cell"><Progress label={`Hoàn thành ${row.label}`} value={row.due?row.collected/row.due*100:0}/><span>{row.due?`${(row.collected/row.due*100).toLocaleString('vi-VN',{maximumFractionDigits:1})}%`:'—'}</span></div></td></tr>)}</tbody></table></div></section></>}
 </section>
}
