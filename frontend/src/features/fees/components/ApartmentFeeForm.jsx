import { useState } from 'react';
import { categories, paymentStatuses, period, money, date, errorText, previousFeeMonth } from '../feeUi';
import ModalDialog from '../../../components/ui/ModalDialog';
import SearchableFeeSelect from './SearchableFeeSelect';
import useRemote from '../../payment/hooks/useRemote';
import { getFeeApartments } from '../services/apartmentFeeApi';
const loadEligible = ({ feePeriod }, options) => feePeriod
  ? getFeeApartments({ ...options, params: { feePeriod } }) : Promise.resolve([]);
export default function ApartmentFeeForm({
  initialData, defaultApartmentId = '', canEdit, onSubmit, onCancel,
}) {
  const [apartmentId,setApartmentId]=useState(String(defaultApartmentId));
  const [feePeriod,setFeePeriod]=useState(previousFeeMonth);
  const [amount,setAmount]=useState(initialData?.amountDue==null?'':String(initialData.amountDue));
  const [feeName,setFeeName]=useState('');
  const latestFeePeriod = previousFeeMonth();
  const [description,setDescription]=useState(''); const [error,setError]=useState(''); const [saving,setSaving]=useState(false);
  const item=initialData; const editing=!!item; const editable=canEdit&&(!editing||item.editableAmount);
  const validPeriod = /^\d{4}-(0[1-9]|1[0-2])$/.test(feePeriod) && feePeriod >= '1900-01' && feePeriod <= latestFeePeriod;
  const { data: apartments = [], loading: loadingApartments, error: apartmentError, reload } = useRemote(loadEligible, {
    feePeriod: !editing && validPeriod ? feePeriod : '',
  });
  const apartmentOptions = apartments.map(a => ({
    value: String(a.apartmentId), label: `${a.apartmentNumber} (ID ${a.apartmentId})`,
  }));
  async function submit(e){e.preventDefault();if(!editable)return;setError('');
    if(!editing&&!validPeriod){setError('Chỉ được tạo khoản thu cho kỳ trước tháng hiện tại');return;}
    if(!editing&&(loadingApartments||apartmentError)){setError('Chưa tải được danh sách căn hộ đủ điều kiện');return;}
    if(!editing&&!apartmentOptions.some(option=>option.value===apartmentId)){setError('Vui lòng chọn căn hộ trong danh sách');return;}
    if(amount===''||!Number.isFinite(Number(amount))||Number(amount)<0||((!editing||item?.feeCode==='OTHER')&&Number(amount)===0)){setError('Số tiền không hợp lệ');return;}
    const charge = { amountDue: Number(amount) };
    setSaving(true);
    try {
      await onSubmit(editing ? charge : {
        ...charge,
        apartmentId: Number(apartmentId),
        category: 'OTHER',
        feeId: null,
        feeName: feeName.trim(),
        feePeriod,
        description,
      });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSaving(false);
    }
  }
  return <ModalDialog title={editing ? `Chi tiết khoản thu #${item.apartmentFeeId}` : 'Thêm khoản thu'} busy={saving} onDismiss={onCancel}>
    <form className="fee-form" onSubmit={submit}>
    {editing ? (
      <dl className="fee-details">
        <div><dt>Căn hộ</dt><dd>{item.apartmentNumber}</dd></div>
        <div><dt>Loại phí</dt><dd>{item.feeName}</dd></div>
        <div><dt>Danh mục</dt><dd>{categories[item.feeCategory] ?? item.feeCategory ?? '—'}</dd></div>
        <div><dt>Kỳ thu</dt><dd>{period(item.feePeriod)}</dd></div>
        <div><dt>Hạn thanh toán</dt><dd>{date(item.dueDate)}</dd></div>
        <div>
          <dt>Tình trạng</dt>
          <dd><span className={`fee-status ${item.paymentStatus}`}>{paymentStatuses[item.paymentStatus] ?? item.paymentStatus}</span></dd>
        </div>
        <div><dt>Ngày tạo</dt><dd>{date(item.createdAt)}</dd></div>
      </dl>
    ) : <>
      <label>Kỳ thu (mm/yyyy)<input type="month" required min="1900-01" max={latestFeePeriod} value={feePeriod}
        disabled={saving} onChange={e=>{setFeePeriod(e.target.value);setApartmentId('');setError('');}} /></label>
      {loadingApartments&&<p role="status">Đang tải căn hộ đủ điều kiện…</p>}
      {apartmentError&&<p role="alert" className="fee-error">{apartmentError} <button type="button" onClick={reload}>Thử lại</button></p>}
      <SearchableFeeSelect
        label="Căn hộ" options={apartmentOptions} value={apartmentOptions.some(option=>option.value===apartmentId)?apartmentId:''} onChange={setApartmentId}
        placeholder="Tìm theo số căn hộ hoặc ID" emptyMessage="Không có căn hộ có cư dân trong kỳ thu." disabled={saving||loadingApartments||!validPeriod||!!apartmentError}
      />
      <label>Danh mục<input readOnly value="Bắt buộc – khoản khác" /></label>
      <label>Tên khoản thu<input required maxLength={100} value={feeName} onChange={e=>setFeeName(e.target.value)} /></label>
    </>}
    {editing&&item.calculationType==='AREA'&&<p>Căn hộ diện tích {item.area??'—'} m²</p>}
    {editing&&['VEHICLE','VEHICLE_INCREMENTAL'].includes(item.calculationType)&&<p>Căn hộ có {item.motorbikeCount??'—'} xe máy và {item.carCount??'—'} ô tô</p>}
    <label>Tổng số tiền (VND){editable?<input type="number" min={editing&&item.feeCode!=='OTHER'?0:0.01} step="0.01" max="9999999999.99" value={amount} required placeholder={editing?'Theo nhà cung cấp':''} onChange={e=>setAmount(e.target.value)}/>:<input readOnly value={money(item.amountDue)}/>}</label>
    {editing?<p><b>Mô tả:</b> {item.description||'—'}</p>:<label>Mô tả<textarea rows={3} value={description} onChange={e=>setDescription(e.target.value)}/></label>}
    {error&&<p role="alert" className="fee-error">{error}</p>}
      <div className="fee-actions"><button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>{editable?'Hủy':'Đóng'}</button>{editable&&<button type="submit" className="btn btn-primary" disabled={saving||(!editing&&(!validPeriod||loadingApartments||!!apartmentError||!apartmentOptions.some(option=>option.value===apartmentId)))}>{saving?'Đang lưu...':editing?'Lưu':'Tạo'}</button>}</div>
    </form>
  </ModalDialog>;
}
