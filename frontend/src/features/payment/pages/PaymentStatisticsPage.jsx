import { useState } from 'react'
import './PaymentStatisticsPage.css'
import { workspaceApi } from '../api/workspaceApi'
import useRemote from '../hooks/useRemote'
import { Feedback, SelectField } from '../components/WorkspaceControls'
import CollectionChart from '../components/CollectionChart'
import { formatCurrency } from '../utils/formatters'
import { downloadWorkbook } from '../utils/xlsx'

const reportModes = [
    { id: 'DUE', title: 'Tiến độ thu theo kỳ phí', question: 'Phí của kỳ này đã thu đủ chưa?', description: 'Xem phải thu, đã thu và còn thiếu của các khoản thuộc kỳ phí đã chọn.' },
    { id: 'RECEIVED', title: 'Tiền thực nhận trong thời gian', question: 'Trong thời gian này đã nhận bao nhiêu tiền?', description: 'Xem tiền thực nhận theo ngày thanh toán, kể cả tiền đóng cho kỳ khác.' },
]
const chartOrder = ['SERVICE', 'MANAGEMENT', 'PARKING', 'ELECTRICITY', 'WATER', 'INTERNET', 'CONTRIBUTION', 'OTHER']
const actualAmount = row => Number(row.collected) + Number(row.contributions ?? 0) + Number(row.unclassified ?? 0)
const dueSegments = row => [{ label: 'Đã thu', amount: row.collected, color: '#059669' }, { label: 'Còn thiếu', amount: row.outstanding, color: '#f3b747' }]

