import type { InsertResult, Selectable } from 'kysely'
import type { LocalTaskTable } from './db'
import type { HareTQ } from './haretq'

export abstract class BaseQueue<T extends (...args: any) => any> {
    
    private _createdAt!: Date
    public get createdAt(): Date {
        return this._createdAt
    }
    protected set createdAt(value: Date) {
        this._createdAt = value
    }

    private _fn: T
    public get fn(): T {
        return this._fn
    }
    protected set fn(value: T) {
        this._fn = value
    }

    private _hareTq: HareTQ
    public get hareTq(): HareTQ {
        return this._hareTq
    }
    protected set hareTq(value: HareTQ) {
        this._hareTq = value
    }

    private _id!: number
    public get id(): number {
        return this._id
    }
    protected set id(value: number ) {
        this._id = value
    }

    private _init: Promise<void>
    protected get init(): Promise<void> {
        return this._init
    }
    protected set init(value: Promise<void>) {
        this._init = value
    }

    private _name: string
    public get name(): string {
        return this._name
    }
    protected set name(value: string) {
        this._name = value
    }

    private _state!: 'working' | 'paused' | 'idle'
    public get state(): 'working' | 'paused' | 'idle' {
        return this._state
    }
    protected set state(value: 'working' | 'paused' | 'idle') {
        this._state = value
    }

    constructor(hareJq: HareTQ, name: string, fn: T, policies?: {
        // TODO: implement these options
        delayBetweenTasks?: number
        deleteCompleted?: {
            interval: number,
            condition: (task: Selectable<LocalTaskTable>) => Promise<void>
        }
        deleteFailed?: number
    }) {
        this._hareTq = hareJq
        this._name = name
        this._fn = fn
        this._init = new Promise(async (resolve) => {
            // 
            const queueResult = await this.hareTq.db
                .selectFrom('queue')
                .selectAll()
                .where('name', '=', name)
                .executeTakeFirst()

            // 
            const fnHash: string = Bun.hash.rapidhash(fn.toString()).toString()

            //
            if (!queueResult) {
                const returned = (await this.hareTq.db
                    .insertInto('queue')
                    .values({
                        fn_hash: fnHash,
                        name,
                    })
                    .returning(['id as id', 'created_at as created_at'])
                    .executeTakeFirst())!
                this.id = returned.id
                this.createdAt = returned.created_at
            }
            else {
                this.id = queueResult.id
                this.createdAt = queueResult.created_at
            }

            // 
            const taskResults = await this.hareTq.db
                .selectFrom('local_task')
                .selectAll()
                .where('queue_id', '=', this.id)
                .where('completed_at', 'is', null)
                .execute()
            
            // prevent a queue from having its function reassigned while there's pending tasks
            if (queueResult && taskResults.length > 0 && queueResult.fn_hash !== fnHash) {
                throw new Error(`TODO: MISMATCH`)
            }

            this.state = taskResults.length > 0 ? 'paused' : 'idle'
            resolve()
        })
    }

    public async addTask(taskInfo: {
        args: Parameters<T>
        metadata?: string
        priority?: number
        retries?: number
    }): Promise<InsertResult> {
        await this.init
        if (typeof taskInfo.retries !== 'undefined' && taskInfo.retries < 0) {
            throw new RangeError('TODO:')
        }
        return this.hareTq.db
            .insertInto('local_task')
            .values({
                queue_id: this.id,
                args: JSON.stringify(taskInfo.args),
                metadata: taskInfo.metadata
            })
            .executeTakeFirst()
    }

    public async start(): Promise<void> {
        await this.init // ensure all class is properly instantiated before continuing
        const nextTask = await this.getNextTask()
        if (nextTask) {
            this._state = 'working'
            try {
                // TODO:
                // nexttask.started_at
                this.fn(...JSON.parse(nextTask.args))
            }
            catch (error) {
                // currenttask['_retries']++
                this.onFailure(nextTask, error)
                console.log(error)
            }
        }
        else {
            this._state = 'idle'
        }

        // TODO:
        // if (this.tasks.length > 0 && this.state !== 'paused') {
        //     return this.start()
        // }
    }

    public pause() {
        this.state = 'paused'
    }

    public  delete() {
        
    }

    protected abstract _getNextTask(): Promise<Selectable<LocalTaskTable> | undefined>
    protected abstract _onEmpty(): Promise<void>
    protected abstract _onFailure(failedTask: Selectable<LocalTaskTable>, error: unknown): Promise<void>

    public async getNextTask(): Promise<Selectable<LocalTaskTable> | undefined> {
        await this.init
        return this._getNextTask()
    }

    public async onEmpty(): Promise<void> {
        await this.init
        return this._onEmpty()
    }

    public async onFailure(failedTask: Selectable<LocalTaskTable>, error: unknown): Promise<void> {
        await this.init
        return this._onFailure(failedTask, error)
    }

}

export abstract class FIFOQueue<T extends (...args: any) => any> extends BaseQueue<T> {
    protected override _getNextTask(): Promise<Selectable<LocalTaskTable> | undefined> {
        return this.hareTq.db
            .selectFrom('local_task')
            .selectAll()
            .where('started_at', 'is', null)
            .orderBy('created_at', 'asc')
            .limit(1)
            .executeTakeFirst()
    }
}

export abstract class LIFOQueue<T extends (...args: any) => any> extends BaseQueue<T> {
    protected override _getNextTask(): Promise<Selectable<LocalTaskTable> | undefined> {
        return this.hareTq.db
            .selectFrom('local_task')
            .selectAll()
            .where('started_at', 'is', null)
            .orderBy('created_at', 'desc')
            .limit(1)
            .executeTakeFirst()
    }
}

export abstract class LowestPriorityFirstQueue<T extends (...args: any) => any> extends BaseQueue<T> {
    protected override _getNextTask(): Promise<Selectable<LocalTaskTable> | undefined> {
        return this.hareTq.db
            .selectFrom('local_task')
            .selectAll()
            .where('started_at', 'is', null)
            .orderBy('priority', 'asc')
            .orderBy('created_at', 'asc')
            .limit(1)
            .executeTakeFirst()
    }
}

export abstract class HighestPriorityFirstQueue<T extends (...args: any) => any> extends BaseQueue<T> {
    protected override _getNextTask(): Promise<Selectable<LocalTaskTable> | undefined> {
        return this.hareTq.db
            .selectFrom('local_task')
            .selectAll()
            .where('started_at', 'is', null)
            .orderBy('priority', 'desc')
            .orderBy('created_at', 'asc')
            .limit(1)
            .executeTakeFirst()
    }
}