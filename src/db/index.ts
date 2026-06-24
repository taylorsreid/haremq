import { type Generated } from "kysely";

export interface DatabaseSchema {
    queue: QueueTable
    local_task: LocalTaskTable
}

export interface QueueTable {
    id: Generated<number>
    name: string
    created_at: Generated<Date>
    fn_hash: string
}

export interface LocalTaskTable {
    id: Generated<number>
    queue_id: number
    args: string
    created_at: Generated<Date>
    started_at: Date | null
    completed_at: Date | null
    successful: boolean | null
    result: string | null
    retries: Generated<number>
    priority: number | null
    metadata: string | null
}