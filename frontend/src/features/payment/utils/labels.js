export function readableLabel(value = '') {
    return String(value).replace(/^TEST-/i, '').replace(/\s*thử nghiệm/gi, '').replace(/thu thử/gi, 'thu').trim()
}

