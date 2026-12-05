use std::net::{IpAddr, Ipv4Addr, Ipv6Addr};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TransportProto {
    Tcp,
    Udp,
    Other(u8),
}

/// Zero-copy view of a parsed IPv4/IPv6 + TCP/UDP packet.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ParsedPacket<'a> {
    pub src_ip: IpAddr,
    pub dst_ip: IpAddr,
    pub proto: TransportProto,
    pub src_port: u16,
    pub dst_port: u16,
    pub total_len: usize,
    pub payload: &'a [u8],
}

/// Parses an IPv4 packet and its inner TCP/UDP header using checked slice bounds only.
pub fn parse_ipv4_packet(raw: &[u8]) -> Option<ParsedPacket<'_>> {
    let b0 = *raw.first()?;
    if (b0 >> 4) != 4 {
        return None;
    }
    let ihl = ((b0 & 0x0F) as usize) * 4;
    if ihl < 20 || raw.len() < ihl {
        return None;
    }
    let total_bytes = raw.get(2..4)?;
    let declared_len = u16::from_be_bytes([total_bytes[0], total_bytes[1]]) as usize;
    let total_len = if declared_len >= ihl && declared_len <= raw.len() {
        declared_len
    } else {
        raw.len()
    };

    let proto_num = *raw.get(9)?;
    let src_bytes = raw.get(12..16)?;
    let dst_bytes = raw.get(16..20)?;
    let src_ip = IpAddr::V4(Ipv4Addr::new(
        src_bytes[0],
        src_bytes[1],
        src_bytes[2],
        src_bytes[3],
    ));
    let dst_ip = IpAddr::V4(Ipv4Addr::new(
        dst_bytes[0],
        dst_bytes[1],
        dst_bytes[2],
        dst_bytes[3],
    ));

    let transport = raw.get(ihl..total_len)?;
    parse_transport_segment(src_ip, dst_ip, proto_num, total_len, transport)
}

/// Parses an IPv6 packet and its inner TCP/UDP header using checked slice bounds only.
pub fn parse_ipv6_packet(raw: &[u8]) -> Option<ParsedPacket<'_>> {
    let b0 = *raw.first()?;
    if (b0 >> 4) != 6 || raw.len() < 40 {
        return None;
    }
    let plen_bytes = raw.get(4..6)?;
    let payload_len = u16::from_be_bytes([plen_bytes[0], plen_bytes[1]]) as usize;
    let next_header = *raw.get(6)?;
    let src_bytes: [u8; 16] = raw.get(8..24)?.try_into().ok()?;
    let dst_bytes: [u8; 16] = raw.get(24..40)?.try_into().ok()?;
    let total_end = 40_usize.checked_add(payload_len)?.min(raw.len());
    let transport = raw.get(40..total_end)?;

    parse_transport_segment(
        IpAddr::V6(Ipv6Addr::from(src_bytes)),
        IpAddr::V6(Ipv6Addr::from(dst_bytes)),
        next_header,
        total_end,
        transport,
    )
}

/// Parses either IPv4 or IPv6 packet based on the version nibble.
pub fn parse_ip_packet(raw: &[u8]) -> Option<ParsedPacket<'_>> {
    let b0 = *raw.first()?;
    match b0 >> 4 {
        4 => parse_ipv4_packet(raw),
        6 => parse_ipv6_packet(raw),
        _ => None,
    }
}

