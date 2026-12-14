import { test } from 'node:test';
import assert from 'node:assert/strict';

import { provisionFirebaseUser } from '../src/firebase-user.js';
import { ensureSchema, resetSchemaCache } from '../src/schema.js';

function createDb(users = []) {
    const applied = [];
    const db = {
        applied,
        users,
        prepare(sql) {
            const run = async (args) => {
                applied.push(sql);
                if (sql.startsWith('ALTER TABLE') && applied.filter((statement) => statement === sql).length > 1) {
                    throw new Error(`duplicate column name: ${sql}`);
                }
                if (sql.startsWith('INSERT INTO users')) {
                    const [id, email] = args;
                    if (users.some((user) => user.email === email || user.id === id)) {
                        throw new Error('UNIQUE constraint failed: users.email');
                    }
                    users.push({ id, email });
                }
            };
            const first = async (args) => {
                if (sql.includes('WHERE id = ?')) {
                    return users.find((user) => user.id === args[0]) || null;
                }
                if (sql.includes('WHERE email = ?')) {
                    return users.find((user) => user.email === args[0]) || null;
                }
                return null;
            };
            return {
                run: () => run([]),
                bind(...args) {
                    return {
                        run: () => run(args),
                        first: () => first(args),
                    };
                },
            };
        },
    };
    return { DB: db, applied, users };
}

test('schema repair adds each column once and ignores duplicates on the next isolate', async () => {
    resetSchemaCache();
    const env = createDb();
    await ensureSchema(env);
    const first = env.applied.length;
    assert.ok(first >= 8);
    resetSchemaCache();
    await ensureSchema(env);
    assert.equal(env.applied.length, first * 2);
});

test('a new Google user is stored under the Firebase uid', async () => {
    resetSchemaCache();
    const env = createDb();
    const id = await provisionFirebaseUser(env, 'firebase-uid-1', 'Person@Gmail.com');
    assert.equal(id, 'firebase-uid-1');
    assert.deepEqual(env.users, [{ id: 'firebase-uid-1', email: 'person@gmail.com' }]);
});

test('an existing inbox keeps its current user id instead of the Firebase uid', async () => {
    resetSchemaCache();
    const env = createDb([{ id: 'older-row', email: 'person@gmail.com' }]);
    const id = await provisionFirebaseUser(env, 'firebase-uid-1', 'person@gmail.com');
    assert.equal(id, 'older-row');
    assert.equal(env.users.length, 1);
});

test('a failed insert does not return a Firebase uid that was not stored', async () => {
    resetSchemaCache();
    const env = createDb();
    const original = env.DB.prepare;
    env.DB.prepare = (sql) => {
        const statement = original(sql);
        if (sql.startsWith('INSERT INTO users')) {
            return {
                bind() {
                    return { async run() { throw new Error('D1_ERROR: no such column: created_at'); } };
                },
            };
        }
        return statement;
    };
    const id = await provisionFirebaseUser(env, 'firebase-uid-1', 'person@gmail.com');
    assert.equal(id, null);
    assert.equal(env.users.length, 0);
});
