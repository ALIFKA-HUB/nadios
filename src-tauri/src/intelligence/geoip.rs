use std::net::{IpAddr, Ipv4Addr};

/// Result of 100% offline CIDR GeoIP resolution.
#[derive(Debug, Clone, PartialEq)]
pub struct GeoMatch {
    pub country_code: &'static str,
    pub country_name: &'static str,
    pub lat: f64,
    pub lon: f64,
    pub is_private: bool,
}

#[derive(Debug, Clone, Copy)]
struct CidrBlock {
    start: u32,
    end: u32,
    country_code: &'static str,
    country_name: &'static str,
    lat: f64,
    lon: f64,
}

const fn ipv4_u32(a: u8, b: u8, c: u8, d: u8) -> u32 {
    u32::from_be_bytes([a, b, c, d])
}

const fn cidr(
    a: u8,
    b: u8,
    c: u8,
    d: u8,
    prefix: u8,
    country_code: &'static str,
    country_name: &'static str,
    lat: f64,
    lon: f64,
) -> CidrBlock {
    let base = ipv4_u32(a, b, c, d);
    let mask = if prefix == 0 {
        0
    } else {
        u32::MAX << (32 - prefix)
    };
    let start = base & mask;
    let end = start | !mask;
    CidrBlock {
        start,
        end,
        country_code,
        country_name,
        lat,
        lon,
    }
}

