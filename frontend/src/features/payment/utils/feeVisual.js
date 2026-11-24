// Presentation only. Fee policies and money calculations must never use these name matches.
const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase()
const groups = {
 SERVICE:{icon:'building',tone:'purple',color:'#5145e8'}, MANAGEMENT:{icon:'clipboard',tone:'blue',color:'#10b98a'},
 CONTRIBUTION:{icon:'heart',tone:'amber',color:'#a2aab9'}, PARKING:{icon:'car',tone:'slate',color:'#f59e0b'},
 ELECTRICITY:{icon:'bolt',tone:'amber',color:'#0ea5e9'}, WATER:{icon:'water',tone:'blue',color:'#9867ed'},
 INTERNET:{icon:'wifi',tone:'green',color:'#b4a4f5'}, OTHER:{icon:'debt',tone:'slate',color:'#94a3b8'},
}
export function getFeeVisual(group, name = '') {
 const text=normalize(name)
 if(group==='PARKING'||/gui xe|do xe|parking|xe may|o to/.test(text)) {
  if(/xe may|moto|motor|scooter/.test(text))return {...groups.PARKING,icon:'motorcycle'}
  if(/xe dap|bicycle/.test(text))return {...groups.PARKING,icon:'bicycle'}
  return groups.PARKING
 }
 if(groups[group])return groups[group]
 if(/internet|mang|wifi/.test(text))return groups.INTERNET
 if(/dien/.test(text))return groups.ELECTRICITY
 if(/nuoc/.test(text))return groups.WATER
 if(/dich vu/.test(text))return groups.SERVICE
 if(/quan ly/.test(text))return groups.MANAGEMENT
 if(/quy|dong gop|tu thien/.test(text))return groups.CONTRIBUTION
 return groups.OTHER
}
