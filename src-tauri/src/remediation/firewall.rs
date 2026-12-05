use crate::intelligence::simulator::SIM_EXE_PATH;
use crate::models::{PrivilegeTier, QuarantineEntry};
use crate::remediation::allowlist::is_protected_exe_path;
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::Command;

const CREATE_NO_WINDOW: u32 = 0x0800_0000;

/// Validates executable path & name before passing to Windows Defender Firewall (`netsh`).
pub fn validate_firewall_target(exe_path: &str, process_name: &str) -> Result<(), String> {
    if is_protected_exe_path(exe_path, process_name) {
        return Err(format!(
            "Blocked firewall quarantine on protected Windows binary '{process_name}'"
        ));
    }
    let trimmed = exe_path.trim();
    if trimmed.is_empty() {
        return Err("Executable path is required for firewall quarantine".to_string());
    }
    if trimmed
        .chars()
        .any(|c| c == '"' || c == '&' || c == '|' || c == ';' || c.is_control())
    {
        return Err("Rejected executable path containing unsafe control or shell characters".to_string());
    }
    if trimmed != SIM_EXE_PATH && !Path::new(trimmed).is_file() {
        return Err(format!("Executable path does not exist on disk: {trimmed}"));
    }
    Ok(())
}

/// Builds a deterministic, alphanumeric slug for `NadiOS_Block_<slug>` rule names.
pub fn build_rule_slug(process_name: &str, timestamp_ms: u64) -> String {
    let base: String = process_name
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c } else { '_' })
        .take(28)
        .collect();
    let trimmed = base.trim_matches('_');
    let safe = if trimmed.is_empty() { "target" } else { trimmed };
    format!("{safe}_{}", timestamp_ms % 100_000)
}

pub fn build_netsh_add_args(rule_name: &str, dir: &str, exe_path: &str) -> Vec<String> {
    vec![
        "advfirewall".to_string(),
        "firewall".to_string(),
        "add".to_string(),
        "rule".to_string(),
        format!("name={rule_name}"),
        format!("dir={dir}"),
        "action=block".to_string(),
        format!("program={exe_path}"),
        "enable=yes".to_string(),
    ]
}

pub fn build_netsh_delete_args(rule_name: &str) -> Vec<String> {
    vec![
        "advfirewall".to_string(),
        "firewall".to_string(),
        "delete".to_string(),
        "rule".to_string(),
        format!("name={rule_name}"),
    ]
}

fn run_netsh(args: &[String]) -> Result<(), String> {
    let output = Command::new("netsh")
        .args(args)
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .map_err(|err| format!("Failed to invoke netsh: {err}"))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        let stdout = String::from_utf8_lossy(&output.stdout);
        return Err(format!(
            "netsh exited with status {}: {} {}",
            output.status,
            stdout.trim(),
            stderr.trim()
        ));
    }
    Ok(())
}

/// Persistent ledger of active NadiOS Windows Firewall quarantine rules.
pub struct QuarantineLedger {
    ledger_path: PathBuf,
    entries: Vec<QuarantineEntry>,
}

impl QuarantineLedger {
    pub fn default_path() -> PathBuf {
        let base = std::env::var_os("LOCALAPPDATA")
            .map(PathBuf::from)
            .unwrap_or_else(std::env::temp_dir);
        base.join("NadiOS").join("quarantine-ledger.json")
    }

    pub fn load_from(path: PathBuf) -> Self {
        let entries = std::fs::read_to_string(&path)
            .ok()
            .and_then(|raw| serde_json::from_str::<Vec<QuarantineEntry>>(&raw).ok())
            .unwrap_or_default();
        Self {
            ledger_path: path,
            entries,
        }
    }

    pub fn load_default() -> Self {
        Self::load_from(Self::default_path())
    }

    pub fn list(&self) -> Vec<QuarantineEntry> {
        self.entries.clone()
    }

    pub fn is_quarantined(&self, exe_path: &str) -> bool {
        if exe_path.is_empty() {
            return false;
        }
        self.entries
            .iter()
            .any(|e| e.exe_path.eq_ignore_ascii_case(exe_path))
    }

    fn save(&self) -> Result<(), String> {
        if let Some(parent) = self.ledger_path.parent() {
            if !parent.as_os_str().is_empty() {
                std::fs::create_dir_all(parent)
                    .map_err(|err| format!("Failed to create quarantine directory: {err}"))?;
            }
        }
        let json = serde_json::to_string_pretty(&self.entries)
            .map_err(|err| format!("Failed to serialize quarantine ledger: {err}"))?;
        std::fs::write(&self.ledger_path, json)
            .map_err(|err| format!("Failed to persist quarantine ledger: {err}"))?;
        Ok(())
    }

