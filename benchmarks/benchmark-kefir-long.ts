import * as Benchmark from 'benchmark';
import {Observable as EvgObservable} from '../src/Libraries/Observables';
import * as Kefir from 'kefir';

type HotSource = {
    observable: Kefir.Pool<number, never>;
    next(value: number): void;
};

function createKefirHot(): HotSource {
    let emitter: Kefir.Emitter<number, never> | undefined;
    const source = Kefir.stream<number, never>(nextEmitter => {
        emitter = nextEmitter;
        return () => { emitter = undefined; };
    });
    const observable = Kefir.pool<number, never>();
    observable.plug(source);
    return {observable, next: value => { emitter?.value(value); }};
}

const values = Array.from({length: 100}, (_, index) => index);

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

        const suite = new Benchmark.Suite();
        suite
            .add('EVG', () => { for (const value of values) evg.next(value); })
            .add('Kefir', () => { for (const value of values) kefir.next(value); })
            .on('cycle', (event: any) => console.log(String(event.target)))
            .on('complete', function (this: any) {
                console.log(`Long pipeline: ${pairs * 2} operators, ${subscriberCount} subscribers`);
                console.log(`Fastest: ${this.filter('fastest').map('name').join(', ')}\n`);
            })
            .run({async: false});

        if (evgSum === -1 || kefirSum === -1) throw new Error('Invalid benchmark result');
    }
}
