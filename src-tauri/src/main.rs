// Prevents an additional console window on Windows in release builds
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod batch;
mod migrations;

fn main() {
    tauri::Builder::default()
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations(migrations::DB_URL, migrations::all())
                .build(),
        )
        .invoke_handler(tauri::generate_handler![batch::run_batch])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
