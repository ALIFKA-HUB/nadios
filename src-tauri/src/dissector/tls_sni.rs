#[inline]
fn read_u16(buf: &[u8], offset: usize) -> Option<usize> {
    let slice = buf.get(offset..offset + 2)?;
    Some(u16::from_be_bytes([slice[0], slice[1]]) as usize)
}

#[inline]
fn is_valid_sni_host(raw: &[u8]) -> bool {
    !raw.is_empty()
        && raw.len() <= 253
        && raw
            .iter()
            .all(|&b| b.is_ascii_alphanumeric() || b == b'-' || b == b'.' || b == b'_')
}

/// Safely extracts the RFC 6066 Server Name Indication (SNI) hostname from a TLS ClientHello payload.
pub fn extract_tls_sni(payload: &[u8]) -> Option<String> {
    // TLS record header (5 bytes): 0x16 Handshake, major 0x03, minor 0x00..0x04
    let content_type = *payload.first()?;
    let ver_major = *payload.get(1)?;
    let ver_minor = *payload.get(2)?;
    if content_type != 0x16 || ver_major != 0x03 || ver_minor > 0x04 {
        return None;
    }

    let record_len = read_u16(payload, 3)?;
    let record_end = 5_usize.checked_add(record_len)?.min(payload.len());
    let hs = payload.get(5..record_end)?;

    // Handshake header (4 bytes): 0x01 ClientHello + 24-bit length
    if *hs.first()? != 0x01 || hs.len() < 4 + 34 {
        return None;
    }
    let hs_len = ((*hs.get(1)? as usize) << 16)
        | ((*hs.get(2)? as usize) << 8)
        | (*hs.get(3)? as usize);
    let hello_end = 4_usize.checked_add(hs_len)?.min(hs.len());
    let hello = hs.get(4..hello_end)?;

    // Skip client_version (2) + random (32) = 34 bytes
    let mut cursor = 34;

    // Session ID
    let session_id_len = *hello.get(cursor)? as usize;
    cursor = cursor.checked_add(1)?.checked_add(session_id_len)?;

    // Cipher suites
    let cipher_len = read_u16(hello, cursor)?;
    cursor = cursor.checked_add(2)?.checked_add(cipher_len)?;

    // Compression methods
    let comp_len = *hello.get(cursor)? as usize;
    cursor = cursor.checked_add(1)?.checked_add(comp_len)?;

    // Extensions total length
    if cursor + 2 > hello.len() {
        return None;
    }
    let ext_total_len = read_u16(hello, cursor)?;
    cursor += 2;
    let ext_end = cursor.checked_add(ext_total_len)?.min(hello.len());

    while cursor + 4 <= ext_end {
        let ext_type = read_u16(hello, cursor)?;
        let ext_len = read_u16(hello, cursor + 2)?;
        cursor += 4;
        let next_cursor = cursor.checked_add(ext_len)?;
        let ext_data = hello.get(cursor..next_cursor)?;

        if ext_type == 0x0000 {
            let list_len = read_u16(ext_data, 0)?;
            let list = ext_data.get(2..2 + list_len)?;
            let mut list_pos = 0;
            while list_pos + 3 <= list.len() {
                let name_type = *list.get(list_pos)?;
                let name_len = read_u16(list, list_pos + 1)?;
                list_pos += 3;
                let name_end = list_pos.checked_add(name_len)?;
                let name_bytes = list.get(list_pos..name_end)?;
                if name_type == 0x00 && is_valid_sni_host(name_bytes) {
                    return std::str::from_utf8(name_bytes)
                        .ok()
                        .map(|s| s.to_ascii_lowercase());
                }
                list_pos = name_end;
            }
        }
        cursor = next_cursor;
    }

    None
}
