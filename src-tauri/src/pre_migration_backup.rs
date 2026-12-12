//! Copy of the database before pending migrations are applied (docs/DEVELOPMENT/data-safety.md).
//!
//! The SQL plugin applies the pending migrations when the webview loads the database. The main
//! window is therefore created only once this copy is done (tauri.conf.json: "create": false).
//! The copy uses `VACUUM INTO`, which writes a consistent database even if a crash left a
//! journal next to the file. Plumbing only: no business rule here.

use std::path::{Path, PathBuf};

use sqlx::sqlite::{SqliteConnectOptions, SqliteConnection};
use sqlx::{ConnectOptions, Connection};

/// File name of the database. The plugin resolves `sqlite:nextgame.db` in app_config_dir.
pub const DB_FILE: &str = "nextgame.db";

/// Folder of the backups, in app_data_dir (same folder as the JSON automatic backups).
pub const BACKUPS_DIR: &str = "backups";

/// Copies the database into `backups_dir` when it exists and has migrations to apply.
///
/// Returns the path of the copy, or `None` when there is nothing to protect: no database yet
/// (first launch) or no pending migration. On error nothing must be migrated.
pub async fn backup_if_migrations_pending(
    db_path: &Path,
    backups_dir: &Path,
    latest_version: i64,
) -> Result<Option<PathBuf>, String> {
    if !db_path.exists() {
        return Ok(None);
    }
    let mut connection = SqliteConnectOptions::new()
        .filename(db_path)
        .create_if_missing(false)
        .connect()
        .await
        .map_err(|error| format!("cannot open {}: {error}", db_path.display()))?;
    let result = copy_if_pending(&mut connection, backups_dir, latest_version).await;
    let closed = connection.close().await.map_err(|error| format!("cannot close {}: {error}", db_path.display()));
    let copy = result?;
    closed?;
    Ok(copy)
}

/// Highest migration applied to the database, 0 if none was ever applied.
async fn applied_version(connection: &mut SqliteConnection) -> Result<i64, sqlx::Error> {
    let has_table: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = '_sqlx_migrations'",
    )
    .fetch_one(&mut *connection)
    .await?;
    if has_table == 0 {
        return Ok(0);
    }
    let version: Option<i64> = sqlx::query_scalar("SELECT MAX(version) FROM _sqlx_migrations WHERE success = 1")
        .fetch_one(&mut *connection)
        .await?;
    Ok(version.unwrap_or(0))
}

