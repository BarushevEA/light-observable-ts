import {expect} from 'chai';
import {Observable, OrderedObservable} from '../src/Libraries/Observables';

for (const ObservableType of [Observable, OrderedObservable]) {
    describe(`${ObservableType.name} reentrant emission`, () => {
        it('defers removal of a subscriber until the outer emission completes', () => {
            const source = new ObservableType<number>(0);
            const received: string[] = [];

            source.subscribe(value => {
                received.push(`first:${value}`);
                if (value === 1) source.next(2);
            });

            const subscription = source.subscribe(value => {
                received.push(`second:${value}`);
                if (value === 2) subscription.unsubscribe();
            });

            source.next(1);
            expect(received).to.deep.equal(['first:1', 'first:2', 'second:2']);
            expect(source.size()).to.equal(1);
        });

        it('cleans up after destroy even when an error handler throws', () => {
            const source = new ObservableType<number>(0);
            const handlerError = new Error('error handler failed');
            let deliveries = 0;

            source.subscribe(value => {
                if (value === 1) {
                    source.next(2);
                } else {
                    source.destroy();
                    throw new Error('listener failed');
                }
            }, () => {
                throw handlerError;
            });
            source.subscribe(() => { deliveries++; });

            expect(() => source.next(1)).to.throw(handlerError);
            expect(source.isDestroyed).to.equal(true);
            expect(source.getValue()).to.equal(undefined);
            expect(source.size()).to.equal(0);
            expect(deliveries).to.equal(0);
            expect(source).to.include({process: 0});
            expect(source).to.have.property('subs').that.is.empty;
        });
    });
}
