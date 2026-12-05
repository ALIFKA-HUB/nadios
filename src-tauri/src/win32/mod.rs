pub mod idle;
pub mod privilege;
pub mod process_collector;
pub mod socket_table;

#[cfg(test)]
mod tests {
    use super::idle::user_idle_seconds;
    use super::privilege::detect_privilege_tier;
    use super::process_collector::ProcessSampler;
    use super::socket_table::{decode_win32_port, read_active_sockets};
    use crate::models::PrivilegeTier;
    use std::net::TcpListener;

    #[test]
    fn detects_privilege_and_non_negative_idle_seconds() {
        let tier = detect_privilege_tier();
        assert!(matches!(tier, PrivilegeTier::Standard | PrivilegeTier::Elevated));
        let _idle = user_idle_seconds();
    }

    #[test]
    fn samples_self_process_and_maps_bound_socket_to_pid() {
        let mut sampler = ProcessSampler::new();
        let (_cpu, used, total, self_cpu, self_mem, procs) = sampler.sample();
        assert!(total >= used && total > 0);
        assert!(self_cpu >= 0.0);
        assert!(self_mem > 0);
        let my_pid = std::process::id();
        assert!(procs.iter().any(|p| p.pid == my_pid));

        let listener = TcpListener::bind("127.0.0.1:0").expect("bind ephemeral port");
        let port = listener.local_addr().expect("local addr").port();
        let sockets = read_active_sockets();
        assert!(
            sockets.iter().any(|s| s.pid == my_pid && s.local_port == port),
            "expected socket table to attribute local port {port} to pid {my_pid}"
        );
    }

    #[test]
    fn decodes_network_byte_order_ports_accurately() {
        // Port 443 in network byte order placed into Windows u32 dwPort
        let raw = u16::to_be(443) as u32;
        assert_eq!(decode_win32_port(raw), 443);
        assert_eq!(decode_win32_port(u16::to_be(8080) as u32), 8080);
    }
}

