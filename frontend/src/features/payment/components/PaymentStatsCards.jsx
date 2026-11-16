import { formatCurrency } from '../utils/formatters'

export default function PaymentStatsCards({ stats, loading }) {
    const cards = [
        {
            title: 'Tổng số tiền phải thu',
            value: stats?.totalAmountDue ?? 0,
            accent: 'stat-blue',
            subtitle: 'Tổng nghĩa vụ phí toàn hệ thống',
        },
        {
            title: 'Tổng số tiền đã thu',
            value: stats?.totalCollected ?? 0,
            accent: 'stat-green',
            subtitle: 'Các khoản đã hoàn tất thanh toán',
        },
        {
            title: 'Tổng số tiền còn thiếu',
            value: stats?.totalOutstanding ?? 0,
            accent: 'stat-amber',
            subtitle: 'Các khoản chưa thanh toán (UNPAID)',
        },
    ]

    return (
        <div className="stats-grid">
            {cards.map((card) => (
                <div key={card.title} className={`stat-card ${card.accent}`}>
                    <span className="stat-title">{card.title}</span>
                    <strong className="stat-value">
                        {loading ? 'Đang tải...' : formatCurrency(card.value)}
                    </strong>
                    <span className="stat-subtitle">{card.subtitle}</span>
                </div>
            ))}
        </div>
    )
}