export default function PaymentStatisticsPage() {
    const now = new Date()
    const [filters, setFilters] = useState({ granularity: 'MONTH', year: now.getFullYear(), month: now.getMonth() + 1, quarter: Math.floor(now.getMonth() / 3) + 1, basis: 'DUE' })
    const report = useRemote(workspaceApi.statistics, filters)
    const update = (key, value) => setFilters(previous => ({ ...previous, [key]: ['granularity', 'basis'].includes(key) ? value : Number(value) }))
    const rangeLabel = filters.granularity === 'MONTH' ? `Tháng ${filters.month}/${filters.year}` : filters.granularity === 'QUARTER' ? `Quý ${filters.quarter}/${filters.year}` : `Năm ${filters.year}`
    const received = filters.basis === 'RECEIVED'
    const mode = reportModes.find(item => item.id === filters.basis)
    const totals = report.data?.overall
    const groups = [...(report.data?.groups ?? [])].sort((a, b) => chartOrder.indexOf(a.id) - chartOrder.indexOf(b.id))
    const totalReceived = Number(report.data?.totalCollected ?? 0)
    const cards = received ? [
        { label: 'Tổng tiền thực nhận', value: totalReceived, hint: 'Theo ngày nhận tiền, gồm phí và đóng góp', tone: 'green' },
        { label: 'Trong đó: phí bắt buộc', key: 'collected', hint: 'Tiền nhận cho các khoản phí bắt buộc' },
        { label: 'Trong đó: đóng góp tự nguyện', key: 'contributions', hint: 'Số tiền thực tế cư dân tự nguyện đóng' },
        ...(Number(totals?.unclassified) > 0 ? [{ label: 'Trong đó: chưa phân loại', key: 'unclassified', hint: 'Đã nằm trong tổng tiền thực nhận' }] : []),
    ] : [
        { label: 'Phải thu của kỳ phí', key: 'due', hint: 'Tổng nghĩa vụ bắt buộc thuộc kỳ đã chọn' },
        { label: 'Đã thu cho kỳ phí', key: 'collected', hint: 'Lũy kế đến hiện tại, kể cả tiền nhận sau kỳ', tone: 'green' },
        { label: 'Còn thiếu của kỳ phí', key: 'outstanding', hint: 'Khoản bắt buộc chưa thu được đến hiện tại', tone: 'amber' },
        { label: 'Đóng góp tự nguyện của kỳ', key: 'contributions', hint: 'Thống kê riêng; chưa đóng không thành nợ' },
    ]
    const exportReport = () => downloadWorkbook(`bao-cao-${received ? 'tien-thuc-nhan' : 'tien-do-ky-phi'}-${filters.year}${filters.granularity === 'MONTH' ? `-${filters.month}` : filters.granularity === 'QUARTER' ? `-Q${filters.quarter}` : ''}.xlsx`, {
        title: `BLUEMOON · ${mode.title} · ${rangeLabel}`,
        subtitle: received ? 'Theo ngày thực nhận tiền; gồm tiền đóng cho kỳ khác. Không dùng để xác định công nợ.' : 'Theo kỳ của khoản phí; số đã thu lũy kế đến hiện tại. Đóng góp tự nguyện không tính công nợ.',
        columns: received ? [
            { key: 'label', label: 'Nhóm phí' },
            { key: 'collected', label: 'Tiền phí bắt buộc đã nhận', type: 'money' },
            { key: 'contributions', label: 'Đóng góp đã nhận', type: 'money' },
            { key: 'unclassified', label: 'Tiền chưa phân loại', type: 'money' },
            { key: 'actual', label: 'Tổng tiền thực nhận', type: 'money' },
            { key: 'note', label: 'Ghi chú' },
        ] : [
            { key: 'label', label: 'Nhóm phí' },
            { key: 'due', label: 'Phải thu bắt buộc của kỳ', type: 'money' },
            { key: 'collected', label: 'Đã thu bắt buộc đến hiện tại', type: 'money' },
            { key: 'outstanding', label: 'Còn thiếu bắt buộc', type: 'money' },
            { key: 'contributions', label: 'Đóng góp đã nhận của kỳ', type: 'money' },
            { key: 'unclassified', label: 'Tiền chưa phân loại', type: 'money' },
            { key: 'actual', label: 'Tổng tiền đã nhận cho kỳ', type: 'money' },
            { key: 'note', label: 'Ghi chú' },
        ],
        rows: [
            ...groups.map(row => ({ ...row, actual: actualAmount(row), note: row.id === 'CONTRIBUTION' ? `Tự nguyện; ${row.participants} căn đã đóng góp; không tính công nợ` : '' })),
            { ...totals, label: 'TỔNG', actual: totalReceived },
            ...report.data.methods.map(method => ({ label: method.label, actual: method.amount, note: 'Phân bổ theo phương thức; đã nằm trong tổng phía trên, không cộng lại' })),
        ],
    })

    return <div className={`page-container payment-statistics ${received ? 'report-received' : 'report-due'}`}>
        <div className="page-header"><div><div className="page-eyebrow">BÁO CÁO THANH TOÁN</div><h2>Thống kê thu phí</h2><p className="muted-text">Chọn báo cáo theo mục đích bạn cần theo dõi.</p></div><div className="page-actions"><button className="btn btn-secondary" disabled={!report.data || report.loading} onClick={exportReport}>Xuất Excel</button><button className="btn btn-secondary" disabled={report.loading} onClick={report.reload}>Cập nhật số liệu</button></div></div>

        <div className="report-mode-picker" role="group" aria-label="Chọn báo cáo">
            {reportModes.map(item => <button type="button" key={item.id} className={`report-mode ${filters.basis === item.id ? 'is-selected' : ''}`} aria-pressed={filters.basis === item.id} onClick={() => update('basis', item.id)}>
                <span className="report-mode-top"><span className="report-mode-title">{item.title}</span><span className="report-mode-indicator" aria-hidden="true">{filters.basis === item.id ? '✓' : ''}</span></span>
                <strong className="report-mode-question">{item.question}</strong><span className="report-mode-description">{item.description}</span>
            </button>)}
        </div>
        <details className="report-example"><summary>Ví dụ: phí tháng 10 được đóng vào tháng 11 thì tính ở đâu?</summary><p>Căn A101 đóng 300.000 đồng phí tháng 10 vào ngày 05/11.</p><div className="report-example-grid"><div><strong>Tiến độ thu theo kỳ phí → tháng 10</strong><span>Đã thu cho kỳ tháng 10 tăng 300.000 đồng; còn thiếu giảm tương ứng.</span></div><div><strong>Tiền thực nhận → tháng 11</strong><span>Tiền thực nhận tháng 11 tăng 300.000 đồng.</span></div></div><p>Cùng một khoản tiền được xem theo hai cách. Không cộng tổng của hai báo cáo với nhau.</p></details>

        <section className="report-context" aria-label="Phạm vi báo cáo">
            <div className="report-context-copy"><span className="report-scope-tag">{received ? 'THEO NGÀY NHẬN TIỀN' : 'THEO KỲ CỦA KHOẢN PHÍ'}</span><h3>{mode.title} · {rangeLabel}</h3><p>{received ? 'Chỉ lấy tiền có ngày nhận trong thời gian đã chọn, dù khoản phí thuộc kỳ nào. Báo cáo này không xác định số còn nợ.' : 'Chỉ lấy các khoản thuộc kỳ phí đã chọn. Số đã thu và còn thiếu cập nhật đến hiện tại, kể cả tiền nhận sau kỳ đó.'}</p></div>
            <div className="workspace-filters report-filters">
                <SelectField label={received ? 'Khoảng nhận tiền' : 'Kỳ phí cần xem'} value={filters.granularity} onChange={v => update('granularity', v)} all={null} options={[{ id: 'MONTH', label: 'Tháng' }, { id: 'QUARTER', label: 'Quý' }, { id: 'YEAR', label: 'Năm' }]} />
                <label className="workspace-field"><span>Năm</span><input type="number" min="1900" max="9998" value={filters.year} onChange={e => update('year', e.target.value)} /></label>
                {filters.granularity === 'MONTH' && <SelectField label="Tháng" value={filters.month} onChange={v => update('month', v)} all={null} options={Array.from({ length: 12 }, (_, i) => ({ id: i + 1, label: `Tháng ${i + 1}` }))} />}
                {filters.granularity === 'QUARTER' && <SelectField label="Quý" value={filters.quarter} onChange={v => update('quarter', v)} all={null} options={Array.from({ length: 4 }, (_, i) => ({ id: i + 1, label: `Quý ${i + 1}` }))} />}
            </div>
        </section>
        <Feedback error={report.error} retry={report.reload} />
        <div className="stats-grid">{cards.map(card => <section className={`stat-card ${card.tone ? `stat-${card.tone}` : ''}`} key={card.label}><span className="stat-title">{card.label}</span><strong className="stat-value">{report.loading ? 'Đang tải…' : totals ? formatCurrency(card.key ? totals[card.key] : card.value) : '—'}</strong><span className="stat-subtitle">{card.hint}</span></section>)}</div>

        {report.loading ? <div className="state-box">Đang tổng hợp số liệu…</div> : report.data && <>
            {Number(totals.unclassified) > 0 && <div className="report-note">Có {formatCurrency(totals.unclassified)} đã nhận nhưng chưa xác định tính chất phí; đã nằm trong tổng tiền nhận và chưa đưa vào công nợ.</div>}
            <div className="report-section-heading"><h3>{received ? 'Tiền đã nhận phân bổ vào đâu?' : 'Tiến độ thu các khoản phí bắt buộc'}</h3><p>{received ? 'So sánh số tiền thực nhận giữa các nhóm; tỷ trọng tính trên tổng tiền nhận trong thời gian đã chọn.' : 'Đã thu + còn thiếu = phải thu. Chỉ tính phí bắt buộc; đóng góp tự nguyện được trình bày riêng.'}</p></div>
            <div className={`workspace-charts ${received ? 'report-cash-charts' : ''}`}>
                <CollectionChart title={received ? 'Cơ cấu tiền thực nhận' : 'Tỷ lệ hoàn thành thu phí bắt buộc'} caption={received ? 'Tỷ trọng tiền phí bắt buộc và đóng góp trong tổng tiền nhận' : `Các khoản thuộc ${rangeLabel.toLowerCase()} · lũy kế đến hiện tại`} segments={received ? [{ label: 'Phí bắt buộc', amount: totals.collected, color: '#059669' }, { label: 'Đóng góp tự nguyện', amount: totals.contributions, color: '#1683eb' }, ...(Number(totals.unclassified) > 0 ? [{ label: 'Chưa phân loại', amount: totals.unclassified, color: '#94a3b8' }] : [])] : dueSegments(totals)} />
                {received ? <section className="chart-card report-cash-breakdown"><h3>Tiền thực nhận theo nhóm phí</h3><p className="muted-text">Tổng tiền nhận: <strong>{formatCurrency(totalReceived)}</strong> · các nhóm dưới đây đã nằm trong tổng.</p><div className="report-money-rows">{groups.map(group => {
                    const amount = actualAmount(group)
                    const share = totalReceived > 0 ? amount / totalReceived * 100 : 0
                    return <div className="report-money-row" key={group.id}><div className="report-money-label"><span>{group.label}</span><strong>{formatCurrency(amount)}</strong></div><div className="report-money-track" role="img" aria-label={`${group.label}: ${formatCurrency(amount)}, ${share.toFixed(1)}% tổng tiền nhận`}><span style={{ width: `${Math.min(share, 100)}%` }} /></div><small>{share.toFixed(1)}% tổng tiền nhận{group.id === 'CONTRIBUTION' ? ` · ${group.participants} căn hộ đã đóng góp` : ''}</small></div>
                })}</div>{totalReceived === 0 && <p className="report-note">Chưa ghi nhận tiền trong thời gian này. Điều này không có nghĩa là các căn hộ đã hết nợ.</p>}</section> : groups.map(group => group.id === 'CONTRIBUTION' ? <section className="contribution-chart" key={group.id}><CollectionChart title="Đóng góp tự nguyện · thống kê riêng" unit="count" caption="Mức độ tham gia các khoản đóng góp thuộc kỳ; chưa tham gia không có nghĩa là nợ" segments={[{ label: 'Đã tham gia', amount: group.participants, color: '#1683eb' }, { label: 'Chưa ghi nhận', amount: Math.max(group.invited - group.participants, 0), color: '#cbd5e1' }]} /><div className="contribution-total">Đã nhận cho kỳ: <strong>{formatCurrency(group.contributions)}</strong></div></section> : <CollectionChart key={group.id} title={group.label} caption="Phí bắt buộc thuộc kỳ · đã thu đến hiện tại / còn thiếu" segments={dueSegments(group)} />)}
                <CollectionChart title="Tiền nhận theo phương thức" caption={received ? 'Tiền nhận trong thời gian đã chọn, gồm cả đóng góp' : 'Tiền đã nhận cho các khoản thuộc kỳ, gồm cả đóng góp'} segments={report.data.methods.filter(m => m.label !== 'Chưa xác định' || Number(m.amount) > 0).map((m, i) => ({ ...m, color: ['#1683eb', '#10b8a6', '#94a3b8'][i] }))} />
            </div>
        </>}
    </div>
}
