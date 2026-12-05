use std::net::Ipv4Addr;

const MAX_COMPRESSION_JUMPS: usize = 8;
const MAX_QNAME_LEN: usize = 253;

/// Validates an ASCII domain label character (`a-z`, `A-Z`, `0-9`, `-`, `_`).
#[inline]
fn is_valid_label_char(b: u8) -> bool {
    b.is_ascii_alphanumeric() || b == b'-' || b == b'_'
}

/// Decodes an RFC 1035 domain name starting at `offset` with a strict pointer jump cap.
/// Returns `(domain, next_offset_after_question_name)`.
pub fn decode_dns_name(payload: &[u8], start: usize) -> Option<(String, usize)> {
    let mut labels: Vec<String> = Vec::new();
    let mut total_len: usize = 0;
    let mut cursor = start;
    let mut end_offset = None;
    let mut jumps = 0;

    loop {
        let len_byte = *payload.get(cursor)?;
        if len_byte == 0 {
            if end_offset.is_none() {
                end_offset = Some(cursor + 1);
            }
            break;
        }
        // RFC 1035 compression pointer: top two bits are 11 (0xC0)
        if (len_byte & 0xC0) == 0xC0 {
            let low_byte = *payload.get(cursor + 1)?;
            let ptr = (((len_byte & 0x3F) as usize) << 8) | (low_byte as usize);
            if ptr >= payload.len() || ptr == cursor {
                return None;
            }
            if end_offset.is_none() {
                end_offset = Some(cursor + 2);
            }
            jumps += 1;
            if jumps > MAX_COMPRESSION_JUMPS {
                return None;
            }
            cursor = ptr;
            continue;
        }
        // Reject reserved/extended label types (01 or 10)
        if (len_byte & 0xC0) != 0 {
            return None;
        }

        let label_len = len_byte as usize;
        if label_len > 63 {
            return None;
        }
        let label_start = cursor + 1;
        let label_end = label_start.checked_add(label_len)?;
        let raw_label = payload.get(label_start..label_end)?;
        if !raw_label.iter().copied().all(is_valid_label_char) {
            return None;
        }
        total_len = total_len.saturating_add(label_len + usize::from(!labels.is_empty()));
        if total_len > MAX_QNAME_LEN {
            return None;
        }
        let s = std::str::from_utf8(raw_label).ok()?.to_ascii_lowercase();
        labels.push(s);
        cursor = label_end;
    }

    if labels.is_empty() {
        return None;
    }
    Some((labels.join("."), end_offset?))
}

/// Extracts the primary DNS query QNAME from a raw UDP/TCP DNS payload.
pub fn extract_dns_qname(payload: &[u8]) -> Option<String> {
    if payload.len() < 12 {
        return None;
    }
    let flags = u16::from_be_bytes([*payload.get(2)?, *payload.get(3)?]);
    let qdcount = u16::from_be_bytes([*payload.get(4)?, *payload.get(5)?]);
    // Standard query (QR == 0, opcode == 0) with at least one question
    if (flags & 0xF800) != 0 || qdcount == 0 {
        return None;
    }
    let (domain, qname_end) = decode_dns_name(payload, 12)?;
    // Ensure QTYPE + QCLASS (4 bytes) exist
    payload.get(qname_end..qname_end + 4)?;
    Some(domain)
}

/// Extracts QNAME and any IPv4 `A` record answers from a DNS response (`QR == 1`).
pub fn extract_dns_ipv4_answers(payload: &[u8]) -> Option<(String, Vec<Ipv4Addr>)> {
    if payload.len() < 12 {
        return None;
    }
    let flags = u16::from_be_bytes([*payload.get(2)?, *payload.get(3)?]);
    let qdcount = u16::from_be_bytes([*payload.get(4)?, *payload.get(5)?]);
    let ancount = u16::from_be_bytes([*payload.get(6)?, *payload.get(7)?]);
    if (flags & 0x8000) == 0 || qdcount == 0 || ancount == 0 {
        return None;
    }

    let (qname, mut cursor) = decode_dns_name(payload, 12)?;
    cursor = cursor.checked_add(4)?; // QTYPE + QCLASS

    // Skip any additional questions beyond the first
    for _ in 1..qdcount {
        let (_, next_c) = decode_dns_name(payload, cursor)?;
        cursor = next_c.checked_add(4)?;
    }

    let mut ips = Vec::new();
    for _ in 0..ancount.min(16) {
        let (_, next_c) = decode_dns_name(payload, cursor)?;
        let header = payload.get(next_c..next_c + 10)?;
        let rtype = u16::from_be_bytes([header[0], header[1]]);
        let rclass = u16::from_be_bytes([header[2], header[3]]);
        let rdlength = u16::from_be_bytes([header[8], header[9]]) as usize;
        let rdata_start = next_c + 10;
        let rdata_end = rdata_start.checked_add(rdlength)?;
        let rdata = payload.get(rdata_start..rdata_end)?;
        if rtype == 1 && rclass == 1 && rdlength == 4 {
            ips.push(Ipv4Addr::new(rdata[0], rdata[1], rdata[2], rdata[3]));
        }
        cursor = rdata_end;
    }

    Some((qname, ips))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn extracts_dns_query_domain_and_rejects_self_pointer_loops() {
        let query = [
            0x12, 0x34, 0x01, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
            0x07, b'd', b'i', b's', b'c', b'o', b'r', b'd', 0x02, b'g', b'g', 0x00,
            0x00, 0x01, 0x00, 0x01,
        ];
        assert_eq!(extract_dns_qname(&query).as_deref(), Some("discord.gg"));

        let malicious_loop = [
            0x12, 0x34, 0x01, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
            0xC0, 0x0C,
        ];
        assert_eq!(extract_dns_qname(&malicious_loop), None);

        // Two-node mutual pointer cycle: 0x0C -> 0x0E, 0x0E -> 0x0C
        let two_node_cycle = [
            0x12, 0x34, 0x01, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
            0xC0, 0x0E, 0xC0, 0x0C, 0x00, 0x01, 0x00, 0x01,
        ];
        assert_eq!(extract_dns_qname(&two_node_cycle), None);
    }

    #[test]
    fn extracts_compressed_a_record_answers_safely() {
        let response = [
            0x12, 0x34, 0x81, 0x80, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00,
            0x03, b'a', b'p', b'i', 0x06, b'g', b'i', b't', b'h', b'u', b'b', 0x03, b'c', b'o', b'm', 0x00,
            0x00, 0x01, 0x00, 0x01,
            // Answer: pointer to offset 12 (0xC00C), type A, class IN, ttl, rdlen 4, IP 140.82.121.6
            0xC0, 0x0C, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x00, 0x3C, 0x00, 0x04,
            140, 82, 121, 6,
        ];
        let (qname, ips) = extract_dns_ipv4_answers(&response).expect("valid dns answer");
        assert_eq!(qname, "api.github.com");
        assert_eq!(ips, vec![Ipv4Addr::new(140, 82, 121, 6)]);
        assert!(extract_dns_qname(&[]).is_none());
    }
}

