use std::net::{IpAddr, Ipv4Addr, Ipv6Addr};
use windows_sys::Win32::Foundation::{ERROR_INSUFFICIENT_BUFFER, NO_ERROR};
use windows_sys::Win32::NetworkManagement::IpHelper::{
    GetExtendedTcpTable, GetExtendedUdpTable, MIB_TCP6ROW_OWNER_PID, MIB_TCP6TABLE_OWNER_PID,
    MIB_TCPROW_OWNER_PID, MIB_TCPTABLE_OWNER_PID, MIB_UDP6ROW_OWNER_PID, MIB_UDP6TABLE_OWNER_PID,
    MIB_UDPROW_OWNER_PID, MIB_UDPTABLE_OWNER_PID, TCP_TABLE_OWNER_PID_ALL, UDP_TABLE_OWNER_PID,
};
use windows_sys::Win32::Networking::WinSock::{AF_INET, AF_INET6};

/// Authoritative Windows kernel socket-to-PID mapping entry.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SocketEntry {
    pub is_tcp: bool,
    pub local_addr: IpAddr,
    pub local_port: u16,
    pub remote_addr: IpAddr,
    pub remote_port: u16,
    pub pid: u32,
    pub state: u32,
}

/// Reusable-buffer reader for Windows IPv4 and IPv6 TCP/UDP owner-PID tables.
pub struct SocketTableMapper {
    scratch: Vec<u8>,
}

impl Default for SocketTableMapper {
    fn default() -> Self {
        Self::new()
    }
}

impl SocketTableMapper {
    pub fn new() -> Self {
        Self {
            scratch: Vec::with_capacity(64 * 1024),
        }
    }

    /// Queries all active IPv4 and IPv6 TCP/UDP sockets mapped to owning PIDs.
    pub fn read_all(&mut self) -> Vec<SocketEntry> {
        let mut entries = Vec::with_capacity(256);
        self.read_tcp_v4(&mut entries);
        self.read_tcp_v6(&mut entries);
        self.read_udp_v4(&mut entries);
        self.read_udp_v6(&mut entries);
        entries
    }

    fn query_tcp(&mut self, af: u32) -> bool {
        let mut size: u32 = self.scratch.capacity().max(16 * 1024) as u32;
        for _ in 0..3 {
            self.scratch.resize(size as usize, 0);
            let status = unsafe {
                GetExtendedTcpTable(
                    self.scratch.as_mut_ptr().cast(),
                    &mut size,
                    0,
                    af,
                    TCP_TABLE_OWNER_PID_ALL,
                    0,
                )
            };
            if status == NO_ERROR {
                return true;
            }
            if status != ERROR_INSUFFICIENT_BUFFER {
                return false;
            }
        }
        false
    }

    fn query_udp(&mut self, af: u32) -> bool {
        let mut size: u32 = self.scratch.capacity().max(16 * 1024) as u32;
        for _ in 0..3 {
            self.scratch.resize(size as usize, 0);
            let status = unsafe {
                GetExtendedUdpTable(
                    self.scratch.as_mut_ptr().cast(),
                    &mut size,
                    0,
                    af,
                    UDP_TABLE_OWNER_PID,
                    0,
                )
            };
            if status == NO_ERROR {
                return true;
            }
            if status != ERROR_INSUFFICIENT_BUFFER {
                return false;
            }
        }
        false
    }

    fn read_tcp_v4(&mut self, out: &mut Vec<SocketEntry>) {
        if !self.query_tcp(AF_INET as u32) {
            return;
        }
        if self.scratch.len() < std::mem::size_of::<u32>() {
            return;
        }
        unsafe {
            let table = &*(self.scratch.as_ptr().cast::<MIB_TCPTABLE_OWNER_PID>());
            let count = table.dwNumEntries as usize;
            let header_size = std::mem::size_of::<u32>();
            let row_size = std::mem::size_of::<MIB_TCPROW_OWNER_PID>();
            if header_size + count.saturating_mul(row_size) > self.scratch.len() {
                return;
            }
            let rows = std::slice::from_raw_parts(table.table.as_ptr(), count);
            for row in rows {
                out.push(SocketEntry {
                    is_tcp: true,
                    local_addr: IpAddr::V4(Ipv4Addr::from(row.dwLocalAddr.to_ne_bytes())),
                    local_port: decode_win32_port(row.dwLocalPort),
                    remote_addr: IpAddr::V4(Ipv4Addr::from(row.dwRemoteAddr.to_ne_bytes())),
                    remote_port: decode_win32_port(row.dwRemotePort),
                    pid: row.dwOwningPid,
                    state: row.dwState,
                });
            }
        }
    }

