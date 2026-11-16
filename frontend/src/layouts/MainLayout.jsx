import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import PaymentIcon from '../features/payment/components/PaymentIcon'
import useRemote from '../features/payment/hooks/useRemote'
import { workspaceApi } from '../features/payment/api/workspaceApi'
import { readableLabel } from '../features/payment/utils/labels'
import './Dashboard.css'
import './PaymentMotion.css'

const pages=[
 {path:'/',label:'Bảng điều khiển',icon:'grid',group:'TỔNG QUAN'},
 {path:'/apartments',label:'Căn hộ',icon:'building',group:'QUẢN LÝ'},
 {path:'/residents',label:'Cư dân',icon:'users',mock:true},
 {path:'/payments',label:'Tổng quan thanh toán',icon:'wallet',group:'TÀI CHÍNH'},
 {path:'/payments/fees',label:'Quản lý phí',icon:'debt'},
 {path:'/payments/history',label:'Lịch sử giao dịch',icon:'history'},
 {path:'/reports',label:'Báo cáo',icon:'chart',group:'PHÂN TÍCH'},
 {path:'/settings',label:'Cài đặt',icon:'settings',group:'HỆ THỐNG',mock:true},
]
export default function MainLayout({ account, onLogout }) {
 const [collapsed,setCollapsed]=useState(false),[searchOpen,setSearchOpen]=useState(false),[search,setSearch]=useState(''),[profile,setProfile]=useState(false)
 const location=useLocation(),navigate=useNavigate()
 const catalog=useRemote(workspaceApi.options)
 const current=pages.find(p=>p.path===location.pathname)??pages.find(p=>p.path===(['/payments/collect','/payments/debts'].includes(location.pathname)?'/payments/fees':'/reports'))
 const normalize=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase()
 const results=(catalog.data?.apartments??[]).filter(row=>normalize(`${row.id} ${row.label}`).includes(normalize(search))).slice(0,12)
 useEffect(()=>{const key=e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setSearchOpen(true)}if(e.key==='Escape'){setSearchOpen(false);setProfile(false)}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[])
 return <div className={`app-shell dashboard-shell ${collapsed?'sidebar-collapsed':''}`}><a className="skip-content" href="#payment-content">Đến nội dung chính</a><aside className="sidebar" id="payment-navigation"><NavLink to="/" className="brand"><span className="brand-emblem"><PaymentIcon name="building" size={26}/></span><div className="brand-copy"><h1>BlueMoon</h1><small>Residence</small></div></NavLink><nav className="nav-menu" aria-label="Điều hướng hệ thống">{pages.filter(p=>!p.mock).map(p=><div className="nav-group-item" key={p.path}>{p.group&&<div className="nav-section-title">{p.group}</div>}<NavLink to={p.path} end title={`${p.label}${p.mock?' · mô phỏng':''}`} className={({isActive})=>`nav-item ${isActive||(p.path==='/payments/fees'&&['/payments/collect','/payments/debts'].includes(location.pathname))||(p.path==='/reports'&&location.pathname==='/payments/statistics')?'active':''}`}><PaymentIcon name={p.icon}/><span className="nav-label">{p.label}</span>{p.mock&&<span className="nav-mock">Mẫu</span>}</NavLink></div>)}<details className="mock-navigation" open={current?.mock}><summary>Mô phỏng giao diện</summary>{pages.filter(p=>p.mock).map(p=><div className="nav-group-item" key={p.path}>{p.group&&<div className="nav-section-title">{p.group}</div>}<NavLink to={p.path} end title={`${p.label}${p.mock?' · mô phỏng':''}`} className={({isActive})=>`nav-item ${isActive||(p.path==='/payments/fees'&&['/payments/collect','/payments/debts'].includes(location.pathname))||(p.path==='/reports'&&location.pathname==='/payments/statistics')?'active':''}`}><PaymentIcon name={p.icon}/><span className="nav-label">{p.label}</span>{p.mock&&<span className="nav-mock">Mẫu</span>}</NavLink></div>)}</details></nav><div className="sidebar-scope-note">Căn hộ và thanh toán sử dụng dữ liệu thực.<br/>Các trang Mẫu chỉ minh họa giao diện.</div><div className="sidebar-footer">Hệ thống quản lý chung cư · Payment</div></aside><div className="main-area"><header className="topbar"><div className="topbar-context"><button className="icon-btn sidebar-toggle" aria-controls="payment-navigation" aria-expanded={!collapsed} aria-label={collapsed?'Mở rộng thanh điều hướng':'Thu gọn thanh điều hướng'} onClick={()=>setCollapsed(v=>!v)}><PaymentIcon name="menu"/></button><nav className="topbar-breadcrumb" aria-label="Đường dẫn"><NavLink to="/"><PaymentIcon name="building"/> BlueMoon</NavLink><PaymentIcon name="chevron" size={14}/><strong aria-current="page">{current?.label}</strong></nav></div><div className="topbar-tools"><button className="header-search" onClick={()=>setSearchOpen(true)}><PaymentIcon name="search"/><span>Tìm căn hộ…</span><kbd>⌘K</kbd></button>
 
<div className="profile-area">
  <button
    className="profile-button"
    aria-expanded={profile}
    onClick={() => setProfile(v => !v)}
  >
    <span className="avatar-demo">
      {account?.username
        ? account.username.slice(0, 2).toUpperCase()
        : "QL"}
    </span>

    <span>
      <strong>
        {account?.username || "Chưa đăng nhập"}
      </strong>

      <small>
        {account?.role || "BlueMoon Residence"}
      </small>
    </span>

    <PaymentIcon name="chevron" size={14} />
  </button>

  {profile && (
    <div className="profile-popover">
      {account ? (
        <>
          <strong>{account.username}</strong>

          <p>
            Vai trò: {account.role}
          </p>

          <button
            className="btn btn-secondary"
            onClick={() => {
              onLogout();
              setProfile(false);
              navigate("/login");
            }}
          >
            Đăng xuất khỏi giao diện
          </button>
        </>
      ) : (
        <>
          <strong>BlueMoon Residence</strong>
          <p>Bạn chưa đăng nhập.</p>

          <button
            className="btn btn-primary"
            onClick={() => {
              setProfile(false);
              navigate("/login");
            }}
          >
            Đăng nhập
          </button>
        </>
      )}
    </div>
  )}
</div>
</div>
 </header><main className={`main-content ${location.pathname.startsWith('/payments') || location.pathname==='/reports' || location.pathname==='/' ? 'payment-motion' : ''}`} id="payment-content" tabIndex={-1}><Outlet key={location.pathname}/></main><footer className="app-footer"><span>BlueMoon Residence · Hệ thống quản lý chung cư</span><span>Payment: dữ liệu thật · Các trang gắn nhãn Mẫu: mô phỏng</span></footer></div>
 {searchOpen&&<div className="modal-backdrop" onClick={()=>setSearchOpen(false)}><section className="modal-card search-dialog" role="dialog" aria-modal="true" aria-labelledby="search-title" onClick={e=>e.stopPropagation()}><div className="modal-header"><h3 id="search-title">Tìm căn hộ trong hệ thống</h3><button className="icon-btn" aria-label="Đóng tìm kiếm" onClick={()=>setSearchOpen(false)}>×</button></div><div className="modal-body"><label className="search-control"><PaymentIcon name="search"/><input autoFocus placeholder="Nhập tên hoặc mã căn hộ…" aria-label="Tìm căn hộ thật" value={search} onChange={e=>setSearch(e.target.value)}/></label>{catalog.loading?<p>Đang tải danh mục…</p>:catalog.error?<div role="alert"><p>{catalog.error}</p><button className="btn btn-secondary" onClick={catalog.reload}>Thử lại</button></div>:results.length?results.map(row=><button className="search-result" key={row.id} onClick={()=>{setSearchOpen(false);setSearch('');navigate(`/payments/collect?apartmentId=${row.id}`)}}><span className="fee-icon tone-purple"><PaymentIcon name="building"/></span><span>Căn {readableLabel(row.label)}<small>Mở khoản thu thực tế · mã {row.id}</small></span><PaymentIcon name="chevron" size={16}/></button>):<div className="state-box">Không tìm thấy căn hộ.</div>}</div></section></div>}
 </div>
}
