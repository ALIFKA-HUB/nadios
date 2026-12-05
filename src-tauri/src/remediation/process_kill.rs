use crate::intelligence::simulator::SIM_PID;
use crate::remediation::allowlist::is_protected_process;
use windows_sys::Win32::Foundation::{CloseHandle, GetLastError};
use windows_sys::Win32::System::Threading::{OpenProcess, TerminateProcess, PROCESS_TERMINATE};

/// Terminates a running process only after verifying it is not protected by the anti-BSOD allowlist.
/// Returns `Ok(true)` if a simulated process was stopped, `Ok(false)` when an OS process terminated.
pub fn kill_process_guarded(pid: u32, name: &str) -> Result<bool, String> {
    if is_protected_process(pid, name) {
        return Err(format!(
            "Blocked termination of protected Windows system process '{name}' (PID {pid})"
        ));
    }
    if pid == SIM_PID {
        return Ok(true);
    }

    unsafe {
        let handle = OpenProcess(PROCESS_TERMINATE, 0, pid);
        if handle.is_null() {
            let err = GetLastError();
            return Err(format!(
                "Unable to open PID {pid} for termination (Win32 error {err})"
            ));
        }
        let ok = TerminateProcess(handle, 1);
        let err = GetLastError();
        CloseHandle(handle);
        if ok == 0 {
            return Err(format!(
                "TerminateProcess failed for PID {pid} (Win32 error {err})"
            ));
        }
    }
    Ok(false)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn refuses_to_terminate_protected_processes() {
        assert!(kill_process_guarded(4, "System").is_err());
        assert!(kill_process_guarded(1024, "lsass.exe").is_err());
        assert!(kill_process_guarded(std::process::id(), "nadios.exe").is_err());
        assert_eq!(
            kill_process_guarded(SIM_PID, "[SIM] updater_telemetry.exe"),
            Ok(true)
        );
    }
}
