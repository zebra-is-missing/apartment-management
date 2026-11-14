import { formatCurrency } from '../utils/formatters'

export default function CollectionChart({ title, segments, caption = 'Đã thu trên tổng số tiền phải thu', unit = 'money', centerValue = null, centerLabel = null }) {
    const total = segments.reduce((sum, segment) => sum + Number(segment.amount), 0)
    const circles = segments.map((segment, index) => ({
        ...segment,
        percent: total ? Number(segment.amount) / total : 0,
        offset: total ? segments.slice(0, index).reduce((sum, item) => sum + Number(item.amount), 0) / total : 0,
    }))
    const percentage = total ? (Number(segments[0]?.amount ?? 0) / total * 100) : 0
    return <section className="chart-card workspace-chart"><h3>{title}</h3><p className="muted-text">{caption}</p>
        <div className="donut-wrapper"><svg viewBox="0 0 160 160" width="160" height="160" role="img" aria-label={`${title}: ${total ? `${percentage.toFixed(1)}% ${segments[0].label.toLowerCase()}` : 'Chưa có dữ liệu'}`}>
            <circle cx="80" cy="80" r="58" fill="none" stroke="#e8edf4" strokeWidth="18" />
            {circles.filter(segment => segment.percent > 0).map(segment => <circle key={segment.label} cx="80" cy="80" r="58" fill="none" stroke={segment.color} strokeWidth="18" pathLength="100" strokeDasharray={`${segment.percent * 100} ${100 - segment.percent * 100}`} strokeDashoffset={-segment.offset * 100} transform="rotate(-90 80 80)" className="donut-arc"><title>{`${segment.label}: ${unit === 'count' ? `${segment.amount} căn hộ` : formatCurrency(segment.amount)} · ${(segment.percent * 100).toFixed(1)}%`}</title></circle>)}
            <text x="80" y="78" textAnchor="middle" fontSize={centerValue ? (String(centerValue).length > 12 ? 12 : 18) : 25} fontWeight="750" fill="#12233e">{centerValue ?? (total ? `${percentage.toFixed(1)}%` : '—')}</text><text x="80" y="100" textAnchor="middle" fontSize="11" fill="#64748b">{centerLabel ?? (total ? segments[0].label : 'Chưa có dữ liệu')}</text>
        </svg><div className="chart-legend">{segments.map(segment => <div className="legend-item motion-tip-anchor" tabIndex={0} key={segment.label}><span className="legend-dot" style={{ background: segment.color }} /><div><div className="legend-label">{segment.label} · {total ? (Number(segment.amount) / total * 100).toFixed(1) : '0'}%</div><strong>{unit === 'count' ? `${segment.amount} căn hộ` : formatCurrency(segment.amount)}</strong></div><span className="motion-tooltip" role="tooltip">{segment.label}: {unit === 'count' ? `${segment.amount} căn hộ` : formatCurrency(segment.amount)} · {total ? (Number(segment.amount) / total * 100).toFixed(1) : '0'}%</span></div>)}</div></div>
    </section>
}
