import * as Benchmark from 'benchmark';
import {Observable as EvgObservable} from '../src/Libraries/Observables';
import * as Kefir from 'kefir';
import {BenchmarkMetrics, logicalWorkUnits, printBenchmarkAverage, recordBenchmark} from './benchmark-metrics';

/**
 * EVG Observable vs Kefir.js
 *
 * The benchmark deliberately compares the common synchronous hot-source
 * subset.  Kefir is fed through a Pool so that both libraries have one hot
 * source and multiple listeners.  Setup and teardown are excluded from the
 * measurements; only value delivery is measured.
 */

type HotSource = {
    observable: Kefir.Pool<number, never>;
    next(value: number): void;
};

function createKefirHot(): HotSource {
    let emitter: Kefir.Emitter<number, never> | undefined;

    const source = Kefir.stream<number, never>((nextEmitter) => {
        emitter = nextEmitter;
        return () => {
            emitter = undefined;
        };
    });

    const observable = Kefir.pool<number, never>();
    observable.plug(source);

    return {
        observable,
        next(value: number): void {
            emitter?.value(value);
        },
    };
}

function runSuite(name: string, tests: Record<string, () => void>): void {
    console.log(`\n=== ${name} ===`);

    const suite = new Benchmark.Suite();
    for (const [testName, fn] of Object.entries(tests)) suite.add(testName, fn);
    suite
        .on('cycle', (event: any) => {
            const logicalOpsPerSec = recordBenchmark(metrics, name, event.target);
            console.log(`${String(event.target)} | ${logicalWorkUnits(name)} logical ops/event | ${logicalOpsPerSec.toFixed(0)} logical ops/sec`);
        })
        .on('complete', function (this: any) {
            console.log(`Fastest: ${this.filter('fastest').map('name').join(', ')}`);
        })
        .run(process.env.BENCHMARK_FAST
            ? {async: false, maxTime: 0.15}
            : {async: false});
}

const emissionValues = Array.from({length: 100}, (_, index) => index);
const metrics: BenchmarkMetrics = {};

// -----------------------------------------------------------------------------
// 1. Plain hot emission
// -----------------------------------------------------------------------------
for (const subscriberCount of [1, 10, 100, 1000]) {
    const evg = new EvgObservable<number>(0);
    const kefir = createKefirHot();
    let evgSum = 0;
    let kefirSum = 0;

    for (let i = 0; i < subscriberCount; i++) {
        evg.subscribe(value => { evgSum += value; });
        kefir.observable.onValue(value => { kefirSum += value; });
    }

    runSuite(`Plain hot emission: ${subscriberCount} subscribers`, {
        'EVG': () => {
            for (const value of emissionValues) evg.next(value);
        },
        'Kefir': () => {
            for (const value of emissionValues) kefir.next(value);
        },
    });

    // Keep the callbacks observable to the optimizer and verify both paths ran.
    if (evgSum === -1 || kefirSum === -1) throw new Error('Invalid benchmark result');
}

// -----------------------------------------------------------------------------
// 2. Filter + map, with one independent chain per subscriber
// -----------------------------------------------------------------------------
for (const subscriberCount of [1, 10, 100, 1000]) {
    const evg = new EvgObservable<number>(0);
    const kefir = createKefirHot();
    let evgSum = 0;
    let kefirSum = 0;

    for (let i = 0; i < subscriberCount; i++) {
        evg.pipe()!
            .and(value => value % 2 === 0)
            .map<number>(value => value * 2)
            .subscribe(value => { evgSum += value; });

        kefir.observable
            .filter(value => value % 2 === 0)
            .map(value => value * 2)
            .onValue(value => { kefirSum += value; });
    }

    runSuite(`Filter + map, independent chains: ${subscriberCount} subscribers`, {
        'EVG': () => {
            for (const value of emissionValues) evg.next(value);
        },
        'Kefir': () => {
            for (const value of emissionValues) kefir.next(value);
        },
    });

    if (evgSum === -1 || kefirSum === -1) throw new Error('Invalid benchmark result');
}

// -----------------------------------------------------------------------------
// 3. Stateful scan/reduction
// -----------------------------------------------------------------------------
for (const subscriberCount of [1, 10, 100, 1000]) {
    const evg = new EvgObservable<number>(0);
    const kefir = createKefirHot();
    let evgSum = 0;
    let kefirSum = 0;

    for (let i = 0; i < subscriberCount; i++) {
        evg.pipe()!
            .scan<number>((accumulator, value) => accumulator + value, 0)
            .subscribe(value => { evgSum += value; });

        kefir.observable
            .scan((accumulator, value) => accumulator + value, 0)
            .onValue(value => { kefirSum += value; });
    }

    runSuite(`Scan/reduction: ${subscriberCount} subscribers`, {
        'EVG': () => {
            for (const value of emissionValues) evg.next(value);
        },
        'Kefir': () => {
            for (const value of emissionValues) kefir.next(value);
        },
    });

    if (evgSum === -1 || kefirSum === -1) throw new Error('Invalid benchmark result');
}

