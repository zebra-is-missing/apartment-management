import PaymentIcon from './PaymentIcon'
import { getFeeVisual } from '../utils/feeVisual'
import { getPaymentMethodLabel } from '../utils/formatters'
export function FeeSticker({ group, name, size = 20 }) {
 const visual=getFeeVisual(group,name)
 return <span className={`fee-icon tone-${visual.tone}`} data-fee-icon={visual.icon}><PaymentIcon name={visual.icon} size={size}/></span>
}
export function NatureBadge({ requirement }) {
 return <span className={`badge ${requirement==='MANDATORY'?'badge-required':requirement==='VOLUNTARY'?'badge-voluntary':'badge-neutral'}`}>{requirement==='MANDATORY'?'Bắt buộc':requirement==='VOLUNTARY'?'Tự nguyện':'Chưa phân loại'}</span>
}
export function MethodBadge({ method }) {
 return <span className={`badge method-badge ${method==='CASH'?'badge-cash':method==='BANK_TRANSFER'?'badge-bank':'badge-neutral'}`}><PaymentIcon size={13} name={method==='CASH'?'cash':method==='BANK_TRANSFER'?'bank':'wallet'}/>{getPaymentMethodLabel(method)}</span>
}
export function RoleBadge({ role }) {
 return <span className={`badge ${role==='Chủ hộ'?'badge-owner':role==='Thành viên'?'badge-member':role==='Người thuê'?'badge-tenant':'badge-neutral'}`}>{role}</span>
}
