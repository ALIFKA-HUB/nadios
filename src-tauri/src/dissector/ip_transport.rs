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
