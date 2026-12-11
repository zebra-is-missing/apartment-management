// Minimal OOXML workbook: inline strings (never formulas), numeric money cells,
// UTF-8 ZIP records. No runtime dependency or external service.
const encoder = new TextEncoder()
const xml = value => String(value ?? '')
    .replace(/[^\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, character => ['\t', '\n', '\r'].includes(character) ? character : '')
    .replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character])
function columnName(index) {
    let result = ''
    for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) result = String.fromCharCode(65 + (n - 1) % 26) + result
    return result
}
function crc32(bytes) {
    let crc = 0xffffffff
    for (const byte of bytes) { crc ^= byte; for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0) }
    return (crc ^ 0xffffffff) >>> 0
}
function header(length, fields) {
    const bytes = new Uint8Array(length), view = new DataView(bytes.buffer)
    for (const [offset, value, size] of fields) size === 4 ? view.setUint32(offset, value, true) : view.setUint16(offset, value, true)
    return bytes
}
function concat(parts) {
    const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
    let offset = 0
    for (const part of parts) { result.set(part, offset); offset += part.length }
    return result
}
function zip(files) {
    const local = [], central = []; let offset = 0
    for (const [path, content] of Object.entries(files)) {
        const name = encoder.encode(path), body = encoder.encode(content), crc = crc32(body)
        const start = header(30, [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x800, 2], [14, crc, 4], [18, body.length, 4], [22, body.length, 4], [26, name.length, 2]])
        local.push(start, name, body)
        central.push(header(46, [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x800, 2], [16, crc, 4], [20, body.length, 4], [24, body.length, 4], [28, name.length, 2], [42, offset, 4]]), name)
        offset += start.length + name.length + body.length
    }
    const directory = concat(central), count = Object.keys(files).length
    return concat([...local, directory, header(22, [[0, 0x06054b50, 4], [8, count, 2], [10, count, 2], [12, directory.length, 4], [16, offset, 4]])])
}
function worksheetXml({ title, subtitle = '', columns, rows }) {
    const data = [[title], [subtitle], [], columns.map(column => column.label), ...rows.map(row => columns.map(column => row[column.key]))]
    const sheetRows = data.map((row, r) => `<row r="${r + 1}">${row.map((value, c) => {
        const ref = `${columnName(c)}${r + 1}`
        if (r >= 4 && columns[c]?.type === 'money' && value !== '' && value !== null && value !== undefined && Number.isFinite(Number(value))) return `<c r="${ref}" s="2"><v>${Number(value)}</v></c>`
        if (typeof value === 'number' && Number.isFinite(value)) return `<c r="${ref}"><v>${value}</v></c>`
        const style = r === 3 ? ' s="1"' : r >= 4 && columns[c]?.wrap ? ' s="3"' : ''
        return `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${xml(value)}</t></is></c>`
    }).join('')}</row>`).join('')
    return `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${columns.map(({ width = 24 }, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join('')}</cols><sheetData>${sheetRows}</sheetData><autoFilter ref="A4:${columnName(columns.length - 1)}${Math.max(data.length, 4)}"/></worksheet>`
}

export function workbookBytes(specification) {
    const sheets = specification.sheets ?? [{ ...specification, name: 'Bao cao thu phi' }]
    const sheetIds = sheets.map((_, index) => index + 1)
    const sheetRelationships = sheetIds.map(id => `<Relationship Id="rId${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${id}.xml"/>`).join('')
    const sheetPartTypes = sheetIds.map(id => `<Override PartName="/xl/worksheets/sheet${id}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')
    const sheetsList = sheets.map(({ name }, index) => `<sheet name="${xml(name)}" sheetId="${sheetIds[index]}" r:id="rId${sheetIds[index]}"/>`).join('')
    const files = {
        '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheetPartTypes}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
        '_rels/.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
        'xl/workbook.xml': `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${sheetsList}</sheets></workbook>`,
        'xl/_rels/workbook.xml.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheetRelationships}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
        'xl/styles.xml': '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF10213B"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
    }
    sheets.forEach((sheet, index) => { files[`xl/worksheets/sheet${sheetIds[index]}.xml`] = worksheetXml(sheet) })
    return zip(files)
}
export function downloadWorkbook(filename, specification) {
    const url = URL.createObjectURL(new Blob([workbookBytes(specification)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
    const link = document.createElement('a'); link.href = url; link.download = filename; link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}
