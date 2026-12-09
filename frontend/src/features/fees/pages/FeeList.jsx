import { useEffect,useState,useCallback } from 'react';
import {getAllFees,createFee,closeFee} from '../services/feeApi';
import FeeForm from '../components/FeeForm';
import {categories,calculations,feeStatuses,period,date,errorText} from '../feeUi';
import '../fees.css';
export default function FeeList(){
  const [fees,setFees]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true),[show,setShow]=useState(false),[closing,setClosing]=useState(null);
const load = useCallback(async (isActive = () => true) => {
    try {
        const data = await getAllFees();

        if (!isActive()) return;

        setFees(data);
        setError('');
    } catch (e) {
        if (isActive()) {
            setError(errorText(e));
        }
    } finally {
        if (isActive()) {
            setLoading(false);
        }
    }
}, []);

useEffect(() => {
    let active = true;

    const refresh = () => {
        void load(() => active);
    };

    const initialTimer = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 60000);

    return () => {
        active = false;
        clearTimeout(initialTimer);
        clearInterval(timer);
    };
}, [load]);
  async function save(data){await createFee(data);setShow(false);await load();}
  async function close(f){if(!window.confirm(`Đóng khoản thu "${f.feeName}"? Các khoản thu đã tạo vẫn được giữ nguyên.`))return;setClosing(f.feeId);try{await closeFee(f.feeId);await load();}catch(e){setError(errorText(e));}finally{setClosing(null);}}
  return <section className="fee-page"><header className="fee-heading"><h1>Quản lý loại phí</h1><button className="fee-primary" onClick={()=>setShow(true)}>+ Tạo loại phí</button></header>
    {show&&<FeeForm onSubmit={save} onCancel={()=>setShow(false)}/>}
    {error&&<p className="fee-error" role="alert">{error}</p>}
    {loading?<p>Đang tải...</p>:!fees.length?<p>Chưa có loại phí nào.</p>:<div className="fee-scroll"><table className="fee-table"><thead><tr>{['ID','Tên loại phí','Danh mục','Cách tính','Đợt thu','Tình trạng'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
      {fees.map(f=><tr key={f.feeId}><td>{f.feeId}</td><td>{f.feeName}{f.feeCode==='DONATION'&&<small>Quỹ quyên góp</small>}{!f.feeCode&&<small>Dữ liệu cũ</small>}{f.description&&<small>{f.description}</small>}</td><td>{categories[f.feeCategory]||f.feeCategory||'—'}</td><td>{calculations[f.calculationType]||f.calculationType||'—'}</td><td>{f.feeCode==='DONATION'?`${date(f.openFrom)} – ${date(f.openUntil)}`:period(f.feePeriod)}</td><td>{['OPEN','SCHEDULED'].includes(f.status)?<button className={`fee-status ${f.status}`} title="Bấm để đóng khoản thu" disabled={closing!==null} onClick={()=>close(f)}>{closing===f.feeId?'Đang xử lý...':feeStatuses[f.status]}</button>:<span className={`fee-status ${f.status}`}>{feeStatuses[f.status]||f.status}</span>}</td></tr>)}
    </tbody></table></div>}
  </section>;
}
