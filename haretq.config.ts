import { defineHareTqConfig, type DatabaseSchema, type Kysely } from "./"

// example
export default defineHareTqConfig({
    dbPath: 'haretq.sqlite',
    restApi: {
        isAuthorized: async function (req: Request, db: Kysely<DatabaseSchema>): Promise<number | [statusCode: number, message: string]> {
            return 200
        },
        port: 3000
    }
})