/// Sorted, strictly non-overlapping embedded IPv4 CIDR table (100% offline, O(log N)).
static GEOIP_V4_TABLE: &[CidrBlock] = &[
    cidr(1, 0, 0, 0, 24, "AU", "Australia", -33.8688, 151.2093),
    cidr(1, 1, 1, 0, 24, "AU", "Australia", -33.8688, 151.2093),
    cidr(1, 4, 0, 0, 14, "TH", "Thailand", 13.7563, 100.5018),
    cidr(1, 32, 0, 0, 14, "JP", "Japan", 35.6762, 139.6503),
    cidr(3, 0, 0, 0, 8, "US", "United States", 39.0438, -77.4874),
    cidr(4, 0, 0, 0, 8, "US", "United States", 37.7749, -122.4194),
    cidr(8, 0, 0, 0, 8, "US", "United States", 37.4056, -122.0775),
    cidr(9, 0, 0, 0, 8, "US", "United States", 41.1260, -73.7149),
    cidr(13, 64, 0, 0, 11, "US", "United States", 47.6062, -122.3321),
    cidr(13, 104, 0, 0, 14, "US", "United States", 47.6062, -122.3321),
    cidr(13, 224, 0, 0, 12, "SG", "Singapore", 1.3521, 103.8198),
    cidr(14, 0, 0, 0, 8, "JP", "Japan", 35.6762, 139.6503),
    cidr(15, 0, 0, 0, 8, "US", "United States", 37.3861, -122.0839),
    cidr(17, 0, 0, 0, 8, "US", "United States", 37.3346, -122.0090),
    cidr(18, 136, 0, 0, 14, "SG", "Singapore", 1.3521, 103.8198),
    cidr(18, 180, 0, 0, 14, "JP", "Japan", 35.6762, 139.6503),
    cidr(20, 0, 0, 0, 8, "US", "United States", 38.9072, -77.0369),
    cidr(23, 0, 0, 0, 8, "US", "United States", 42.3601, -71.0589),
    cidr(27, 0, 0, 0, 8, "KR", "South Korea", 37.5665, 126.9780),
    cidr(31, 13, 0, 0, 16, "IE", "Ireland", 53.3498, -6.2603),
    cidr(34, 0, 0, 0, 8, "US", "United States", 41.2619, -95.8608),
    cidr(35, 184, 0, 0, 13, "US", "United States", 37.4220, -122.0841),
    cidr(35, 240, 0, 0, 14, "SG", "Singapore", 1.3521, 103.8198),
    cidr(36, 64, 0, 0, 11, "ID", "Indonesia", -6.2088, 106.8456),
    cidr(40, 64, 0, 0, 10, "US", "United States", 36.6677, -78.3875),
    cidr(43, 128, 0, 0, 10, "SG", "Singapore", 1.3521, 103.8198),
    cidr(45, 0, 0, 0, 8, "BR", "Brazil", -23.5505, -46.6333),
    cidr(49, 0, 0, 0, 8, "IN", "India", 19.0760, 72.8777),
    cidr(51, 0, 0, 0, 8, "FR", "France", 48.8566, 2.3522),
    cidr(52, 0, 0, 0, 8, "US", "United States", 39.0438, -77.4874),
    cidr(54, 0, 0, 0, 8, "US", "United States", 45.8400, -119.7000),
    cidr(58, 0, 0, 0, 8, "CN", "China", 39.9042, 116.4074),
    cidr(61, 0, 0, 0, 8, "JP", "Japan", 35.6762, 139.6503),
    cidr(64, 0, 0, 0, 6, "US", "United States", 37.3861, -122.0839),
    cidr(72, 0, 0, 0, 6, "US", "United States", 40.7128, -74.0060),
    cidr(80, 0, 0, 0, 5, "DE", "Germany", 50.1109, 8.6821),
    cidr(88, 0, 0, 0, 6, "NL", "Netherlands", 52.3676, 4.9041),
    cidr(96, 0, 0, 0, 6, "US", "United States", 39.7392, -104.9903),
    cidr(103, 0, 0, 0, 8, "SG", "Singapore", 1.3521, 103.8198),
    cidr(104, 16, 0, 0, 12, "US", "United States", 37.7749, -122.4194),
    cidr(108, 0, 0, 0, 6, "US", "United States", 33.7490, -84.3880),
    cidr(114, 120, 0, 0, 13, "ID", "Indonesia", -6.2088, 106.8456),
    cidr(118, 96, 0, 0, 12, "ID", "Indonesia", -6.2088, 106.8456),
    cidr(119, 110, 0, 0, 15, "ID", "Indonesia", -6.2088, 106.8456),
    cidr(125, 160, 0, 0, 13, "ID", "Indonesia", -6.2088, 106.8456),
    cidr(128, 0, 0, 0, 6, "US", "United States", 42.3601, -71.0589),
    cidr(136, 0, 0, 0, 6, "US", "United States", 37.7749, -122.4194),
    cidr(140, 82, 112, 0, 20, "US", "United States", 37.7820, -122.3910),
    cidr(142, 250, 0, 0, 15, "US", "United States", 37.4220, -122.0841),
    cidr(149, 154, 160, 0, 20, "NL", "Netherlands", 52.3676, 4.9041),
    cidr(151, 101, 0, 0, 16, "US", "United States", 37.7749, -122.4194),
    cidr(157, 240, 0, 0, 16, "US", "United States", 37.4848, -122.1484),
    cidr(162, 158, 0, 0, 15, "SG", "Singapore", 1.3521, 103.8198),
    cidr(172, 217, 0, 0, 16, "US", "United States", 37.4220, -122.0841),
    cidr(176, 0, 0, 0, 6, "GB", "United Kingdom", 51.5074, -0.1278),
    cidr(180, 241, 0, 0, 16, "ID", "Indonesia", -6.2088, 106.8456),
    cidr(185, 0, 0, 0, 8, "NL", "Netherlands", 52.3676, 4.9041),
    cidr(195, 0, 0, 0, 8, "DE", "Germany", 50.1109, 8.6821),
    cidr(198, 32, 0, 0, 11, "US", "United States", 38.9072, -77.0369),
    cidr(202, 0, 0, 0, 8, "JP", "Japan", 35.6762, 139.6503),
    cidr(203, 0, 0, 0, 8, "SG", "Singapore", 1.3521, 103.8198),
    cidr(208, 67, 220, 0, 22, "US", "United States", 37.7749, -122.4194),
    cidr(210, 0, 0, 0, 7, "HK", "Hong Kong", 22.3193, 114.1694),
    cidr(216, 58, 192, 0, 19, "US", "United States", 37.4220, -122.0841),
];

/// Returns true if an IPv4 address belongs to private, loopback, link-local, CGNAT, or multicast ranges.
pub fn is_local_v4(ip: Ipv4Addr) -> bool {
    let o = ip.octets();
    let is_cgnat = o[0] == 100 && (o[1] & 0xC0) == 64; // 100.64.0.0/10
    ip.is_private()
        || ip.is_loopback()
        || ip.is_link_local()
        || ip.is_multicast()
        || ip.is_broadcast()
        || ip.is_unspecified()
        || is_cgnat
}

