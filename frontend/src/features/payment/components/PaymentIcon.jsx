const paths = {
    motorcycle:['M4 16a3 3 0 1 1 0-.1M20 16a3 3 0 1 1 0-.1M4 16l5-6h5l6 6M9 10l3 6H4M14 10l-1-5h3M7 7h4'],
    bicycle:['M5 16a4 4 0 1 1 0-.1M19 16a4 4 0 1 1 0-.1M5 16l5-9 5 9H5l4-7M14 4h3l2 12M8 5h4'],
    car:['M3 11l2-6h13l3 6v7H3zM3 11h18M6 14h2M16 14h2M5 18v3M19 18v3'],
    bolt:['M13 2L3 14h8l-1 8 11-13h-8z'],
    water:['M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11M9 14a3 3 0 0 0 3 3'],
    wifi:['M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8 16a6 6 0 0 1 8 0M12 20h.01'],
    clipboard:['M9 4H5v17h14V4h-4M9 2h6v5H9zM8 11h1M12 11h4M8 15h1M12 15h4'],
    cash:['M2 5h20v14H2zM6 9h.01M18 15h.01M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0'],
    bank:['M2 9l10-6 10 6H2M4 21h16M6 10v8M12 10v8M18 10v8M3 18h18'],
    gauge:['M3 17a9 9 0 1 1 18 0M12 14l5-5M5 17h2M17 17h2'],
    pie:['M12 3v9h9M9 3a9 9 0 1 0 12 12'],
    grid: ['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
    users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.87','M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
    search: ['M21 21l-6-6','M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0'],
    heart: ['M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8'],
    settings: ['M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z'],
    eye: ['M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12','M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0'],
    bell: ['M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4'],
    building: ['M4 21V7h10v14M14 11h6v10M2 21h20M7 10h4M7 14h4M7 18h4M17 14h1M17 18h1M7 7V3h7v4'],
    wallet: ['M20 8V5H5a2 2 0 0 1 0-4h13v4M4 5v15a2 2 0 0 0 2 2h14V8H4M16 12h6v6h-6zM18 15h1'],
    history: ['M3 10a9 9 0 1 1 0 5M3 4v6h6M12 7v5l3 2'],
    chart: ['M4 3v18h18M8 16v-5M13 16V6M18 16v-8'],
    debt: ['M6 3h12v18l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h3'],
    menu: ['M4 6h16M4 12h16M4 18h16'],
    chevron: ['m9 5 7 7-7 7'],
}

export default function PaymentIcon({ name, size = 20 }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{(paths[name] ?? paths.building).map(d => <path key={d} d={d} />)}</svg>
}