/// Writes the copy `pre-migration_<local time>_v<applied version>.db` if a migration is pending.
async fn copy_if_pending(
    connection: &mut SqliteConnection,
    backups_dir: &Path,
    latest_version: i64,
) -> Result<Option<PathBuf>, String> {
    let applied = applied_version(connection)
        .await
        .map_err(|error| format!("cannot read the applied migrations: {error}"))?;
    if applied >= latest_version {
        return Ok(None);
    }
    std::fs::create_dir_all(backups_dir)
        .map_err(|error| format!("cannot create {}: {error}", backups_dir.display()))?;
    // Local time, like the names of the automatic backups; SQLite saves a date dependency
    let stamp: String = sqlx::query_scalar("SELECT strftime('%Y-%m-%dT%H-%M-%S', 'now', 'localtime')")
        .fetch_one(&mut *connection)
        .await
        .map_err(|error| format!("cannot read the local time: {error}"))?;
    let target = backups_dir.join(format!("pre-migration_{stamp}_v{applied}.db"));
    sqlx::query("VACUUM INTO ?")
        .bind(target.to_string_lossy().into_owned())
        .execute(&mut *connection)
        .await
        .map_err(|error| format!("cannot copy the database to {}: {error}", target.display()))?;
    Ok(Some(target))
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A fresh folder of the system's temporary directory, removed when dropped.
    struct TempDir(PathBuf);

    impl TempDir {
        fn new(name: &str) -> Self {
            let path = std::env::temp_dir().join(format!("nextgame-{name}-{}", std::process::id()));
            let _ = std::fs::remove_dir_all(&path);
            std::fs::create_dir_all(&path).unwrap();
            TempDir(path)
        }
    }

    impl Drop for TempDir {
        fn drop(&mut self) {
            let _ = std::fs::remove_dir_all(&self.0);
        }
    }

    /// Creates a database with one game and the given applied migrations (None: no table).
    async fn create_database(path: &Path, applied: Option<&[i64]>) {
        let mut connection = SqliteConnectOptions::new().filename(path).create_if_missing(true).connect().await.unwrap();
        sqlx::query("CREATE TABLE games (title TEXT)").execute(&mut connection).await.unwrap();
        sqlx::query("INSERT INTO games VALUES ('Hades')").execute(&mut connection).await.unwrap();
        if let Some(versions) = applied {
            sqlx::query("CREATE TABLE _sqlx_migrations (version BIGINT PRIMARY KEY, success BOOLEAN NOT NULL)")
                .execute(&mut connection)
                .await
                .unwrap();
            for version in versions {
                sqlx::query("INSERT INTO _sqlx_migrations VALUES (?, 1)").bind(version).execute(&mut connection).await.unwrap();
            }
        }
        connection.close().await.unwrap();
    }

    /// Titles of the games of a copied database.
    async fn titles(path: &Path) -> Vec<String> {
        let mut connection = SqliteConnectOptions::new().filename(path).read_only(true).connect().await.unwrap();
        let titles = sqlx::query_scalar("SELECT title FROM games").fetch_all(&mut connection).await.unwrap();
        connection.close().await.unwrap();
        titles
    }

    fn files(dir: &Path) -> Vec<String> {
        match std::fs::read_dir(dir) {
            Ok(entries) => entries.map(|entry| entry.unwrap().file_name().to_string_lossy().into_owned()).collect(),
            Err(_) => Vec::new(),
        }
    }

    #[test]
    fn does_nothing_without_a_database() {
        let dir = TempDir::new("no-db");
        let backups = dir.0.join("backups");
        let copy = tauri::async_runtime::block_on(backup_if_migrations_pending(&dir.0.join(DB_FILE), &backups, 2));
        assert_eq!(copy, Ok(None));
        assert!(!dir.0.join(DB_FILE).exists(), "the database must not be created");
        assert!(!backups.exists());
    }

    #[test]
    fn does_nothing_when_every_migration_is_applied() {
        let dir = TempDir::new("up-to-date");
        let db = dir.0.join(DB_FILE);
        let backups = dir.0.join("backups");
        tauri::async_runtime::block_on(async {
            create_database(&db, Some(&[1, 2])).await;
            assert_eq!(backup_if_migrations_pending(&db, &backups, 2).await, Ok(None));
        });
        assert!(!backups.exists());
    }

    #[test]
    fn copies_the_database_when_a_migration_is_pending() {
        let dir = TempDir::new("pending");
        let db = dir.0.join(DB_FILE);
        let backups = dir.0.join("backups");
        tauri::async_runtime::block_on(async {
            create_database(&db, Some(&[1, 2])).await;
            let copy = backup_if_migrations_pending(&db, &backups, 3).await.unwrap().expect("a copy");
            let name = copy.file_name().unwrap().to_string_lossy().into_owned();
            assert!(name.starts_with("pre-migration_") && name.ends_with("_v2.db"), "{name}");
            assert_eq!(name.len(), "pre-migration_2026-12-12T10-00-00_v2.db".len(), "{name}");
            assert_eq!(titles(&copy).await, vec!["Hades".to_string()]);
        });
        assert_eq!(files(&backups).len(), 1);
    }

    #[test]
    fn copies_a_database_that_never_had_a_migration() {
        let dir = TempDir::new("never-migrated");
        let db = dir.0.join(DB_FILE);
        let backups = dir.0.join("backups");
        tauri::async_runtime::block_on(async {
            create_database(&db, None).await;
            let copy = backup_if_migrations_pending(&db, &backups, 1).await.unwrap().expect("a copy");
            assert!(copy.to_string_lossy().ends_with("_v0.db"));
        });
    }

    #[test]
    fn fails_when_the_copy_cannot_be_written() {
        let dir = TempDir::new("cannot-write");
        let db = dir.0.join(DB_FILE);
        // A file where the backups folder should be: the folder cannot be created
        let backups = dir.0.join("backups");
        std::fs::write(&backups, "not a folder").unwrap();
        let result = tauri::async_runtime::block_on(async {
            create_database(&db, Some(&[1])).await;
            backup_if_migrations_pending(&db, &backups, 2).await
        });
        let error = result.unwrap_err();
        assert!(error.starts_with("cannot create "), "{error}");
    }
}
