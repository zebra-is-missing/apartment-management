import { sumMoney } from './money'
export function comparisonPeriods(filters) {
 const step=filters.granularity==='YEAR'?12:filters.granularity==='QUARTER'?3:1
 const month=filters.granularity==='YEAR'?1:filters.granularity==='QUARTER'?(filters.quarter-1)*3+1:filters.month
 return [-3,-2,-1,0].map(offset=>{
  const start=new Date(Date.UTC(filters.year,month-1+offset*step,1))
  const end=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+step,1))
  const year=start.getUTCFullYear(),m=start.getUTCMonth()+1,quarter=Math.floor((m-1)/3)+1
  return {params:{granularity:filters.granularity,basis:'DUE',year,month:m,quarter},from:start.toISOString().slice(0,10),to:end.toISOString().slice(0,10),label:step===12?`Năm ${year}`:step===3?`Quý ${quarter}/${year}`:`Tháng ${m}/${year}`}
 })
}
export function overdueForPeriod(lines, period) {
 return sumMoney(lines.filter(row=>{
  if(row.requirement!=='MANDATORY'||!row.overdue)return false
  const date=/^\d{4}-(0[1-9]|1[0-2])$/.test(row.feePeriod??'')?`${row.feePeriod}-01`:String(row.dueDate??'').slice(0,10)
  return date>=period.from&&date<period.to
 }).map(row=>row.outstandingAmount))
}
