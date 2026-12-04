import {
    IAddFilter,
    IErrorCallback,
    IFilterSetup,
    IObserver,
    ISetup,
    IStream,
    ISubscribeGroup,
    ISubscribeObject,
    ISubscriptionLike
} from "./Types";
import {deleteFromArray} from "./FunctionLibs";
import {SubscribeObject} from "./SubscribeObject";
import {FilterCollection} from "./FilterCollection";

/**
 * Observable is a generic class that represents an entity capable of emitting values
 * over time to subscribers. It provides mechanisms for managing subscribers and controlling
 * the flow of emitted data through filters and utility functions.
 *
 * @template T The type of the data managed by the Observable.
 *
 * Implements:
 * - IObserver<T>: For observing value changes.
 * - IStream<T>: For emitting streams of values.
 * - IAddFilter<T>: For adding and managing filters in the value processing.
 *
 * The Observable class provides the following key features:
 *
 * - Allows subscribers to listen for emitted values.
 * - Provides methods for enabling/disabling value emissions.
 * - Supports applying filters to process or validate values before emission.
 * - Allows streaming multiple values sequentially.
 * - Supports safe termination of resources through unsubscription and destruction.
 * - Handles asynchronous cleanup when active operations are in progress.
 */
export class Observable<T> implements IObserver<T>, IStream<T>, IAddFilter<T> {
    protected subs: ISubscribeObject<T>[] = [];
    protected enabled: boolean = true;
    protected killed = false;
    protected process: number = 0;
    protected trash: ISubscriptionLike[] = [];
    protected filters = new FilterCollection<T>();
    protected _value: T | null;

    constructor(value: T | null = null) {
        this._value = value;
    }

    /**
     * Returns the inbound filter setup for this Observable.
     * Optionally registers an error handler for filter chain errors.
     *
     * @param {IErrorCallback} [errorHandler] - An optional error handler callback for filter chain errors.
     * @return {IFilterSetup<T>} The filter setup object for chaining filter conditions.
     */
    addFilter(errorHandler?: IErrorCallback): IFilterSetup<T> {
        if (errorHandler) this.filters.addErrorHandler(errorHandler);
        return this.filters;
    }

    /**
     * Disables the current instance or functionality associated with this method.
     * Updates the internal state to reflect that it is no longer active or enabled.
     *
     * @return {void} This method does not return a value.
     */
    disable(): void {
        this.enabled = false;
    }

    /**
     * Enables the current feature or functionality by setting its state to active.
     * Updates the internal state to indicate that it is enabled.
     *
     * @return {void} No return value.
     */
    enable(): void {
        this.enabled = true;
    }

    /**
     * Indicates whether the current object or feature is enabled.
     *
     * @return {boolean} Returns true if enabled, otherwise false.
     */
    get isEnable(): boolean {
        return this.enabled;
    }

    /**
     * Processes the given value and sends it to all subscribers, respecting the enabled status, filters, and processing state.
     *
     * @param {T} value - The value to be processed and passed to subscribers.
     * @return {void} This method does not return a value.
     */
    public next(value: T): void {
        if (this.killed || !this.enabled || !this.subs.length) return;
        if (!!this.filters.chain.length && !this.filters.processChain(value).isOK) return;

        this._value = value;

        try {
            this.process++;
            const subs = this.subs;
            const len = subs.length;
            for (let i = 0; i < len; i++) subs[i].send(value);
        } finally {
            this.process--;

            if (this.killed && this.process === 0) {
                this.clearDebounceTimers();
                this._value = null;
                this.subs.length = 0;
                this.trash.length = 0;
            } else {
                this.trash.length && this.clearTrash();
            }
        }
    }

    /**
     * Emits array elements one by one. Mirrors for...of semantics.
     *
     * @param {T[]} values - An array of values to be emitted individually.
     * @return {void} This method does not return a value.
     */
    of(values: T[]): void {
        if (this.killed) return;
        if (!this.enabled) return;

        for (let i = 0; i < values.length; i++) this.next(values[i]);
    }

    /**
     * Emits object key-value pairs one by one as [key, value] tuples. Mirrors for...in semantics.
     *
     * @template K - The type of the object keys.
     * @template V - The type of the object values.
     * @param {Record<K, V>} obj - An object whose entries will be emitted as [key, value] tuples.
     * @return {void} This method does not return a value.
     */
    in<K extends string | number | symbol, V>(obj: Record<K, V>): void {
        if (this.killed) return;
        if (!this.enabled) return;

        for (const key in obj) {
            if (Object.hasOwn(obj, key)) {
                this.next([key, obj[key]] as any as T);
            }
        }
    }

    /**
     * Clears all items in the `trash` array by unsubscribing each item and resetting the array length to zero.
     *
     * @return {void} No return value.
     */
    private clearTrash(): void {
        if (this.process > 0) return;
        const length = this.trash.length;

        for (let i = 0; i < length; i++) this.unSubscribe(this.trash[i]);

        this.trash.length = 0;
    }

