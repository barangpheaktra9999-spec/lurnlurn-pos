// Builds a KHQR / EMV-QR text payload for a Bakong account.
// NOTE: scan-test it with a real banking app before using it with customers.

const tlv = (id, value) => id + String(value.length).padStart(2, '0') + value

// CRC16-CCITT (poly 0x1021, init 0xFFFF) - the checksum EMV QR uses.
export function crc16(text) {
  let crc = 0xffff
  for (const ch of new TextEncoder().encode(text)) {
    crc ^= ch << 8
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

// currency: 'USD' (amount like "1.50") or 'KHR' (whole riel like "12300")
export function buildKhqr({ bakongId, merchantName, city, currency, amount, now = Date.now() }) {
  const body =
    tlv('00', '01') +
    tlv('01', '12') + // 12 = dynamic QR (has an amount)
    tlv('29', tlv('00', bakongId)) +
    tlv('52', '5999') +
    tlv('53', currency === 'KHR' ? '116' : '840') +
    tlv('54', amount) +
    tlv('58', 'KH') +
    tlv('59', merchantName.slice(0, 25)) +
    tlv('60', (city || 'Phnom Penh').slice(0, 15)) +
    tlv('99', tlv('00', String(now)) + tlv('01', String(now + 10 * 60 * 1000))) +
    '6304'
  return body + crc16(body)
}
