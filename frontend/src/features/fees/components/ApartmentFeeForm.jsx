import { useState } from 'react';
import { categories, paymentStatuses, period, money, date, errorText } from '../feeUi';
export default function ApartmentFeeForm({initialData,fees,apartments,onSubmit,onCancel}) {
  const [query,setQuery]=useState(''); const [apartmentId,setApartmentId]=useState('');
  const [category,setCategory]=useState('VOLUNTARY'); const [feeId,setFeeId]=useState(''); const [fundQuery,setFundQuery]=useState('');
  const [amount,setAmount]=useState(initialData?.amountDue==null?'':String(initialData.amountDue));
  const [description,setDescription]=useState(''); const [error,setError]=useState(''); const [saving,setSaving]=useState(false);
  const item=initialData; const editing=!!item; const editable=!editing||item.editableAmount;
  const visibleApartments=apartments.filter(a=>a.apartmentNumber.toLowerCase().includes(query.trim().toLowerCase())||String(a.apartmentId)===query.trim());
  const funds=fees.filter(f=>f.feeCode==='DONATION'&&f.status==='OPEN'&&f.feeName.toLowerCase().includes(fundQuery.trim().toLowerCase()));
  async function submit(e){e.preventDefault();if(!editable)return;setError('');
    if(!editing&&!apartments.some(a=>String(a.apartmentId)===apartmentId)){setError('Căn hộ chưa được đăng ký');return;}
    if(!editing&&category==='VOLUNTARY'&&!funds.some(f=>String(f.feeId)===feeId)){setError('Vui lòng chọn quỹ đang mở');return;}
    if(amount===''||!Number.isFinite(Number(amount))||Number(amount)<0||(!editing&&Number(amount)===0)){setError('Số tiền không hợp lệ');return;}
    setSaving(true);try{await onSubmit(editing?{amountDue:Number(amount)}:{apartmentId:Number(apartmentId),category,feeId:category==='VOLUNTARY'?Number(feeId):null,amountDue:Number(amount),description});}
    catch(e){setError(errorText(e));}finally{setSaving(false);}
  }
  return <form className="fee-form" onSubmit={submit}>
    <h2>{editing?'Chi tiết khoản thu #'+item.apartmentFeeId:'Thêm khoản thu'}</h2>
    {editing?<div className="fee-details"><p><b>Căn hộ:</b> {item.apartmentNumber}</p><p><b>Danh mục:</b> {categories[item.feeCategory]||item.feeCategory||'—'}</p><p><b>Loại phí:</b> {item.feeName}</p><p><b>Kỳ thu:</b> {period(item.feePeriod)}</p><p><b>Tình trạng:</b> {paymentStatuses[item.paymentStatus]}</p><p><b>Thời gian tạo:</b> {date(item.createdAt)}</p></div>:<>
      <label>Căn hộ<input placeholder="Tìm theo số căn hộ hoặc ID" value={query} onChange={e=>{setQuery(e.target.value);setApartmentId('');}}/></label>
      <label>Chọn căn hộ<select required value={apartmentId} onChange={e=>setApartmentId(e.target.value)}><option value="">{visibleApartments.length?'Chọn căn hộ':'Căn hộ chưa được đăng ký'}</option>{visibleApartments.map(a=><option key={a.apartmentId} value={a.apartmentId}>{a.apartmentNumber} (ID {a.apartmentId})</option>)}</select></label>
      {!visibleApartments.length&&<p className="fee-error">Căn hộ chưa được đăng ký</p>}
      <label>Danh mục<select value={category} onChange={e=>{setCategory(e.target.value);setFeeId('');setFundQuery('');}}><option value="VOLUNTARY">Tự nguyện</option><option value="OTHER">Khác</option></select></label>
      {category==='VOLUNTARY'&&<><label>Tìm tên quỹ<input value={fundQuery} onChange={e=>{setFundQuery(e.target.value);setFeeId('');}} placeholder="Tìm quỹ đang mở"/></label><label>Tên quỹ<select required value={feeId} onChange={e=>setFeeId(e.target.value)}><option value="">{funds.length?'Chọn quỹ':'Không có quỹ đang mở'}</option>{funds.map(f=><option key={f.feeId} value={f.feeId}>{f.feeName} (#{f.feeId})</option>)}</select></label></>}
    </>}
    {editing&&item.calculationType==='AREA'&&<p>Căn hộ diện tích {item.area??'—'} m²</p>}
    {editing&&item.calculationType==='VEHICLE'&&<p>Căn hộ có {item.motorbikeCount??'—'} xe máy và {item.carCount??'—'} ô tô</p>}
    <label>{!editing&&category==='VOLUNTARY'?'Số tiền quyên góp (VND)':'Tổng số tiền (VND)'}{editable?<input type="number" min={editing?0:0.01} step="0.01" max="9999999999.99" value={amount} required placeholder={editing?'Theo nhà cung cấp':''} onChange={e=>setAmount(e.target.value)}/>:<input readOnly value={money(item.amountDue)}/>}</label>
    {editing?<p><b>Mô tả:</b> {item.description||'—'}</p>:<label>Mô tả<textarea rows={3} value={description} onChange={e=>setDescription(e.target.value)}/></label>}
    {error&&<p role="alert" className="fee-error">{error}</p>}
    <div className="fee-actions"><button type="button" onClick={onCancel} disabled={saving}>{editable?'Hủy':'Đóng'}</button>{editable&&<button type="submit" className="fee-primary" disabled={saving}>{saving?'Đang lưu...':editing?'Lưu':'Tạo'}</button>}</div>
  </form>;
}
