/**
 * Link a verified Firebase user to exactly one users row.
 *
 * Never return a Firebase uid that is not stored. Alias rows reference
 * users(id); handing back an id that failed to insert is what turns
 * "Continue with Google" into an internal server error on create.
 */

import { ensureSchema } from './schema.js';

async function touchLogin(env, userId) {
    try {
        const now = new Date().toISOString();
        const staleBefore = new Date(Date.now() - 5 * 60 * 1000).toISOString();
        await env.DB.prepare(
            'UPDATE users SET last_login_at = ? WHERE id = ? AND (last_login_at IS NULL OR last_login_at < ?)'
        ).bind(now, userId, staleBefore).run();
    } catch {
        // Login time is bookkeeping. A failed update must not block sign-in.
    }
}

async function findById(env, id) {
    return env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(id).first();
}

async function findByEmail(env, email) {
    return env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
}

/**
 * @returns {Promise<string|null>} the users.id to use for this person, or null
 * when no row could be stored (caller must treat that as unauthorized).
 */
export async function provisionFirebaseUser(env, firebaseUid, email) {
    await ensureSchema(env);

    const normalized = String(email || '').trim().toLowerCase();
    if (!firebaseUid || !normalized) return null;

    const byId = await findById(env, firebaseUid);
    if (byId) {
        await touchLogin(env, byId.id);
        return byId.id;
    }

    const byEmail = await findByEmail(env, normalized);
    if (byEmail) {
        // Same inbox already has a row (an older id). Keep that row so aliases
        // stay on one account instead of a second Firebase id with no parent.
        await touchLogin(env, byEmail.id);
        return byEmail.id;
    }

    const now = new Date().toISOString();
    try {
        await env.DB.prepare(
            "INSERT INTO users (id, email, password_hash, salt, created_at) VALUES (?, ?, 'firebase', 'firebase', ?)"
        ).bind(firebaseUid, normalized, now).run();
    } catch (error) {
        const racedById = await findById(env, firebaseUid);
        if (racedById) return racedById.id;
        const racedByEmail = await findByEmail(env, normalized);
        if (racedByEmail) return racedByEmail.id;
        console.error('Firebase user insert failed:', error?.message || error);
        return null;
    }

    const created = await findById(env, firebaseUid);
    if (!created) return null;
    await touchLogin(env, created.id);
    return created.id;
}
