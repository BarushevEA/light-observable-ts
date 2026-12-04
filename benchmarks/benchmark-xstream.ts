import * as Benchmark from 'benchmark';
import xs from 'xstream';
import {Observable as EvgObservable} from '../src/Libraries/Observables';
import {BenchmarkMetrics, logicalWorkUnits, printBenchmarkAverage, recordBenchmark} from './benchmark-metrics';

/**
 * EVG Observable vs xstream.
 * xstream is hot-only, so xs.create() is a direct hot-source comparison.
 */

type Listener<T> = {next(value: T): void; error(): void; complete(): void};

function subscribeX<T>(stream: xs<T>, next: (value: T) => void): Listener<T> {
    const listener: Listener<T> = {next, error: () => {}, complete: () => {}};
    stream.addListener(listener);
    return listener;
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
        .run({async: false});
}

const values = Array.from({length: 100}, (_, index) => index);
const metrics: BenchmarkMetrics = {};

// -----------------------------------------------------------------------------
// 1. Plain hot emission
// -----------------------------------------------------------------------------
for (const subscriberCount of [1, 10, 100, 1000]) {
    const evg = new EvgObservable<number>(0);
    const stream = xs.create<number>();
    let evgSum = 0;
    let xstreamSum = 0;

    for (let i = 0; i < subscriberCount; i++) {
        evg.subscribe(value => { evgSum += value; });
        subscribeX(stream, value => { xstreamSum += value; });
    }

    runSuite(`Plain hot emission: ${subscriberCount} subscribers`, {
        'EVG': () => { for (const value of values) evg.next(value); },
        'xstream': () => { for (const value of values) stream.shamefullySendNext(value); },
    });

    if (evgSum === -1 || xstreamSum === -1) throw new Error('Invalid benchmark result');
}

// -----------------------------------------------------------------------------
// 2. Filter + map, independent chain per subscriber
// -----------------------------------------------------------------------------
for (const subscriberCount of [1, 10, 100, 1000]) {
    const evg = new EvgObservable<number>(0);
    const stream = xs.create<number>();
    let evgSum = 0;
    let xstreamSum = 0;

    for (let i = 0; i < subscriberCount; i++) {
        evg.pipe()!
            .and(value => value % 2 === 0)
            .map<number>(value => value * 2)
            .subscribe(value => { evgSum += value; });

        subscribeX(
            stream.filter(value => value % 2 === 0).map(value => value * 2),
            value => { xstreamSum += value; },
        );
    }

    runSuite(`Filter + map, independent chains: ${subscriberCount} subscribers`, {
        'EVG': () => { for (const value of values) evg.next(value); },
        'xstream': () => { for (const value of values) stream.shamefullySendNext(value); },
    });

    if (evgSum === -1 || xstreamSum === -1) throw new Error('Invalid benchmark result');
}

// -----------------------------------------------------------------------------
// 3. Scan/reduction (xstream fold)
// -----------------------------------------------------------------------------
for (const subscriberCount of [1, 10, 100, 1000]) {
    const evg = new EvgObservable<number>(0);
    const stream = xs.create<number>();
    let evgSum = 0;
    let xstreamSum = 0;

    for (let i = 0; i < subscriberCount; i++) {
        evg.pipe()!
            .scan<number>((accumulator, value) => accumulator + value, 0)
            .subscribe(value => { evgSum += value; });

        subscribeX(
            stream.fold((accumulator, value) => accumulator + value, 0),
            value => { xstreamSum += value; },
        );
    }

    runSuite(`Scan/fold: ${subscriberCount} subscribers`, {
        'EVG': () => { for (const value of values) evg.next(value); },
        'xstream': () => { for (const value of values) stream.shamefullySendNext(value); },
    });

    if (evgSum === -1 || xstreamSum === -1) throw new Error('Invalid benchmark result');
}

// -----------------------------------------------------------------------------
// 4. Shared transformed stream
// -----------------------------------------------------------------------------
for (const subscriberCount of [10, 100, 1000]) {
    const evg = new EvgObservable<number>(0);
    const stream = xs.create<number>();
    let evgSum = 0;
    let xstreamSum = 0;

    const evgGroup = evg.pipe()!
        .and(value => value % 2 === 0)
        .map<number>(value => value * 2)
        .group();
    evgGroup.add(Array.from({length: subscriberCount}, () => (value: number) => {
        evgSum += value;
    }));

    const shared = stream.filter(value => value % 2 === 0).map(value => value * 2);
    for (let i = 0; i < subscriberCount; i++) {
        subscribeX(shared, value => { xstreamSum += value; });
    }

    runSuite(`Shared transformed stream: ${subscriberCount} subscribers`, {
        'EVG group().add(array)': () => { for (const value of values) evg.next(value); },
        'xstream shared stream': () => { for (const value of values) stream.shamefullySendNext(value); },
    });

    if (evgSum === -1 || xstreamSum === -1) throw new Error('Invalid benchmark result');
}

// -----------------------------------------------------------------------------
// 5. Array listeners and long independent pipelines
// -----------------------------------------------------------------------------
for (const subscriberCount of [1, 10, 100, 1000]) {
    const evg = new EvgObservable<number>(0);
    const stream = xs.create<number>();
    let evgSum = 0;
    let xstreamSum = 0;

    evg.subscribe(Array.from({length: subscriberCount}, () => (value: number) => {
        evgSum += value;
    }));
    for (let i = 0; i < subscriberCount; i++) {
        subscribeX(stream, value => { xstreamSum += value; });
    }

    runSuite(`Array listeners: ${subscriberCount}`, {
        'EVG subscribe(array)': () => { for (const value of values) evg.next(value); },
        'xstream multiple listeners': () => { for (const value of values) stream.shamefullySendNext(value); },
    });

    if (evgSum === -1 || xstreamSum === -1) throw new Error('Invalid benchmark result');
}

for (const subscriberCount of [1, 100]) {
    for (const pairs of [1, 5, 10]) {
        const evg = new EvgObservable<number>(0);
        const stream = xs.create<number>();
        let evgSum = 0;
        let xstreamSum = 0;

        for (let i = 0; i < subscriberCount; i++) {
            let evgPipe = evg.pipe()!;
            let xstreamPipe = stream;
            for (let j = 0; j < pairs; j++) {
                evgPipe = evgPipe.and(value => value >= 0).map<number>(value => value + 1);
                xstreamPipe = xstreamPipe.filter(value => value >= 0).map(value => value + 1);
            }
            evgPipe.subscribe(value => { evgSum += value; });
            subscribeX(xstreamPipe, value => { xstreamSum += value; });
        }

        runSuite(`Long pipeline: ${pairs * 2} operators, ${subscriberCount} subscribers`, {
            'EVG': () => { for (const value of values) evg.next(value); },
            'xstream': () => { for (const value of values) stream.shamefullySendNext(value); },
        });

        if (evgSum === -1 || xstreamSum === -1) throw new Error('Invalid benchmark result');
    }
}

console.log('\nxstream benchmark complete.');
printBenchmarkAverage('EVG/xstream benchmark', metrics);