    /// Quarantines an executable via Windows Defender Firewall (`netsh`) or synthetic `[SIM]` mode.
    pub fn quarantine(
        &mut self,
        exe_path: &str,
        process_name: &str,
        tier: PrivilegeTier,
        now_ms: u64,
    ) -> Result<QuarantineEntry, String> {
        validate_firewall_target(exe_path, process_name)?;

        if let Some(existing) = self
            .entries
            .iter()
            .find(|e| e.exe_path.eq_ignore_ascii_case(exe_path))
        {
            return Ok(existing.clone());
        }

        let is_simulated = exe_path == SIM_EXE_PATH;
        if !is_simulated && tier != PrivilegeTier::Elevated {
            return Err("ElevationRequired: Relaunch NadiOS as Administrator to create Windows Firewall rules".to_string());
        }

        let slug = build_rule_slug(process_name, now_ms);
        let outbound_rule_name = format!("NadiOS_Block_{slug}_OUT");
        let inbound_rule_name = format!("NadiOS_Block_{slug}_IN");

        if !is_simulated {
            run_netsh(&build_netsh_add_args(&outbound_rule_name, "out", exe_path))?;
            if let Err(err) = run_netsh(&build_netsh_add_args(&inbound_rule_name, "in", exe_path)) {
                let _ = run_netsh(&build_netsh_delete_args(&outbound_rule_name));
                return Err(err);
            }
        }

        let entry = QuarantineEntry {
            rule_id: slug,
            process_name: process_name.to_string(),
            exe_path: exe_path.to_string(),
            created_at_ms: now_ms,
            outbound_rule_name,
            inbound_rule_name,
            is_simulated,
        };
        self.entries.push(entry.clone());
        self.save()?;
        Ok(entry)
    }

    /// Removes one quarantine entry and deletes its Windows Firewall rules.
    pub fn remove(&mut self, rule_id: &str, tier: PrivilegeTier) -> Result<(), String> {
        let Some(pos) = self.entries.iter().position(|e| e.rule_id == rule_id) else {
            return Err(format!("Quarantine rule '{rule_id}' not found"));
        };
        let entry = self.entries[pos].clone();
        if !entry.is_simulated && tier != PrivilegeTier::Elevated {
            return Err("ElevationRequired: Administrator privileges needed to remove firewall rule".to_string());
        }
        if !entry.is_simulated {
            run_netsh(&build_netsh_delete_args(&entry.outbound_rule_name))?;
            run_netsh(&build_netsh_delete_args(&entry.inbound_rule_name))?;
        }
        self.entries.remove(pos);
        self.save()?;
        Ok(())
    }

    /// Restores all quarantined applications tracked by NadiOS.
    pub fn clear_all(&mut self, tier: PrivilegeTier) -> Result<usize, String> {
        let has_real_rules = self.entries.iter().any(|e| !e.is_simulated);
        if has_real_rules && tier != PrivilegeTier::Elevated {
            return Err("ElevationRequired: Administrator privileges needed to clear firewall rules".to_string());
        }
        let count = self.entries.len();
        for entry in &self.entries {
            if !entry.is_simulated {
                let _ = run_netsh(&build_netsh_delete_args(&entry.outbound_rule_name));
                let _ = run_netsh(&build_netsh_delete_args(&entry.inbound_rule_name));
            }
        }
        self.entries.clear();
        self.save()?;
        Ok(count)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sanitizes_firewall_arguments_and_rejects_injection_chars() {
        assert!(validate_firewall_target(r#"C:\bad"path\app.exe"#, "app.exe").is_err());
        assert!(validate_firewall_target(r"C:\bad&cmd\app.exe", "app.exe").is_err());
        assert!(
            validate_firewall_target(r"C:\Windows\System32\svchost.exe", "svchost.exe").is_err()
        );
        assert!(validate_firewall_target(SIM_EXE_PATH, "[SIM] updater_telemetry.exe").is_ok());

        let args = build_netsh_add_args("NadiOS_Block_app_OUT", "out", r"C:\Tools\app.exe");
        assert_eq!(
            args,
            vec![
                "advfirewall",
                "firewall",
                "add",
                "rule",
                "name=NadiOS_Block_app_OUT",
                "dir=out",
                "action=block",
                r"program=C:\Tools\app.exe",
                "enable=yes",
            ]
        );
    }

    #[test]
    fn persists_and_syncs_quarantine_ledger_state() {
        let ledger_file = std::env::temp_dir()
            .join(format!("nadios_ledger_test_{}.json", std::process::id()));
        let _ = std::fs::remove_file(&ledger_file);

        let mut ledger = QuarantineLedger::load_from(ledger_file.clone());
        let entry = ledger
            .quarantine(
                SIM_EXE_PATH,
                "[SIM] updater_telemetry.exe",
                PrivilegeTier::Standard,
                123_456,
            )
            .expect("simulated quarantine succeeds on standard tier");
        assert!(entry.is_simulated);
        assert!(ledger.is_quarantined(SIM_EXE_PATH));

        // Reload from disk to verify persistence
        let mut reloaded = QuarantineLedger::load_from(ledger_file.clone());
        assert_eq!(reloaded.list().len(), 1);
        reloaded
            .remove(&entry.rule_id, PrivilegeTier::Standard)
            .expect("remove simulated entry");
        assert!(reloaded.list().is_empty());

        let _ = std::fs::remove_file(&ledger_file);
    }
}

