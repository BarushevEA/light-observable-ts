import { ICollector, ISubscriptionLike } from "./Types";
type Unsubscribable = Pick<ISubscriptionLike, "unsubscribe">;
export declare class Collector implements ICollector {
    protected arr: Unsubscribable[];
    private killed;
    collect(...subscriptionLikeList: Unsubscribable[]): void;
    unsubscribe(subscriptionLike: Unsubscribable | undefined): void;
    unsubscribeAll(): void | null;
    size(): number;
    destroy(): void;
    get isDestroyed(): boolean;
}
export {};
