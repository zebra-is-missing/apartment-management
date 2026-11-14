import { useState } from 'react'
import { readableLabel } from '../utils/labels'

export function SelectField({ label, value, onChange, options = [], all = 'Tất cả', disabled = false, showSearch = true }) {
    const [search, setSearch] = useState('')
    const searchable = showSearch && ['Căn hộ', 'Người thu', 'Khoản thu'].includes(label)
    const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase()
    const visible = options.filter(item => !searchable || !search || normalize(`${item.label} ${item.id}`).includes(normalize(search)) || String(item.id) === String(value))
    return <label className="workspace-field">
        <span>{label}</span>
        {searchable && <input aria-label={`Tìm ${label.toLowerCase()}`} type="search" value={search} disabled={disabled} placeholder={`Tìm ${label.toLowerCase()}…`} onChange={event => setSearch(event.target.value)} />}
        <select aria-label={label} value={value} onChange={event => onChange(event.target.value)} disabled={disabled}>
            {all !== null && <option value="">{all}</option>}
            {visible.map(item => <option key={item.id} value={item.id}>{readableLabel(item.label)}</option>)}
        </select>
    </label>
}

export function Feedback({ error, success, retry }) {
    return <>
        {error && <div className="alert alert-error" role="alert"><span>{error}</span>{retry && <button className="btn btn-secondary btn-sm" onClick={retry}>Thử lại</button>}</div>}
        {success && <div className="alert alert-success" role="status">{success}</div>}
    </>
}
