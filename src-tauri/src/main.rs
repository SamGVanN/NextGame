use tauri::Manager;

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            // App initialization logic can go here
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
