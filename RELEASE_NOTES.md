# EVG Observable 3.1.10

- Fixed deferred subscription cleanup during nested `next()` calls, including destruction during emission and cleanup when a subscriber error handler throws.
- Exposed `pause()` and `resume()` in the public subscription type. Custom objects typed as `ISubscriptionLike` must now provide both methods. `Collector` accepts objects that provide only `unsubscribe()`.
- Documented when `getValue()` updates and how `Observable.of()` and `Observable.in()` feed an existing observable.
- Added a runnable worker routing example to the repository.
