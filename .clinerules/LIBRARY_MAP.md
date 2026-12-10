# EVG Observable repository map

Start with the task table, then open the relevant source and test. Contracts below are verified against source at `d45c184` (no source changes since `19b90c8`). If you modify anything under `src/Libraries/Observables/`, re-verify the affected contract before relying on it. Paths are relative to the repository root.

## Where to start

Source filenames in this table are under `src/Libraries/Observables/`.

| Task | Start with | Nearest check |
|---|---|---|
| Change a pipe operator | `Pipe.ts` | Operator suites such as `test/Take.unit.test.ts`, `test/Debounce.unit.test.ts`, or `test/Observable.pipe.unit.test.ts` |
| Change pipe OR logic | `AbstractSwitchCase.ts` and `Pipe.ts` | `test/Observable.pipe.switchCase.unit.test.ts` |
| Change inbound filters | `FilterCollection.ts` and `AbstractSwitchCase.ts` | `test/Filter.unit.test.ts` |
| Change delivery, unsubscribe, or destroy | `Observable.ts` and `SubscribeObject.ts` | `test/Observable.reentrant.unit.test.ts`, `test/Observable.lifecycle.unit.test.ts` |
| Change pause or resume | `SubscribeObject.ts` | `test/Observable.subscribe.unit.test.ts`, `test/OrderedObservable.unit.test.ts` |
| Change observable-to-observable routing | `FunctionLibs.ts` (`getListener`, `wrapListener`) | `test/Observable.pipe.obs.unit.test.ts` |
| Change groups | `Pipe.ts` (`group`) and `SubscribeObject.ts` (`add`, `send`) | `test/Group.unit.test.ts` |
| Change subscriber ordering | `OrderedObservable.ts` and `OrderedSubscribeObject.ts` | `test/OrderedObservable.unit.test.ts` |
| Change batch input | `Observable.ts` (`of`, `in`) | `test/Observable.stream.unit.test.ts`, `test/Observable.in.unit.test.ts` |
| Change bulk subscription management | `Collector.ts` | `test/Collector.unit.test.ts` |
| Change public types or exports | `index.ts`, then `SubscriptionTypes.ts`, `PipeTypes.ts`, `FilterTypes.ts`, or `CoreTypes.ts` | `npx tsc --noEmit -p tsconfig.json` |
| Change packaging or build output | `package.json`, `tsconfig.json`, `.npmignore`, `src/browser-entry.ts` | Build in a disposable checkout and inspect the packed files |

## Event flow

```text
next(value) → lifecycle and subscription guards → inbound filters → store _value
            → SubscribeObject.send() → pause check → direct listener or pipe → listener(s)
```

`getListener` adapts a function, an object with `next()`, or an array of either to a listener. A target observable receives the value through its own `next()`. Fan-out to several targets — each applying its own inbound filter and pipe — is shown in `examples/worker-routing.ts`.

## Entry points and artifacts

- `src/Libraries/Observables/index.ts` exports `Observable`, `OrderedObservable`, `Collector`, two array-removal utilities, and the two subscription handle types; `Types.ts` is the internal barrel for the domain type files.
- `package.json` points consumers to generated artifacts (`src/outLib/`, `src/outLib-esm/index.mjs`) — release outputs; verify behavior against the source entry point.
- `src/browser-entry.ts` exposes the three classes on `window`; its generated IIFE is `repo/evg_observable.js`.

## Contracts to preserve

- **State and batch input.** `next()` returns early when destroyed, disabled, without subscription entries, or when an inbound filter rejects the value. A bare `pipe()` already adds an entry. Accepted values update `_value` before delivery, even if a downstream pipe rejects them or a handle is paused. `getValue()` returns the initial value before any accepted emission and `undefined` after destruction. `of()` feeds array elements to `next()` in order. `in()` feeds tuples for own enumerable string keys.
- **Subscription delivery.** `SubscribeObject.send()` invokes an ordinary listener directly. Piped delivery runs `Pipe.processChain()` and `runChain()`. `group()` runs a shared pipe and dispatches its result through `groupListener` with per-listener error handlers. `pause()` skips new sends to that handle, and `resume()` continues with future sends. A continuation already scheduled by `debounce()` runs through `runChain()` directly and bypasses the pause check in `send()`.
- **Nested emission and removal.** `next()` captures the array length and iterates the live `subs` array. `SubscribeObject.unsubscribe()` clears its timer and deactivates the handle immediately. `Observable.unSubscribe()` queues removal in `trash` while emission is active. `next()` decrements emission depth in `finally`, and physical removal waits for depth zero, including when an error handler throws. Setting `order` sorts the live array in place. Treat changes to ordering during delivery as a separate case to test.
- **Bulk cleanup.** `unsubscribeAll()` cancels current debounce timers and defers array removal during emission. `destroy()` immediately blocks new emissions. It clears timers and subscriber entries immediately outside emission or on exit from the outermost emission. An already running loop can continue to visit entries until it exits.
- **Operator control flow.** `once()` and `take(n)` deliver their final value before auto-unsubscribing. `unsubscribeBy()` stops on the triggering value before delivering it. `and()` drops a value without unsubscribing. `choice().or()` short-circuits at the first match. `debounce()` replaces its timer and resumes at the next operator. `map<K>()` returns a pipe setup rather than an observable. Sort direction methods belong to `OrderedObservable`, and its handles expose `order`.

## Environment

- `node` is not on `PATH` in this environment. A working Node v24.19.0 installation ships with JetBrains WebStorm 2026.3 at the repository-root-relative path `../../Library/Application Support/JetBrains/WebStorm2026.3/node/versions/24.19.0/bin/node`. The path contains a space — quote it in shell commands. Run local tools through it, for example: `NODE="../../Library/Application Support/JetBrains/WebStorm2026.3/node/versions/24.19.0/bin/node"; "$NODE" node_modules/.bin/ts-node <script.ts>`.
- `ts-node` 10.9.2 and `@types/node` are installed locally in `node_modules/`.

## Verification commands

- One suite: `npx mocha test/Observable.reentrant.unit.test.ts`. Mocha loads `register.js` via `.mocharc.json`.
- All suites with coverage: `npm test`. Tests run with `transpileOnly: true`, so use `npx tsc --noEmit -p tsconfig.json` to check source types.
- Bundle separately: `npm run build:esm` and `npm run bundle` write the ESM and browser artifacts respectively.
- **Run `npm run build` only in a disposable release checkout.** It builds CommonJS with declarations and ESM, then invokes `npm run remove`, which deletes `src/Libraries/`, `test/`, and the root test and TypeScript configuration files. The browser bundle is built separately. Use `npm pack --dry-run --ignore-scripts` to inspect the resulting package.
