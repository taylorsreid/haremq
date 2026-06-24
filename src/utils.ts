import type { Kysely } from "kysely"
import type { DatabaseSchema } from "./db"

export interface HareTqOptions {
    /**
     * 
     */
    dbPath: string

    /**
     * 
     */
    restApi?: {
        isAuthorized: (req: Request, db: Kysely<DatabaseSchema>) => Promise<number | [statusCode: number, message: string]>
        port: number
    }

    /**
     * 
     */
    dashboard?: boolean
}

export function defineHareTqConfig(hareTqOptions: HareTqOptions) {
    return hareTqOptions
}