    /**
     * Unsubscribes the provided listener by removing it from the subscribers' list
     * or marking it for cleanup if the process is currently active.
     *
     * @param {ISubscriptionLike} listener - The subscription listener to be unsubscribed.
     * @return {void} No return value.
     */
    public unSubscribe(listener: ISubscriptionLike): void {
        if (this.killed) return;
        if ((this.process > 0) && listener) {
            this.trash.push(listener);
            return;
        }
        this.subs && !deleteFromArray(this.subs, listener);
    }

    /**
     * Cleans up resources and terminates any ongoing processes or subscriptions associated with the instance.
     *
     * Sets the internal state to indicate it has been destroyed. If called during emission (process > 0),
     * physical cleanup is deferred until the current next() completes — all subscribers receive the current value,
     * then resources are freed synchronously.
     *
     * @return {void} Does not return any value.
     */
    public destroy(): void {
        if (this.killed) return;
        this.killed = true;

        if (this.process === 0) {
            this.clearDebounceTimers();
            this._value = null;
            this.subs.length = 0;
        }

    }

    /**
     * Unsubscribes from all active subscriptions by clearing the subscriptions list.
     * Prevents further operations if the instance has already been marked as killed.
     * Safe to call during next() - uses deferred cleanup mechanism.
     *
     * @return {void} Does not return a value.
     */
    public unsubscribeAll(): void {
        if (this.killed) return;
        if (this.process > 0) {
            // Defer removal until next() completes
            this.clearDebounceTimers();
            const subs = this.subs;
            for (let i = 0; i < subs.length; i++) this.trash.push(subs[i]);
            return;
        }
        this.clearDebounceTimers();
        this.subs.length = 0;
    }

    /**
     * Clears pending debounce timers on all subscribers to prevent memory leaks.
     */
    protected clearDebounceTimers(): void {
        const subs = this.subs;
        for (let i = 0; i < subs.length; i++) clearTimeout((<any>subs[i]).flow.debounceTimer);
    }

    /**
     * Retrieves the current value if the instance is active.
     * If the instance is marked as killed, undefined is returned.
     *
     * @return {T | undefined} The current value or undefined if the instance is killed.
     */
    public getValue(): T | undefined {
        if (this.killed) return undefined;
        return this._value!;
    }

    /**
     * Calculates and returns the size based on the current state.
     *
     * @return {number} The size, which is the number of subscriptions if not killed; otherwise, 0.
     */
    public size(): number {
        if (this.killed) return 0;
        return this.subs.length;
    }

    /**
     * Subscribes an observer to this instance, monitoring its changes and handling errors if any.
     *
     * @param observer The observer object that implements the ISubscribeGroup interface which will be subscribed.
     * @param errorHandler Optional callback function to handle errors encountered during the subscription process.
     * @return An object implementing the ISubscriptionLike interface that represents the subscription,
     *         or undefined if the subscription is not successful.
     */
    public subscribe(observer: ISubscribeGroup<T>, errorHandler?: IErrorCallback): ISubscriptionLike {
        const subscribeObject = new SubscribeObject(this, false);
        if (this.killed || !this.isListener(observer)) return subscribeObject;
        this.addObserver(subscribeObject, observer, errorHandler);
        return subscribeObject;
    }

    /**
     * Adds an observer to the subscribe object and associates it with a potential error handler.
     * The subscribe object is added to the list of subscriptions for tracking purposes.
     *
     * @param {SubscribeObject<T>} subscribeObject - The object that manages the subscription to observers.
     * @param {ISubscribeGroup<T>} observer - The observer to be subscribed to the subscribe object.
     * @param {IErrorCallback} [errorHandler] - Optional error handler callback to handle errors during subscription.
     * @return {void} This method does not return a value.
     */
    protected addObserver(subscribeObject: SubscribeObject<T>, observer: ISubscribeGroup<T>, errorHandler?: IErrorCallback) {
        subscribeObject.subscribe(observer, errorHandler);
        this.subs.push(subscribeObject);
    }

    /**
     * Determines if the provided object is a valid listener.
     *
     * @param listener An instance of ISubscribeGroup of type T to validate as a listener.
     * @return Returns true if the provided listener is valid and the object is not marked as killed; otherwise, returns false.
     */
    protected isListener(listener: ISubscribeGroup<T>): boolean {
        if (this.killed) return false;
        return !!listener;
    }

    /**
     * Handles the creation and management of a SubscribeObject if the current instance is active.
     * It returns an `ISetup<T>` object to allow additional configurations or operations.
     * If the instance is in a "killed" state, it will not proceed and returns undefined.
     *
     * @return {ISetup<T> | undefined} The created SubscribeObject wrapped in an ISetup<T> interface if the instance is active, otherwise undefined.
     */
    pipe(): ISetup<T> {
        if (this.killed) return <any>undefined;
        const subscribeObject = new SubscribeObject(this, true);
        this.subs.push(subscribeObject);
        return subscribeObject;
    }

    /**
     * Determines if the object has been destroyed.
     *
     * @return {boolean} True if the object is destroyed, false otherwise.
     */
    get isDestroyed(): boolean {
        return this.killed;
    }
}
