// Library file for Tauri commands
// Add Rust commands here that can be called from TypeScript

#[cfg(desktop)]
pub mod desktop {
    use tauri::command;

    // Example command that can be called from TypeScript
    #[command]
    pub fn greet(name: String) -> String {
        format!("Hello, {}!", name)
    }
}
