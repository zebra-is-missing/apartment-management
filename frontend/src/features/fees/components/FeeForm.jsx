import { useState } from 'react';
import { feeNames, errorText, parkingRates, previousFeeMonth } from '../feeUi';
import ModalDialog from '../../../components/ui/ModalDialog';
export default function FeeForm({onSubmit,onCancel}) {
  const [code,setCode]=useState('SERVICE');
  const [provider,setProvider]=useState('ELECTRICITY');
  const [price,setPrice]=useState('');
  const [month,setMonth]=useState(previousFeeMonth);
  const [name,setName]=useState(''); const [from,setFrom]=useState(''); const [until,setUntil]=useState('');
  const [description,setDescription]=useState(''); const [error,setError]=useState(''); const [saving,setSaving]=useState(false);
  const area=code==='SERVICE'||code==='MANAGEMENT'; const donation=code==='DONATION';
  const invalidPrice=area && price!=='' && (Number(price)<(code==='SERVICE'?2500:7000) || (code==='SERVICE'&&Number(price)>16500));
  async function submit(e){
    e.preventDefault(); setError('');
    if(invalidPrice){setError('Mức thu nằm ngoài khoảng giá quy định');return;}
    if(donation&&until<from){setError('Ngày kết thúc phải từ ngày mở quỹ trở đi');return;}
    setSaving(true);
    try{await onSubmit({feeCode:code==='UTILITIES'?provider:code,feeName:donation?name.trim():null,unitPrice:area?Number(price):null,feePeriod:donation?null:month,openFrom:donation?from:null,openUntil:donation?until:null,description});}
    catch(e){setError(errorText(e));}finally{setSaving(false);}
  }
  return <ModalDialog title="Tạo loại phí" busy={saving} onDismiss={onCancel}>
    <form className="fee-form" onSubmit={submit}>
    <label>Loại phí<select value={code} onChange={e=>{setCode(e.target.value);setPrice('');setError('');}}>
      {['SERVICE','MANAGEMENT','PARKING','UTILITIES','DONATION'].map(c=><option key={c} value={c}>{c==='UTILITIES'?'Phí điện, nước, internet':feeNames[c]}</option>)}
    </select></label>
    {code==='UTILITIES'&&<label>Loại phí nhà cung cấp<select value={provider} onChange={e=>setProvider(e.target.value)}>{['ELECTRICITY','WATER','INTERNET'].map(c=><option key={c} value={c}>{feeNames[c]}</option>)}</select></label>}
    {area&&<label>Đơn vị phí (VND/m²)<input type="number" step="0.01" required value={price} onChange={e=>setPrice(e.target.value)} placeholder={code==='SERVICE'?'2.500 – 16.500':'Từ 7.000'}/>{invalidPrice&&<span className="fee-error">Mức thu nằm ngoài khoảng giá quy định</span>}</label>}
    {code==='PARKING'&&<p>{parkingRates.join(' + ')}</p>}
    {donation?<><label>Tên quỹ<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="Ví dụ: Quỹ ủng hộ đồng bào"/></label><div className="fee-grid"><label>Từ ngày<input type="date" required value={from} onChange={e=>setFrom(e.target.value)}/></label><label>Đến ngày<input type="date" required min={from||undefined} value={until} onChange={e=>setUntil(e.target.value)}/></label></div></>:<label>Kỳ thu (mm/yyyy)<input type="month" required min="1900-01" max={previousFeeMonth()} value={month} onChange={e=>setMonth(e.target.value)}/><small>Có thể lập khoản thu từ tháng kế tiếp của kỳ phí.</small></label>}
    {!donation && <small>Hệ thống tự lập khoản thu cho căn hộ có cư dân đang ở tại ngày lập phí.</small>}
    <label>Mô tả<textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3}/></label>
    {error&&<p role="alert" className="fee-error">{error}</p>}
      <div className="fee-actions"><button type="button" className="btn btn-secondary" disabled={saving} onClick={onCancel}>Hủy</button><button className="btn btn-primary" type="submit" disabled={saving||invalidPrice}>{saving?'Đang tạo...':'Tạo'}</button></div>
    </form>
  </ModalDialog>;
}
