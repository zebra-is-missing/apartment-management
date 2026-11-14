export default function PaymentIdInput({ id, value, onChange, options = [], disabled = false, placeholder }) {
    return (
        <>
            {options.length > 0 && (
                <select
                    aria-label="Chọn nhanh dữ liệu test"
                    value={options.some((option) => option.id === value) ? value : ''}
                    disabled={disabled}
                    onChange={(event) => onChange(event.target.value)}
                >
                    <option value="">Nhập mã khác…</option>
                    {options.map((option) => (
                        <option key={option.id} value={option.id}>{option.label}</option>
                    ))}
                </select>
            )}
            <input
                id={id}
                type="number"
                min="1"
                step="1"
                aria-label={placeholder}
                value={value}
                disabled={disabled}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                className="compact-input"
            />
        </>
    )
}
