use crate::sniffer::flow_tracker::FlowTracker;
use std::net::{IpAddr, Ipv4Addr, UdpSocket};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::thread::{self, JoinHandle};
use std::time::Duration;
use windows_sys::Win32::Networking::WinSock::{
    bind, closesocket, recv, setsockopt, socket, WSACleanup, WSAIoctl, WSAStartup, AF_INET,
    IN_ADDR, IN_ADDR_0, INVALID_SOCKET, IPPROTO_IP, SOCKADDR_IN, SOCKET, SOCKET_ERROR, SOCK_RAW,
    SOL_SOCKET, SO_RCVTIMEO, WSADATA,
};

const SIO_RCVALL: u32 = 0x9800_0001;
const RCVALL_ON: u32 = 1;
const RCVALL_IPLEVEL: u32 = 3;

/// Determines the primary outbound local IPv4 address using a zero-traffic UDP socket route probe.
pub fn discover_primary_ipv4() -> Ipv4Addr {
    if let Ok(sock) = UdpSocket::bind("0.0.0.0:0") {
        if sock.connect("1.1.1.1:80").is_ok() {
            if let Ok(local) = sock.local_addr() {
                if let IpAddr::V4(v4) = local.ip() {
                    if !v4.is_unspecified() {
                        return v4;
                    }
                }
            }
        }
    }
    Ipv4Addr::LOCALHOST
}

struct WsaGuard;

impl WsaGuard {
    fn init() -> Result<Self, i32> {
        let mut data = unsafe { std::mem::zeroed::<WSADATA>() };
        let rc = unsafe { WSAStartup(0x0202, &mut data) };
        if rc == 0 {
            Ok(Self)
        } else {
            Err(rc)
        }
    }
}

impl Drop for WsaGuard {
    fn drop(&mut self) {
        unsafe {
            WSACleanup();
        }
    }
}

struct SocketHandle(SOCKET);

impl Drop for SocketHandle {
    fn drop(&mut self) {
        if self.0 != INVALID_SOCKET {
            unsafe {
                closesocket(self.0);
            }
        }
    }
}

/// Attempts to open an elevated Winsock2 `SOCK_RAW` + `SIO_RCVALL` capture socket bound to `local_ip`.
fn open_promiscuous_raw_socket(local_ip: Ipv4Addr) -> Result<SocketHandle, String> {
    let sock = unsafe { socket(AF_INET as i32, SOCK_RAW as i32, IPPROTO_IP) };
    if sock == INVALID_SOCKET {
        return Err("raw socket creation denied or unsupported".to_string());
    }
    let handle = SocketHandle(sock);

    // 500ms receive timeout so the worker checks the stop flag cleanly.
    let timeout_ms: u32 = 500;
    unsafe {
        setsockopt(
            handle.0,
            SOL_SOCKET,
            SO_RCVTIMEO,
            (&timeout_ms as *const u32).cast(),
            std::mem::size_of::<u32>() as i32,
        );
    }

    let addr = SOCKADDR_IN {
        sin_family: AF_INET,
        sin_port: 0,
        sin_addr: IN_ADDR {
            S_un: IN_ADDR_0 {
                S_addr: u32::from_ne_bytes(local_ip.octets()),
            },
        },
        sin_zero: [0; 8],
    };

    let bound = unsafe {
        bind(
            handle.0,
            (&addr as *const SOCKADDR_IN).cast(),
            std::mem::size_of::<SOCKADDR_IN>() as i32,
        )
    };
    if bound == SOCKET_ERROR {
        return Err("raw socket bind failed".to_string());
    }

    let mut bytes_returned: u32 = 0;
    let mut mode = RCVALL_IPLEVEL;
    let mut ioctl_rc = unsafe {
        WSAIoctl(
            handle.0,
            SIO_RCVALL,
            (&mut mode as *mut u32).cast(),
            std::mem::size_of::<u32>() as u32,
            std::ptr::null_mut(),
            0,
            &mut bytes_returned,
            std::ptr::null_mut(),
            None,
        )
    };

    if ioctl_rc == SOCKET_ERROR {
        mode = RCVALL_ON;
        ioctl_rc = unsafe {
            WSAIoctl(
                handle.0,
                SIO_RCVALL,
                (&mut mode as *mut u32).cast(),
                std::mem::size_of::<u32>() as u32,
                std::ptr::null_mut(),
                0,
                &mut bytes_returned,
                std::ptr::null_mut(),
                None,
            )
        };
    }

    if ioctl_rc == SOCKET_ERROR {
        return Err("WSAIoctl SIO_RCVALL requires Administrator privileges".to_string());
    }

    Ok(handle)
}

/// Spawns the background Winsock2 raw packet dissector worker.
/// When running on Standard Tier (non-Admin), sets `raw_active` to `false` and parks cleanly without panic.
pub fn spawn_raw_sniffer(
    tracker: Arc<FlowTracker>,
    stop: Arc<AtomicBool>,
    raw_active: Arc<AtomicBool>,
) -> JoinHandle<()> {
    thread::Builder::new()
        .name("nadios-raw-sniffer".to_string())
        .spawn(move || {
            let Ok(_wsa) = WsaGuard::init() else {
                raw_active.store(false, Ordering::Relaxed);
                return;
            };

            let mut buf = vec![0u8; 65_536];
            while !stop.load(Ordering::Relaxed) {
                let local_ip = discover_primary_ipv4();
                tracker.set_local_ipv4(local_ip);

                if local_ip.is_loopback() {
                    raw_active.store(false, Ordering::Relaxed);
                    thread::sleep(Duration::from_millis(750));
                    continue;
                }

                let Ok(sock) = open_promiscuous_raw_socket(local_ip) else {
                    raw_active.store(false, Ordering::Relaxed);
                    // Park gracefully in Standard Tier; avoid spinning
                    for _ in 0..10 {
                        if stop.load(Ordering::Relaxed) {
                            return;
                        }
                        thread::sleep(Duration::from_millis(500));
                    }
                    continue;
                };

                raw_active.store(true, Ordering::Relaxed);
                while !stop.load(Ordering::Relaxed) {
                    let n = unsafe { recv(sock.0, buf.as_mut_ptr(), buf.len() as i32, 0) };
                    if n > 0 {
                        let len = (n as usize).min(buf.len());
                        tracker.record_raw_packet(&buf[..len]);
                    } else {
                        // Timeout or interface state change; check stop flag and continue
                        if stop.load(Ordering::Relaxed) {
                            break;
                        }
                    }
                }
            }
            raw_active.store(false, Ordering::Relaxed);
        })
        .expect("spawn nadios-raw-sniffer thread")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn discovers_valid_ipv4_and_shuts_down_raw_worker_cleanly() {
        let local = discover_primary_ipv4();
        assert!(!local.is_unspecified());

        let tracker = Arc::new(FlowTracker::new(local));
        let stop = Arc::new(AtomicBool::new(false));
        let raw_active = Arc::new(AtomicBool::new(false));
        let handle = spawn_raw_sniffer(tracker, stop.clone(), raw_active);
        std::thread::sleep(Duration::from_millis(80));
        stop.store(true, Ordering::Relaxed);
        handle.join().expect("raw sniffer thread joins cleanly");
    }
}
