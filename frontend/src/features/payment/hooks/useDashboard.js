import useRemote from './useRemote'
import { workspaceApi } from '../api/workspaceApi'
import { todayMonth } from '../../fees/feeUi'

export function monthPeriod(offset = 0, year, month) {
    const current = todayMonth()
    const date = new Date(0)
    date.setUTCFullYear(year ?? Number(current.year), (month ?? Number(current.month)) - 1 + offset, 1)
    return { granularity: 'MONTH', basis: 'DUE', year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, quarter: Math.floor(date.getUTCMonth() / 3) + 1 }
}
export function useDashboard(year, month) {
    const previous3 = useRemote(workspaceApi.statistics, monthPeriod(-3, year, month))
    const previous2 = useRemote(workspaceApi.statistics, monthPeriod(-2, year, month))
    const previous1 = useRemote(workspaceApi.statistics, monthPeriod(-1, year, month))
    const current = useRemote(workspaceApi.statistics, monthPeriod(0, year, month))
    const obligations = useRemote(workspaceApi.obligations)
    const history = useRemote(workspaceApi.history, {page:0,size:6})
    const catalog = useRemote(workspaceApi.options)
    const periods = [previous3, previous2, previous1, current]
    return {current, obligations, history, catalog, periods, reload:()=>{periods.forEach(r=>r.reload());obligations.reload();history.reload();catalog.reload()}}
}
