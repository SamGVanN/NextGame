//! Atomic batches of SQL statements.
//!
//! The SQL plugin runs each `execute` call on any connection of its pool and offers no
//! transaction, so BEGIN and COMMIT sent from the webview may land on different connections.
//! This command runs a whole batch in one sqlx transaction on the plugin's own pool: either
//! every statement is applied, or none (the transaction rolls back when dropped on error).
//! Plumbing only: no business rule here.

use serde::Deserialize;
use serde_json::Value as JsonValue;
use tauri::State;
use tauri_plugin_sql::{DbInstances, DbPool};

/// One statement of a batch, with its positional parameters.
#[derive(Deserialize)]
pub struct Statement {
    sql: String,
    params: Vec<JsonValue>,
}

/// Runs the statements in order inside one transaction.
///
/// `db` is the connection string the webview passed to `Database.load` (the plugin's key).
#[tauri::command]
pub async fn run_batch(
    db_instances: State<'_, DbInstances>,
    db: String,
    statements: Vec<Statement>,
) -> Result<(), String> {
    let instances = db_instances.0.read().await;
    let pool = match instances.get(&db) {
        Some(DbPool::Sqlite(pool)) => pool,
        None => return Err(format!("Database not loaded: {db}")),
    };
    let mut tx = pool.begin().await.map_err(|error| error.to_string())?;
    for (index, statement) in statements.into_iter().enumerate() {
        let mut query = sqlx::query(sqlx::AssertSqlSafe(statement.sql));
        for value in statement.params {
            query = match value {
                JsonValue::Null => query.bind(None::<String>),
                JsonValue::Bool(flag) => query.bind(flag),
                // Integers stay integers (the plugin's own execute binds every number as f64)
                JsonValue::Number(number) => match (number.as_i64(), number.as_f64()) {
                    (Some(integer), _) => query.bind(integer),
                    (None, Some(float)) => query.bind(float),
                    (None, None) => return Err(format!("Statement {index}: unsupported number {number}")),
                },
                JsonValue::String(text) => query.bind(text),
                other => return Err(format!("Statement {index}: unsupported parameter {other}")),
            };
        }
        query
            .execute(&mut *tx)
            .await
            .map_err(|error| format!("Statement {index} failed, nothing was saved: {error}"))?;
    }
    tx.commit().await.map_err(|error| error.to_string())
}