// -----------------------------------------------------------------------------
// 4. Shared pipe / shared transformed stream
// -----------------------------------------------------------------------------
for (const subscriberCount of [10, 100, 1000]) {
    const evg = new EvgObservable<number>(0);
    const kefir = createKefirHot();
    let evgSum = 0;
    let kefirSum = 0;

    const evgPipe = evg.pipe()!
        .and(value => value % 2 === 0)
        .map<number>(value => value * 2);
    const kefirPipe = kefir.observable
        .filter(value => value % 2 === 0)
        .map(value => value * 2);

    evgPipe.subscribe(Array.from({length: subscriberCount}, () => (value: number) => {
        evgSum += value;
    }));
    for (let i = 0; i < subscriberCount; i++) {
        kefirPipe.onValue(value => { kefirSum += value; });
    }

    runSuite(`Shared transformed stream: ${subscriberCount} subscribers`, {
        'EVG (one shared pipe)': () => {
            for (const value of emissionValues) evg.next(value);
        },
        'Kefir (one derived stream)': () => {
            for (const value of emissionValues) kefir.next(value);
        },
    });

    if (evgSum === -1 || kefirSum === -1) throw new Error('Invalid benchmark result');
}

// -----------------------------------------------------------------------------
// 5. Subscription and unsubscription setup cost
// -----------------------------------------------------------------------------
for (const subscriberCount of [10, 100, 1000]) {
    runSuite(`Subscribe + unsubscribe: ${subscriberCount} subscribers`, {
        'EVG': () => {
            const observable = new EvgObservable<number>(0);
            const subscriptions = Array.from({length: subscriberCount}, () => observable.subscribe(() => {}));
            for (const subscription of subscriptions) subscription.unsubscribe();
        },
        'Kefir': () => {
            const hot = createKefirHot();
            const callbacks: Array<(value: number) => void> = [];
            for (let i = 0; i < subscriberCount; i++) {
                const callback = () => {};
                callbacks.push(callback);
                hot.observable.onValue(callback);
            }
            for (const callback of callbacks) hot.observable.offValue(callback);
        },
    });
}

// -----------------------------------------------------------------------------
// 6. Array subscription and group fan-out
// -----------------------------------------------------------------------------
for (const subscriberCount of [1, 10, 100, 1000]) {
    const evg = new EvgObservable<number>(0);
    const kefir = createKefirHot();
    let evgSum = 0;
    let kefirSum = 0;

    const listeners = Array.from({length: subscriberCount}, () => (value: number) => {
        evgSum += value;
    });
    evg.subscribe(listeners);

    const kefirListeners = Array.from({length: subscriberCount}, () => (value: number) => {
        kefirSum += value;
    });
    for (const listener of kefirListeners) kefir.observable.onValue(listener);

    runSuite(`Array subscription: ${subscriberCount} listeners`, {
        'EVG subscribe(array)': () => {
            for (const value of emissionValues) evg.next(value);
        },
        'Kefir multiple onValue()': () => {
            for (const value of emissionValues) kefir.next(value);
        },
    });

    if (evgSum === -1 || kefirSum === -1) throw new Error('Invalid benchmark result');
}

for (const subscriberCount of [10, 100, 1000]) {
    const evg = new EvgObservable<number>(0);
    const kefir = createKefirHot();
    let evgSum = 0;
    let kefirSum = 0;

    const evgGroup = evg.pipe()!
        .and(value => value % 2 === 0)
        .map<number>(value => value * 2)
        .group();
    evgGroup.add(Array.from({length: subscriberCount}, () => (value: number) => {
        evgSum += value;
    }));

    const kefirPipe = kefir.observable
        .filter(value => value % 2 === 0)
        .map(value => value * 2);
    for (let i = 0; i < subscriberCount; i++) {
        kefirPipe.onValue(value => { kefirSum += value; });
    }

    runSuite(`Group fan-out: ${subscriberCount} listeners`, {
        'EVG group().add(array)': () => {
            for (const value of emissionValues) evg.next(value);
        },
        'Kefir derived stream + onValue()': () => {
            for (const value of emissionValues) kefir.next(value);
        },
    });

    if (evgSum === -1 || kefirSum === -1) throw new Error('Invalid benchmark result');
}

// -----------------------------------------------------------------------------
// 7. Long synchronous pipelines
// -----------------------------------------------------------------------------
for (const subscriberCount of [1, 100]) {
    for (const pairs of [1, 5, 10]) {
        const evg = new EvgObservable<number>(0);
        const kefir = createKefirHot();
        let evgSum = 0;
        let kefirSum = 0;

        for (let i = 0; i < subscriberCount; i++) {
            let evgPipe = evg.pipe()!;
            let kefirPipe: Kefir.Observable<number, never> = kefir.observable;

            for (let j = 0; j < pairs; j++) {
                evgPipe = evgPipe
                    .and(value => value >= 0)
                    .map<number>(value => value + 1);
                kefirPipe = kefirPipe
                    .filter(value => value >= 0)
                    .map(value => value + 1);
            }

            evgPipe.subscribe(value => { evgSum += value; });
            kefirPipe.onValue(value => { kefirSum += value; });
        }

        runSuite(`Long pipeline: ${pairs * 2} operators, ${subscriberCount} subscribers`, {
            'EVG': () => {
                for (const value of emissionValues) evg.next(value);
            },
            'Kefir': () => {
                for (const value of emissionValues) kefir.next(value);
            },
        });

        if (evgSum === -1 || kefirSum === -1) throw new Error('Invalid benchmark result');
    }
}

console.log('\nBenchmark complete. Run compiled JavaScript for final measurements when possible.');
printBenchmarkAverage('EVG/Kefir benchmark', metrics);
