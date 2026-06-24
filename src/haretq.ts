import { path as appRoot } from 'app-root-path';
import { Database as BunDatabase } from 'bun:sqlite';
import { promises as fs } from 'fs';
import { CompiledQuery, FileMigrationProvider, Kysely, Migrator } from "kysely";
import { BunSqliteDialect } from "kysely-bun-sqlite";
import path from 'path';
import type { DatabaseSchema } from './db';
import type { HareTqOptions } from './utils';

export class HareTQ {

    protected _db: Kysely<DatabaseSchema>
    public get db(): Kysely<DatabaseSchema> {
        return this._db
    }

    protected constructor(db: Kysely<DatabaseSchema>) {
        this._db = db
    }

    public static async init(hareTqOptions?: HareTqOptions): Promise<HareTQ> {

        // if argument hareTqOptions is undefined, load it from config file. otherwise throw
        try {
            hareTqOptions ??= (await import(appRoot + '/haretq.config.ts')).default
        }
        catch (error) {
            // TODO:
            throw error
        }


        const db: Kysely<DatabaseSchema> = new Kysely<DatabaseSchema>({
            dialect: new BunSqliteDialect({
                database: new BunDatabase(hareTqOptions!.dbPath),
                onCreateConnection: async (connection) => {
                    await connection.executeQuery(CompiledQuery.raw(`PRAGMA foreign_keys = ON;`))
                    await connection.executeQuery(CompiledQuery.raw(`PRAGMA journal_mode = WAL;`))
                }
            })
        })

        const migrator = new Migrator({
            db,
            provider: new FileMigrationProvider({
                fs,
                path,
                // This needs to be an absolute path.
                migrationFolder: import.meta.dir + '/db/migrations',
            })
        })

        const { error, results } = await migrator.migrateToLatest()

        results?.forEach((it) => {
            if (it.status === 'Success') {
                console.log(`HareMQ database migration "${it.migrationName}" was executed successfully.`)
            } else if (it.status === 'Error') {
                console.error(`HareMQ failed to execute database migration "${it.migrationName}"`)
            }
        })

        if (error) {
            console.error('Failed to migrate HareMQ database migrations')
            console.error(error)
            process.exit(1)
        }

        return new HareTQ(db)
    }
    
    public async shutdown(): Promise<void> {
        try {
            // TODO: await all pending queues/jobs
            return this._db.destroy()
        }
        catch (error) {
            return console.error(error)
        }
    }

}