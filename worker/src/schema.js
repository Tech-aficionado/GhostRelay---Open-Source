/**
 * Additive schema repair.
 *
 * The live D1 database was built from schema.sql plus migrations that were
 * not all applied. Worker isolates then disagree about which columns exist:
 * Firebase sign-in inserts last_login_at, alias create inserts notes and
 * expiry columns, and a missing column becomes "Internal server error".
 *
 * Each statement is safe to run from every isolate. Duplicate-column errors
 * are ignored. Anything else is rethrown so a missing table is not hidden.
 */

let ready = null;

const STATEMENTS = [
    'ALTER TABLE users ADD COLUMN last_login_at TEXT',
    "ALTER TABLE aliases ADD COLUMN notes TEXT DEFAULT ''",
    "ALTER TABLE aliases ADD COLUMN category TEXT DEFAULT ''",
    'ALTER TABLE aliases ADD COLUMN expires_at TEXT',
    'ALTER TABLE aliases ADD COLUMN max_emails INTEGER',
    'ALTER TABLE aliases ADD COLUMN is_temporary INTEGER DEFAULT 0',
    'ALTER TABLE aliases ADD COLUMN bounce_count INTEGER DEFAULT 0',
    "ALTER TABLE sessions ADD COLUMN last_used_at TEXT",
    "ALTER TABLE sessions ADD COLUMN device_name TEXT DEFAULT ''",
    "ALTER TABLE sessions ADD COLUMN ip_address TEXT DEFAULT ''",
    'ALTER TABLE sessions ADD COLUMN revoked INTEGER DEFAULT 0',
];

function isSkippable(error, sql) {
    const message = String(error?.message || error || '').toLowerCase();
    if (message.includes('duplicate column') || message.includes('already exists')) return true;
    // Password sessions are unused (Google sign-in only). A missing sessions
    // table must not take down alias creation.
    if (sql.includes('ALTER TABLE sessions') && message.includes('no such table')) return true;
    return false;
}

async function applySchema(env) {
    if (!env?.DB) return;

    for (const sql of STATEMENTS) {
        try {
            await env.DB.prepare(sql).run();
        } catch (error) {
            if (!isSkippable(error, sql)) throw error;
        }
    }
}

/** Run the column repair once per isolate. Later requests reuse the result. */
export function ensureSchema(env) {
    if (!ready) {
        ready = applySchema(env).catch((error) => {
            ready = null;
            throw error;
        });
    }
    return ready;
}

/** Test hook. Production code never resets this. */
export function resetSchemaCache() {
    ready = null;
}
