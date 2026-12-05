use crate::models::ProcessSummary;
use sysinfo::{ProcessRefreshKind, ProcessesToUpdate, System, UpdateKind};

/// Stateful OS sampler using `sysinfo` deltas to compute per-process CPU, memory, and NadiOS self-CPU.
pub struct ProcessSampler {
    system: System,
    logical_cores: f32,
}

impl Default for ProcessSampler {
    fn default() -> Self {
        Self::new()
    }
}

impl ProcessSampler {
    pub fn new() -> Self {
        let mut system = System::new();
        system.refresh_cpu_usage();
        system.refresh_memory();
        system.refresh_processes_specifics(
            ProcessesToUpdate::All,
            true,
            ProcessRefreshKind::nothing()
                .with_cpu()
                .with_memory()
                .with_exe(UpdateKind::OnlyIfNotSet),
        );
        let logical_cores = system.cpus().len().max(1) as f32;
        Self {
            system,
            logical_cores,
        }
    }

    /// Samples system CPU %, memory used/total, NadiOS self-CPU % & memory, and active process summaries.
    pub fn sample(&mut self) -> (f32, u64, u64, f32, u64, Vec<ProcessSummary>) {
        self.system.refresh_cpu_usage();
        self.system.refresh_memory();
        self.system.refresh_processes_specifics(
            ProcessesToUpdate::All,
            true,
            ProcessRefreshKind::nothing()
                .with_cpu()
                .with_memory()
                .with_exe(UpdateKind::OnlyIfNotSet),
        );

        if self.logical_cores <= 1.0 {
            let detected = self.system.cpus().len();
            if detected > 1 {
                self.logical_cores = detected as f32;
            }
        }

        let system_cpu_percent = self.system.global_cpu_usage().clamp(0.0, 100.0);
        let memory_used_bytes = self.system.used_memory();
        let memory_total_bytes = self.system.total_memory();

        let self_pid = std::process::id();
        let mut nadios_cpu_percent = 0.0_f32;
        let mut nadios_memory_bytes = 0_u64;

        let raw_procs = self.system.processes();
        let mut summaries = Vec::with_capacity(raw_procs.len());

        for (pid, proc_info) in raw_procs {
            let pid_u32 = pid.as_u32();
            let cpu_percent = (proc_info.cpu_usage() / self.logical_cores).clamp(0.0, 100.0);
            let memory_bytes = proc_info.memory();

            if pid_u32 == self_pid {
                nadios_cpu_percent = cpu_percent;
                nadios_memory_bytes = memory_bytes;
            }

            let name = proc_info.name().to_string_lossy().into_owned();
            let exe_path = proc_info
                .exe()
                .map(|path| path.to_string_lossy().into_owned())
                .unwrap_or_default();

            summaries.push(ProcessSummary {
                pid: pid_u32,
                name,
                exe_path,
                cpu_percent,
                memory_bytes,
                net_up_bytes_per_sec: 0,
                net_down_bytes_per_sec: 0,
                total_session_bytes: 0,
                active_sockets: 0,
                is_protected: pid_u32 == 0 || pid_u32 == 4 || pid_u32 == self_pid,
                is_quarantined: false,
                primary_domain: None,
                primary_country: None,
                protocol_breakdown: Vec::new(),
            });
        }

        (
            system_cpu_percent,
            memory_used_bytes,
            memory_total_bytes,
            nadios_cpu_percent,
            nadios_memory_bytes,
            summaries,
        )
    }
}
