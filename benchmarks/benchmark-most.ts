import * as Benchmark from 'benchmark';
import {Observable as EvgObservable} from '../src/Libraries/Observables';
import * as Most from 'most';
import {BenchmarkMetrics, logicalWorkUnits, printBenchmarkAverage, recordBenchmark} from './benchmark-metrics';

/**
 * EVG Observable vs Most.js.
 *
 * Most is primarily a scheduled stream library, so this benchmark uses a
 * manually driven Source and multicast() to compare the common hot,
 * synchronous delivery path. Scheduler/time-based operators are intentionally
 * excluded from ops/sec measurements.
 */

type HotSource = {
    stream: Most.Stream<number>;
    next(value: number): void;
};

function createMostHot(): HotSource {
    let sink: Most.Sink<number> | undefined;

    const source = new Most.Stream<number>({
        run(nextSink: Most.Sink<number>): Most.Disposable<any> {
            sink = nextSink;
            return {
                dispose(): void {
                    sink = undefined;
                },
            };
        },
    });

    return {
        stream: source.multicast(),
        next(value: number): void {
            sink?.event(Date.now(), value);
        },
    };
}

function subscribeMost(stream: Most.Stream<number>, listener: (value: number) => void): Most.Subscription<number> {
    return stream.subscribe({
        next: listener,
        error: () => {},
        complete: () => {},
    });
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
    const most = createMostHot();
    let evgSum = 0;
    let mostSum = 0;

    for (let i = 0; i < subscriberCount; i++) {
        evg.subscribe(value => { evgSum += value; });
        subscribeMost(most.stream, value => { mostSum += value; });
    }

    runSuite(`Plain hot emission: ${subscriberCount} subscribers`, {
        'EVG': () => { for (const value of values) evg.next(value); },
        'Most': () => { for (const value of values) most.next(value); },
    });

    if (evgSum === -1 || mostSum === -1) throw new Error('Invalid benchmark result');
}

// -----------------------------------------------------------------------------
// 2. Filter + map, independent chain per subscriber
// -----------------------------------------------------------------------------
for (const subscriberCount of [1, 10, 100, 1000]) {
    const evg = new EvgObservable<number>(0);
    const most = createMostHot();
    let evgSum = 0;
    let mostSum = 0;

    for (let i = 0; i < subscriberCount; i++) {
        evg.pipe()!
            .and(value => value % 2 === 0)
            .map<number>(value => value * 2)
            .subscribe(value => { evgSum += value; });

        const pipe = most.stream
            .filter(value => value % 2 === 0)
            .map(value => value * 2);
        subscribeMost(pipe, value => { mostSum += value; });
    }

    runSuite(`Filter + map, independent chains: ${subscriberCount} subscribers`, {
        'EVG': () => { for (const value of values) evg.next(value); },
        'Most': () => { for (const value of values) most.next(value); },
    });

    if (evgSum === -1 || mostSum === -1) throw new Error('Invalid benchmark result');
}

// -----------------------------------------------------------------------------
// 3. Scan/reduction
// -----------------------------------------------------------------------------
for (const subscriberCount of [1, 10, 100, 1000]) {
    const evg = new EvgObservable<number>(0);
    const most = createMostHot();
    let evgSum = 0;
    let mostSum = 0;

    for (let i = 0; i < subscriberCount; i++) {
        evg.pipe()!
            .scan<number>((accumulator, value) => accumulator + value, 0)
            .subscribe(value => { evgSum += value; });

        subscribeMost(
            most.stream.scan((accumulator, value) => accumulator + value, 0),
            value => { mostSum += value; },
        );
    }

    runSuite(`Scan/reduction: ${subscriberCount} subscribers`, {
        'EVG': () => { for (const value of values) evg.next(value); },
        'Most': () => { for (const value of values) most.next(value); },
    });

    if (evgSum === -1 || mostSum === -1) throw new Error('Invalid benchmark result');
}

// -----------------------------------------------------------------------------
// 4. Shared transformed stream
// -----------------------------------------------------------------------------
for (const subscriberCount of [10, 100, 1000]) {
    const evg = new EvgObservable<number>(0);
    const most = createMostHot();
    let evgSum = 0;
    let mostSum = 0;

    const evgGroup = evg.pipe()!
        .and(value => value % 2 === 0)
        .map<number>(value => value * 2)
        .group();
    evgGroup.add(Array.from({length: subscriberCount}, () => (value: number) => {
        evgSum += value;
    }));

    const mostPipe = most.stream
        .filter(value => value % 2 === 0)
        .map(value => value * 2)
        .multicast();
    for (let i = 0; i < subscriberCount; i++) {
        subscribeMost(mostPipe, value => { mostSum += value; });
    }

    runSuite(`Shared transformed stream: ${subscriberCount} subscribers`, {
        'EVG group().add(array)': () => { for (const value of values) evg.next(value); },
        'Most multicast()': () => { for (const value of values) most.next(value); },
    });

    if (evgSum === -1 || mostSum === -1) throw new Error('Invalid benchmark result');
}

// -----------------------------------------------------------------------------
// 5. Long independent pipelines
// -----------------------------------------------------------------------------
for (const subscriberCount of [1, 100]) {
    for (const pairs of [1, 5, 10]) {
        const evg = new EvgObservable<number>(0);
        const most = createMostHot();
        let evgSum = 0;
        let mostSum = 0;

        for (let i = 0; i < subscriberCount; i++) {
            let evgPipe = evg.pipe()!;
            let mostPipe: Most.Stream<number> = most.stream;

            for (let j = 0; j < pairs; j++) {
                evgPipe = evgPipe
                    .and(value => value >= 0)
                    .map<number>(value => value + 1);
                mostPipe = mostPipe
                    .filter(value => value >= 0)
                    .map(value => value + 1);
            }

            evgPipe.subscribe(value => { evgSum += value; });
            subscribeMost(mostPipe, value => { mostSum += value; });
        }

        runSuite(`Long pipeline: ${pairs * 2} operators, ${subscriberCount} subscribers`, {
            'EVG': () => { for (const value of values) evg.next(value); },
            'Most': () => { for (const value of values) most.next(value); },
        });

        if (evgSum === -1 || mostSum === -1) throw new Error('Invalid benchmark result');
    }
}

console.log('\nMost.js benchmark complete.');
printBenchmarkAverage('EVG/Most benchmark', metrics);
