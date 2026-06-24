import { Kysely, sql } from 'kysely'

export async function up(db: Kysely<any>): Promise<void> {
    await db.schema
        .createTable('queue')
        .ifNotExists()
        .addColumn('id', 'integer', col => col.primaryKey())
        .addColumn('name', 'text', col => col.unique().notNull())
        .addColumn('created_at', 'datetime', col => col.defaultTo(sql`CURRENT_TIMESTAMP`).notNull())
        .addColumn('fn_hash', 'text', col => col.notNull())
        .execute()

    await db.schema
        .createTable('local_task')
        .ifNotExists()
        .addColumn('id', 'integer', col => col.primaryKey())
        .addColumn('queue_id', 'integer', col => col.references('queue.id').onDelete('cascade').notNull())
        .addColumn('args', 'text', col => col.defaultTo('[]').notNull())
        .addColumn('created_at', 'datetime', col => col.defaultTo(sql`CURRENT_TIMESTAMP`).notNull())
        .addColumn('started_at', 'datetime')
        .addColumn('completed_at', 'datetime')
        .addColumn('successful', 'boolean')
        .addColumn('result', 'text')
        .addColumn('retries', 'integer', col => col.defaultTo(0).notNull())
        .addColumn('priority', 'integer')
        .addColumn('metadata', 'text')
        .execute()
}

export async function down(db: Kysely<any>): Promise<void> {
    await db.schema.dropTable('task').execute()
    await db.schema.dropTable('queue').execute()
}