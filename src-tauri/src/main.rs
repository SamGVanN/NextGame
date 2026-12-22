// Prevents an additional console window on Windows in release builds
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod batch;
mod migrations;
mod pre_migration_backup;

use tauri::{AppHandle, Manager, WebviewWindowBuilder};
use tauri_plugin_dialog::{DialogExt, MessageDialogKind};

/// Copies the database if migrations are pending, before anything can open it.
fn protect_database(app: &AppHandle) -> Result<(), String> {
    let path = app.path();
    let db = path.app_config_dir().map_err(|error| error.to_string())?.join(pre_migration_backup::DB_FILE);
    let backups = path.app_data_dir().map_err(|error| error.to_string())?.join(pre_migration_backup::BACKUPS_DIR);
    let copy = tauri::async_runtime::block_on(pre_migration_backup::backup_if_migrations_pending(
        &db,
        &backups,
        migrations::latest_version(),
    ))?;
    if let Some(copy) = copy {
        println!("Database copied before its migration: {}", copy.display());
    }
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations(migrations::DB_URL, migrations::all())
                .build(),
        )
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        // Links are opened by the interface through openUrl, which reports a failure; the script that
        // opens target="_blank" links on its own would drop it
        .plugin(
            tauri_plugin_opener::Builder::new()
                .open_js_links_on_click(false)
                .build(),
        )
        // Updates from the GitHub releases (plan 13): endpoint and public key in tauri.conf.json
        .plugin(tauri_plugin_updater::Builder::new().build())
        // Restart once an update is installed
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![batch::run_batch])
        .setup(|app| {
            let handle = app.handle().clone();
            match protect_database(&handle) {
                // The window, hence the webview that loads and migrates the database, comes after the copy
                Ok(()) => {
                    WebviewWindowBuilder::from_config(&handle, &app.config().app.windows[0])?.build()?;
                }
                // No window: the database is never opened. The user is told why, then the app closes.
                Err(error) => {
                    let exit = handle.clone();
                    handle
                        .dialog()
                        .message(format!(
                            "NextGame n'a pas pu copier sa base de données avant de la mettre à jour : \
                             elle n'a pas été modifiée.\n\nCause : {error}\n\nVérifiez l'espace disque et \
                             les droits sur le dossier des sauvegardes, puis relancez NextGame."
                        ))
                        .kind(MessageDialogKind::Error)
                        .title("NextGame")
                        .show(move |_| exit.exit(1));
                }
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
