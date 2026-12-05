# NadiOS - Green GitHub Contribution & Milestone Commit Plan (`COMMIT_PLAN.md`)

**Git Author:** `ALIFKA-HUB <alifkaareiga@gmail.com>`  
**Workflow Topology:** 8 Feature/Milestone Branches + `--no-ff` Merges into `main`  
**Target Commit Volume:** **52 Atomic, Buildable Engineering Commits** (+ 8 Milestone Merge Commits = **60 Total Graph Contributions** on `main`)

---

## Mengapa Pola Ini Dipilih?

1. **Kontribusi GitHub Hijau Maksimal:** GitHub menghitung setiap *commit* di *default branch* (`main`) beserta *merge commit* hasil `git merge --no-ff` ke dalam grafik kontribusi hijau akun `ALIFKA-HUB`.
2. **Histori Rekayasa yang Kredibel di Mata Perekrut:** Setiap *commit* mewakili satu unit kerja atomik yang logis (satu parser protokol, satu unit test, satu modul Win32, atau satu komponen UI) dengan format **Conventional Commits** (`feat:`, `test:`, `docs:`, `design:`, `chore:`, `fix:`), bukan *commit* sampah kosong dan bukan 1 *commit* raksasa hasil *dump*.
3. **Grafik Cabang (`Insights -> Network`) Rapi:** Penggunaan 8 cabang *milestone* menghasilkan pohon cabang paralel-ke-utama layaknya praktik tim engineering profesional.

---

## Peta 8 Cabang Milestone & Rincian 52 Atomic Commits

### Milestone 0: Root Initialization (`main`)
1. `chore(repo): initialize nadios repository and workspace gitignore` *(Completed)*

### Milestone 1: `design/brand-and-hairline` -> `merge --no-ff` ke `main`
2. `design(brand): add NadiOS 3x3 dark security brandkit identity board` *(Completed)*
3. `feat(hairline): build and validate interactive seismograph flight-recorder figure` *(Completed)*
- *Merge Commit M1:* `merge: integrate NadiOS brandkit identity and hairline seismograph instrument` *(Completed)*

### Milestone 2: `docs/foundation` -> `merge --no-ff` ke `main`
4. `docs(prd): author product requirements document and github demo storyboard`
5. `docs(design): define tactical oscilloscope design system and anti-slop rules`
6. `docs(arch): specify dual-tier win32, raw socket, and ring-buffer architecture`
7. `docs(spec): record canonical design specification and trade-off decisions`
8. `docs(plan): add 52-commit milestone roadmap and TDD implementation plan`
- *Merge Commit M2:* `merge: land foundational PRD, design system, architecture, and TDD plan`

### Milestone 3: `feat/rust-workspace-and-models` -> `merge --no-ff` ke `main`
9. `chore(tauri): scaffold tauri v2 rust core and vite react typescript shell`
10. `feat(models): define core telemetry, flow, protocol, and alert data contracts`
11. `test(models): verify serde roundtrip and protocol classification helpers`
12. `feat(win32): implement process token elevation check and admin relaunch helper`
13. `feat(win32): implement GetLastInputInfo user idle duration probe`
14. `feat(win32): implement process cpu and memory collector with self-cpu meter`
15. `feat(win32): implement ipv4 and ipv6 extended tcp/udp pid socket table mapper`
16. `test(win32): add integration smoke tests for privilege, idle, and socket mapper`
- *Merge Commit M3:* `merge: establish tauri v2 workspace, domain models, and win32 collectors`

### Milestone 4: `feat/packet-dissector-engine` -> `merge --no-ff` ke `main`
17. `feat(dissector): implement zero-copy ipv4/ipv6 and tcp/udp header slice parser`
18. `test(dissector): add byte-level packet header and truncated payload unit tests`
19. `feat(dissector): implement safe rfc1035 dns query qname parser with jump cap`
20. `test(dissector): verify dns qname extraction and compression loop protection`
21. `feat(dissector): implement tls clienthello sni hostname extension parser`
22. `test(dissector): verify tls 1.2/1.3 sni parsing and malformed record safety`
23. `feat(sniffer): build concurrent flow byte aggregator and bounded domain cache`
24. `feat(sniffer): implement elevated winsock2 raw socket SIO_RCVALL capture worker`
- *Merge Commit M4:* `merge: integrate zero-copy packet dissector and raw socket sniffer`

### Milestone 5: `feat/geoip-anomaly-and-recorder` -> `merge --no-ff` ke `main`
25. `feat(geoip): build embedded offline cidr geoip lookup and rfc1918 lan filter`
26. `test(geoip): verify binary-search country resolution and private ip filtering`
27. `feat(anomaly): implement stateful cpu, memory, port, and idle exfiltration rules`
28. `test(anomaly): verify heuristic alert triggers and 60s cooldown deduplication`
29. `feat(recorder): implement 900-slot circular flight recorder ring buffer`
30. `test(recorder): verify ring buffer eviction, O(1) rewind lookup, and json export`
31. `feat(simulator): add streamer ip privacy mask and deterministic threat burst generator`
32. `test(simulator): verify deterministic ip masking and synthetic anomaly injection`
- *Merge Commit M5:* `merge: add offline geoip, anomaly engine, 15m flight recorder, and simulator`

### Milestone 6: `feat/guarded-remediation-and-ipc` -> `merge --no-ff` ke `main`
33. `feat(remediation): implement critical windows process allowlist guard`
34. `test(remediation): verify protection of kernel pids, svchost, lsass, and self pid`
35. `feat(remediation): implement guarded process termination handler`
36. `feat(remediation): implement NadiOS_Block_* firewall controller and ledger persistence`
37. `test(remediation): verify firewall argument sanitization and ledger state sync`
38. `feat(ipc): wire 1Hz background telemetry orchestrator and tauri invoke commands`
- *Merge Commit M6:* `merge: wire guarded process kill, firewall quarantine ledger, and tauri ipc`

### Milestone 7: `feat/cockpit-ui` -> `merge --no-ff` ke `main`
39. `style(tokens): configure tailwind v4 obsidian theme, cyan accent, and tabular-nums`
40. `feat(ui-bridge): implement typed telemetry hook and live-to-rewind state machine`
41. `feat(ui-topbar): build top telemetry strip with tier badge, privacy mask, and self-cpu`
42. `feat(ui-radar): build equirectangular world map with animated bezier traffic arcs`
43. `feat(ui-alerts): build protocol share matrix, anomaly feed, and hairline empty state`
44. `feat(ui-table): build sortable process and network arteries cockpit table`
45. `feat(ui-inspector): build deep sni flow inspector and quarantine management drawer`
46. `feat(ui-scrubber): build 900-tick dual canvas flight recorder timeline scrubber`
47. `feat(ui-shell): assemble 4-zone nadios cockpit layout and keyboard shortcuts`
- *Merge Commit M7:* `merge: complete tactical dark oscilloscope cockpit user interface`

### Milestone 8: `chore/verification-and-showcase` -> `merge --no-ff` ke `main`
48. `test(ui): add frontend unit tests for formatter, privacy state, and scrubber math`
49. `perf(core): tune snapshot truncation bounds to keep steady cpu under 1 percent`
50. `style(audit): pass full anti-slop pre-flight check with zero em-dashes and wcag aa`
51. `docs(readme): craft studio-grade bilingual github readme with brandkit and architecture`
52. `chore(release): configure windows binary metadata, app icon, and build scripts`
- *Merge Commit M8:* `merge: finalize verification suite, performance tuning, and github showcase`