    fn read_tcp_v6(&mut self, out: &mut Vec<SocketEntry>) {
        if !self.query_tcp(AF_INET6 as u32) {
            return;
        }
        if self.scratch.len() < std::mem::size_of::<u32>() {
            return;
        }
        unsafe {
            let table = &*(self.scratch.as_ptr().cast::<MIB_TCP6TABLE_OWNER_PID>());
            let count = table.dwNumEntries as usize;
            let header_size = std::mem::size_of::<u32>();
            let row_size = std::mem::size_of::<MIB_TCP6ROW_OWNER_PID>();
            if header_size + count.saturating_mul(row_size) > self.scratch.len() {
                return;
            }
            let rows = std::slice::from_raw_parts(table.table.as_ptr(), count);
            for row in rows {
                out.push(SocketEntry {
                    is_tcp: true,
                    local_addr: IpAddr::V6(Ipv6Addr::from(row.ucLocalAddr)),
                    local_port: decode_win32_port(row.dwLocalPort),
                    remote_addr: IpAddr::V6(Ipv6Addr::from(row.ucRemoteAddr)),
                    remote_port: decode_win32_port(row.dwRemotePort),
                    pid: row.dwOwningPid,
                    state: row.dwState,
                });
            }
        }
    }

    fn read_udp_v4(&mut self, out: &mut Vec<SocketEntry>) {
        if !self.query_udp(AF_INET as u32) {
            return;
        }
        if self.scratch.len() < std::mem::size_of::<u32>() {
            return;
        }
        unsafe {
            let table = &*(self.scratch.as_ptr().cast::<MIB_UDPTABLE_OWNER_PID>());
            let count = table.dwNumEntries as usize;
            let header_size = std::mem::size_of::<u32>();
            let row_size = std::mem::size_of::<MIB_UDPROW_OWNER_PID>();
            if header_size + count.saturating_mul(row_size) > self.scratch.len() {
                return;
            }
            let rows = std::slice::from_raw_parts(table.table.as_ptr(), count);
            for row in rows {
                out.push(SocketEntry {
                    is_tcp: false,
                    local_addr: IpAddr::V4(Ipv4Addr::from(row.dwLocalAddr.to_ne_bytes())),
                    local_port: decode_win32_port(row.dwLocalPort),
                    remote_addr: IpAddr::V4(Ipv4Addr::UNSPECIFIED),
                    remote_port: 0,
                    pid: row.dwOwningPid,
                    state: 0,
                });
            }
        }
    }

    fn read_udp_v6(&mut self, out: &mut Vec<SocketEntry>) {
        if !self.query_udp(AF_INET6 as u32) {
            return;
        }
        if self.scratch.len() < std::mem::size_of::<u32>() {
            return;
        }
        unsafe {
            let table = &*(self.scratch.as_ptr().cast::<MIB_UDP6TABLE_OWNER_PID>());
            let count = table.dwNumEntries as usize;
            let header_size = std::mem::size_of::<u32>();
            let row_size = std::mem::size_of::<MIB_UDP6ROW_OWNER_PID>();
            if header_size + count.saturating_mul(row_size) > self.scratch.len() {
                return;
            }
            let rows = std::slice::from_raw_parts(table.table.as_ptr(), count);
            for row in rows {
                out.push(SocketEntry {
                    is_tcp: false,
                    local_addr: IpAddr::V6(Ipv6Addr::from(row.ucLocalAddr)),
                    local_port: decode_win32_port(row.dwLocalPort),
                    remote_addr: IpAddr::V6(Ipv6Addr::UNSPECIFIED),
                    remote_port: 0,
                    pid: row.dwOwningPid,
                    state: 0,
                });
            }
        }
    }
}

#[inline]
pub fn decode_win32_port(dw_port: u32) -> u16 {
    u16::from_be((dw_port & 0xFFFF) as u16)
}

/// Convenience one-shot socket table query.
pub fn read_active_sockets() -> Vec<SocketEntry> {
    let mut mapper = SocketTableMapper::new();
    mapper.read_all()
}
