import type { BaseQueue } from "./queue"

export class Job<T extends (...args: any) => any> {

    protected _args!: Parameters<T>
    public get args(): Parameters<T> {
        return this._args
    }

    private _completedAt: Date | undefined
    public get completedAt(): Date | undefined {
        return this._completedAt
    }

    private _createdAt!: Date
    public get createdAt(): Date {
        return this._createdAt
    }

    private _id: number | undefined
    public get id(): number | undefined {
        return this._id
    }

    private _metadata: string | undefined
    public get metadata() : string | undefined {
        return this._metadata
    }
    

    private _priority: number | undefined
    public get priority(): number | undefined {
        return this._priority
    }
    
    private _queue!: BaseQueue<T>
    public get queue(): BaseQueue<T> {
        return this._queue
    }

    private _result: string | undefined
    public get result(): string | undefined {
        return this._result
    }

    private _retries!: number
    public get retries(): number {
        return this._retries
    }

    private _startedAt: Date | undefined
    public get startedAt(): Date | undefined {
        return this._startedAt
    }

    private _successful: boolean | undefined
    public get successful(): boolean | undefined {
        return this._successful
    }

    protected constructor() {}
}