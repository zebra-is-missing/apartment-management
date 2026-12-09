import {useState,useEffect,useCallback} from 'react';
import {getAllApartmentFees,getApartmentFeeById,createApartmentFee,updateApartmentFee,getFeeApartments} from '../services/apartmentFeeApi';
import {getAllFees} from '../services/feeApi';
import ApartmentFeeForm from '../components/ApartmentFeeForm';
import {categories,paymentStatuses,period,money,date,errorText} from '../feeUi';
import '../fees.css';
const ranks={OVERDUE:0,UNPAID:1,PAID:2};
export default function ApartmentFeeList(){
  const [rows,setRows]=useState([]),[fees,setFees]=useState([]),[apartments,setApartments]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
  const [apartment,setApartment]=useState(''),[status,setStatus]=useState(''),[feeName,setFeeName]=useState(''),[month,setMonth]=useState('');
  const [show,setShow]=useState(false),[item,setItem]=useState(null),[busy,setBusy]=useState(false);
const load = useCallback((isActive = () => true) => {
    return Promise.all([
        getAllApartmentFees(),
        getAllFees(),
        getFeeApartments()
    ])
        .then(([r, f, a]) => {
            if (!isActive()) return;

            setRows(r);
            setFees(f);
            setApartments(a);
            setError('');
        })
        .catch((e) => {
            if (isActive()) {
                setError(errorText(e));
            }
        })
        .finally(() => {
            if (isActive()) {
                setLoading(false);
            }
        });
}, []);

useEffect(() => {
    let active = true;

    const refresh = () => {
        void load(() => active);
    };

    refresh();

    const timer = setInterval(refresh, 60000);

    return () => {
        active = false;
        clearInterval(timer);
    };
}, [load]);
  const visible=rows.filter(r=>(!apartment||r.apartmentNumber.toLowerCase().includes(apartment.toLowerCase())||String(r.apartmentId)===apartment)&&(!status||r.paymentStatus===status)&&(!feeName||r.feeName===feeName)&&(!month||r.feePeriod===month)).sort((a,b)=>(ranks[a.paymentStatus]??3)-(ranks[b.paymentStatus]??3)||(a.feePeriod||'').localeCompare(b.feePeriod||'')||a.apartmentNumber.localeCompare(b.apartmentNumber,'vi')||a.apartmentFeeId-b.apartmentFeeId);
  async function add(){setBusy(true);try{const [f,a]=await Promise.all([getAllFees(),getFeeApartments()]);setFees(f);setApartments(a);setItem(null);setShow(true);}catch(e){setError(errorText(e));}finally{setBusy(false);}}
  async function detail(id){setBusy(true);try{setItem(await getApartmentFeeById(id));setShow(true);}catch(e){setError(errorText(e));}finally{setBusy(false);}}
  async function save(data){if(item)await updateApartmentFee(item.apartmentFeeId,data);else await createApartmentFee(data);setShow(false);setItem(null);await load();}
  function cancel(){setShow(false);setItem(null);}
  return <section className="fee-page"><header className="fee-heading"><h1>Quản lý khoản thu</h1><button className="fee-primary" disabled={busy||show} onClick={add}>+ Thêm khoản thu</button></header>
    {show&&<ApartmentFeeForm key={item?.apartmentFeeId??'new'} initialData={item} fees={fees} apartments={apartments} onSubmit={save} onCancel={cancel}/>}
    <div className="fee-filters"><input aria-label="Lọc căn hộ" placeholder="Tìm căn hộ" value={apartment} onChange={e=>setApartment(e.target.value)}/><select aria-label="Lọc tình trạng" value={status} onChange={e=>setStatus(e.target.value)}><option value="">Tất cả tình trạng</option>{Object.entries(paymentStatuses).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><select aria-label="Lọc tên khoản thu" value={feeName} onChange={e=>setFeeName(e.target.value)}><option value="">Tất cả loại phí</option>{[...new Set(rows.map(r=>r.feeName))].sort().map(n=><option key={n} value={n}>{n}</option>)}</select><input aria-label="Lọc kỳ thu" type="month" value={month} onChange={e=>setMonth(e.target.value)}/><button onClick={()=>{setApartment('');setStatus('');setFeeName('');setMonth('');}}>Xóa bộ lọc</button></div>
    {error&&<p role="alert" className="fee-error">{error}</p>}
    {loading?<p>Đang tải...</p>:!visible.length?<p>Không có khoản thu phù hợp.</p>:<div className="fee-scroll"><table className="fee-table"><thead><tr>{['ID','Căn hộ','Danh mục','Loại phí','Kỳ thu','Tổng số tiền','Tình trạng','Thời gian tạo','Thao tác'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{visible.map(r=><tr key={r.apartmentFeeId}><td><button className="fee-link" disabled={busy||show} onClick={()=>detail(r.apartmentFeeId)}>{r.apartmentFeeId}</button></td><td>{r.apartmentNumber}</td><td>{categories[r.feeCategory]||r.feeCategory||'—'}</td><td>{r.feeName}</td><td>{period(r.feePeriod)}</td><td>{money(r.amountDue)}</td><td><span className={`fee-status ${r.paymentStatus}`}>{paymentStatuses[r.paymentStatus]}</span></td><td>{date(r.createdAt)}{r.createdAt&&' '+r.createdAt.slice(11,16)}</td><td><div className="fee-actions"><button disabled={busy||show} onClick={()=>detail(r.apartmentFeeId)}>Chi tiết</button><button disabled title="Chức năng thanh toán chưa được triển khai">Thanh toán</button></div></td></tr>)}</tbody></table></div>}
  </section>;
}