/// Resolves an IP address to a country code, country name, and map coordinates 100% offline.
pub fn lookup_ip(ip: IpAddr) -> GeoMatch {
    match ip {
        IpAddr::V4(v4) => {
            if is_local_v4(v4) {
                return GeoMatch {
                    country_code: "LAN",
                    country_name: "Local Network",
                    lat: -6.2088,
                    lon: 106.8456,
                    is_private: true,
                };
            }
            let key = u32::from_be_bytes(v4.octets());
            let found = GEOIP_V4_TABLE.binary_search_by(|block| {
                if key < block.start {
                    std::cmp::Ordering::Greater
                } else if key > block.end {
                    std::cmp::Ordering::Less
                } else {
                    std::cmp::Ordering::Equal
                }
            });
            match found {
                Ok(idx) => {
                    let b = GEOIP_V4_TABLE[idx];
                    GeoMatch {
                        country_code: b.country_code,
                        country_name: b.country_name,
                        lat: b.lat,
                        lon: b.lon,
                        is_private: false,
                    }
                }
                Err(_) => regional_fallback_v4(v4),
            }
        }
        IpAddr::V6(v6) => {
            let seg0 = v6.segments()[0];
            let is_ula = (seg0 & 0xFE00) == 0xFC00;
            let is_link_local = (seg0 & 0xFFC0) == 0xFE80;
            if v6.is_loopback() || v6.is_unspecified() || v6.is_multicast() || is_ula || is_link_local
            {
                GeoMatch {
                    country_code: "LAN",
                    country_name: "Local Network",
                    lat: -6.2088,
                    lon: 106.8456,
                    is_private: true,
                }
            } else {
                GeoMatch {
                    country_code: "GL",
                    country_name: "Global IPv6",
                    lat: 37.7749,
                    lon: -122.4194,
                    is_private: false,
                }
            }
        }
    }
}

fn regional_fallback_v4(ip: Ipv4Addr) -> GeoMatch {
    let first = ip.octets()[0];
    match first {
        1..=76 | 96..=100 | 104..=108 | 128..=140 | 142..=144 | 146..=175 | 198..=199 | 204..=209 | 216 => GeoMatch {
            country_code: "US",
            country_name: "United States",
            lat: 38.9072,
            lon: -77.0369,
            is_private: false,
        },
        77..=95 | 141 | 145 | 176..=179 | 185 | 188 | 193..=195 | 212..=213 | 217 => GeoMatch {
            country_code: "DE",
            country_name: "Europe (RIPE)",
            lat: 50.1109,
            lon: 8.6821,
            is_private: false,
        },
        101..=103 | 110..=126 | 180..=183 | 202..=203 | 210..=211 | 218..=223 => GeoMatch {
            country_code: "SG",
            country_name: "Asia Pacific (APNIC)",
            lat: 1.3521,
            lon: 103.8198,
            is_private: false,
        },
        _ => GeoMatch {
            country_code: "GL",
            country_name: "Global Route",
            lat: 51.5074,
            lon: -0.1278,
            is_private: false,
        },
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::net::Ipv6Addr;

    #[test]
    fn embedded_cidr_table_is_strictly_sorted_and_non_overlapping() {
        for pair in GEOIP_V4_TABLE.windows(2) {
            assert!(
                pair[0].end < pair[1].start,
                "CIDR overlap or misorder between {:?} and {:?}",
                pair[0],
                pair[1]
            );
        }
    }

    #[test]
    fn filters_private_lan_and_resolves_public_geoip_blocks() {
        for ip in [
            IpAddr::V4(Ipv4Addr::new(127, 0, 0, 1)),
            IpAddr::V4(Ipv4Addr::new(10, 0, 0, 1)),
            IpAddr::V4(Ipv4Addr::new(172, 16, 4, 2)),
            IpAddr::V4(Ipv4Addr::new(192, 168, 1, 20)),
            IpAddr::V4(Ipv4Addr::new(169, 254, 10, 1)),
            IpAddr::V6(Ipv6Addr::LOCALHOST),
        ] {
            let m = lookup_ip(ip);
            assert!(m.is_private, "{ip} must be classified private");
            assert_eq!(m.country_code, "LAN");
        }

        let cf = lookup_ip(IpAddr::V4(Ipv4Addr::new(1, 1, 1, 1)));
        assert!(!cf.is_private);
        assert_eq!(cf.country_code, "AU");

        let sg = lookup_ip(IpAddr::V4(Ipv4Addr::new(162, 159, 130, 232)));
        assert!(!sg.is_private);
        assert_eq!(sg.country_code, "SG");

        let id = lookup_ip(IpAddr::V4(Ipv4Addr::new(114, 122, 88, 42)));
        assert!(!id.is_private);
        assert_eq!(id.country_code, "ID");

        let gh = lookup_ip(IpAddr::V4(Ipv4Addr::new(140, 82, 121, 6)));
        assert!(!gh.is_private);
        assert_eq!(gh.country_code, "US");
    }
}