fn parse_transport_segment<'a>(
    src_ip: IpAddr,
    dst_ip: IpAddr,
    proto_num: u8,
    total_len: usize,
    transport: &'a [u8],
) -> Option<ParsedPacket<'a>> {
    match proto_num {
        6 => {
            if transport.len() < 20 {
                return None;
            }
            let sp = transport.get(0..2)?;
            let dp = transport.get(2..4)?;
            let data_off_byte = *transport.get(12)?;
            let tcp_hdr_len = ((data_off_byte >> 4) as usize) * 4;
            if tcp_hdr_len < 20 || transport.len() < tcp_hdr_len {
                return None;
            }
            Some(ParsedPacket {
                src_ip,
                dst_ip,
                proto: TransportProto::Tcp,
                src_port: u16::from_be_bytes([sp[0], sp[1]]),
                dst_port: u16::from_be_bytes([dp[0], dp[1]]),
                total_len,
                payload: transport.get(tcp_hdr_len..)?,
            })
        }
        17 => {
            if transport.len() < 8 {
                return None;
            }
            let sp = transport.get(0..2)?;
            let dp = transport.get(2..4)?;
            let udp_len_bytes = transport.get(4..6)?;
            let udp_len = u16::from_be_bytes([udp_len_bytes[0], udp_len_bytes[1]]) as usize;
            let end = if udp_len >= 8 && udp_len <= transport.len() {
                udp_len
            } else {
                transport.len()
            };
            Some(ParsedPacket {
                src_ip,
                dst_ip,
                proto: TransportProto::Udp,
                src_port: u16::from_be_bytes([sp[0], sp[1]]),
                dst_port: u16::from_be_bytes([dp[0], dp[1]]),
                total_len,
                payload: transport.get(8..end)?,
            })
        }
        other => Some(ParsedPacket {
            src_ip,
            dst_ip,
            proto: TransportProto::Other(other),
            src_port: 0,
            dst_port: 0,
            total_len,
            payload: transport,
        }),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_ipv4_tcp_with_options_zero_copy() {
        let pkt = [
            0x46, 0x00, 0x00, 0x33, 0x00, 0x01, 0x00, 0x00, 64, 6, 0, 0,
            192, 168, 1, 10, 162, 159, 130, 232, 0x01, 0x01, 0x01, 0x01,
            0xD4, 0x31, 0x01, 0xBB, 0, 0, 0, 1, 0, 0, 0, 2, 0x60, 0x02, 0xFA, 0xF0,
            0, 0, 0, 0, 0x02, 0x04, 0x05, 0xB4, b'H', b'i', b'!',
        ];
        let parsed = parse_ip_packet(&pkt).expect("valid ipv4+tcp");
        assert_eq!(parsed.src_ip, IpAddr::V4(Ipv4Addr::new(192, 168, 1, 10)));
        assert_eq!(parsed.dst_ip, IpAddr::V4(Ipv4Addr::new(162, 159, 130, 232)));
        assert_eq!(parsed.proto, TransportProto::Tcp);
        assert_eq!(parsed.src_port, 54321);
        assert_eq!(parsed.dst_port, 443);
        assert_eq!(parsed.total_len, 51);
        assert_eq!(parsed.payload, b"Hi!");
    }

    #[test]
    fn parses_ipv4_udp_and_ipv6_udp_headers() {
        let mut v4_udp = vec![0u8; 32];
        v4_udp[0] = 0x45;
        v4_udp[2..4].copy_from_slice(&32u16.to_be_bytes());
        v4_udp[9] = 17;
        v4_udp[12..16].copy_from_slice(&[10, 0, 0, 2]);
        v4_udp[16..20].copy_from_slice(&[1, 1, 1, 1]);
        v4_udp[20..22].copy_from_slice(&51234u16.to_be_bytes());
        v4_udp[22..24].copy_from_slice(&53u16.to_be_bytes());
        v4_udp[24..26].copy_from_slice(&12u16.to_be_bytes());
        v4_udp[28..32].copy_from_slice(b"DNSQ");

        let parsed_v4 = parse_ipv4_packet(&v4_udp).expect("valid ipv4+udp");
        assert_eq!(parsed_v4.proto, TransportProto::Udp);
        assert_eq!(parsed_v4.src_port, 51234);
        assert_eq!(parsed_v4.dst_port, 53);
        assert_eq!(parsed_v4.payload, b"DNSQ");

        let mut v6_udp = vec![0u8; 52];
        v6_udp[0] = 0x60;
        v6_udp[4..6].copy_from_slice(&12u16.to_be_bytes());
        v6_udp[6] = 17;
        v6_udp[23] = 1;
        v6_udp[39] = 2;
        v6_udp[40..42].copy_from_slice(&44444u16.to_be_bytes());
        v6_udp[42..44].copy_from_slice(&443u16.to_be_bytes());
        v6_udp[44..46].copy_from_slice(&12u16.to_be_bytes());
        v6_udp[48..52].copy_from_slice(b"QUIC");

        let parsed_v6 = parse_ip_packet(&v6_udp).expect("valid ipv6+udp");
        assert_eq!(parsed_v6.proto, TransportProto::Udp);
        assert_eq!(parsed_v6.dst_port, 443);
        assert_eq!(parsed_v6.payload, b"QUIC");
    }

    #[test]
    fn rejects_truncated_or_invalid_headers_without_panic() {
        assert!(parse_ip_packet(&[]).is_none());
        assert!(parse_ipv4_packet(&[0x45; 19]).is_none());
        assert!(parse_ipv4_packet(&[0x42; 20]).is_none());
        assert!(parse_ipv4_packet(&[0x60; 24]).is_none());
        assert!(parse_ipv6_packet(&[0x60; 39]).is_none());

        let mut bad_tcp = vec![0u8; 28];
        bad_tcp[0] = 0x45;
        bad_tcp[2..4].copy_from_slice(&28u16.to_be_bytes());
        bad_tcp[9] = 6;
        assert!(parse_ipv4_packet(&bad_tcp).is_none());
    }
}

