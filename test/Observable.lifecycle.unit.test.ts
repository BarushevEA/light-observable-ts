import {suite, test} from '@testdeck/mocha';
import * as _chai from 'chai';
import {expect} from 'chai';
import {Observable} from "../src/Libraries/Observables/Observable";
import {OrderedObservable} from "../src/Libraries/Observables/OrderedObservable";
import {IOrder} from "../src/Libraries/Observables/Types";

_chai.should();
_chai.expect;

@suite
class ObservableLifecycleTest {
    private OBSERVABLE$: Observable<string>;

    before() {
        this.OBSERVABLE$ = new Observable('');
    }

    @test 'observable disable/enable'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        let counter = 0;
        let accumulatorStr = '';
        const str = '0123456789';
        const listener = (value: string) => accumulatorStr += value;
        this.OBSERVABLE$.subscribe(listener, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        for (; counter < 10; counter++) {
            (counter === 4) && this.OBSERVABLE$.disable();
            (counter === 8) && this.OBSERVABLE$.enable();
            this.OBSERVABLE$.next(str[counter]);
        }
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        expect(this.OBSERVABLE$.isEnable).to.be.equal(true);
        expect(accumulatorStr).to.be.equal('012389');
        expect(0).to.be.equal(errorCounter);
    }

    @test 'observable destroy'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        let counter = 0;
        let accumulatorStr = '';
        const str = '0123456789';
        const listener = (value: string) => accumulatorStr += value;
        this.OBSERVABLE$.subscribe(listener, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        for (; counter < 10; counter++) {
            (counter === 4) && this.OBSERVABLE$.disable();
            (counter === 8) && this.OBSERVABLE$.enable();
            this.OBSERVABLE$.next(str[counter]);
        }
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        expect(this.OBSERVABLE$.isEnable).to.be.equal(true);
        expect(accumulatorStr).to.be.equal('012389');
        this.OBSERVABLE$.destroy();
        expect(this.OBSERVABLE$.isDestroyed).to.be.equal(true);
        expect(this.OBSERVABLE$.getValue()).to.be.undefined;
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'destroy during emission (sync cleanup)'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const observable$ = new Observable<number>(0);
        let callCount = 0;

        // Listener that calls destroy during emission
        const listener = (value: number) => {
            callCount++;
            if (value === 2) {
                observable$.destroy(); // destroy while process=true
            }
        };

        observable$.subscribe(listener, errorHandler);
        expect(observable$.size()).to.be.equal(1);

        observable$.next(1);
        observable$.next(2); // This triggers destroy during emission
        observable$.next(3); // Should not be processed (killed=true)

        expect(callCount).to.be.equal(2);
        expect(observable$.isDestroyed).to.be.equal(true);
        expect(errorCounter).to.be.equal(0);

        // Cleanup happens synchronously after next() completes — no Promise needed
        expect(observable$.getValue()).to.be.undefined;
        expect(observable$.size()).to.be.equal(0);
    }

    @test 'destroy called twice (idempotent)'() {
        const observable$ = new Observable<number>(42);
        observable$.subscribe((value: number) => {});

        expect(observable$.isDestroyed).to.be.equal(false);

        observable$.destroy();
        expect(observable$.isDestroyed).to.be.equal(true);

        // The second call should be no-op (line 162 branch)
        observable$.destroy();
        expect(observable$.isDestroyed).to.be.equal(true);
    }

    @test 'destroy and try to use next'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        this.OBSERVABLE$.subscribe((value) => {
            expect(value).to.be.equal('ERROR DATA');
        }, errorHandler);

        this.OBSERVABLE$.destroy();
        this.OBSERVABLE$.next('VALID DATA');
        expect(0).to.be.equal(errorCounter);
    }

    @test 'destroy and try to use unSubscribe'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const subscribeObject1 = this.OBSERVABLE$.subscribe((value) => {
            expect(value).to.be.equal('ERROR DATA');
        }, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        this.OBSERVABLE$.destroy();
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        this.OBSERVABLE$.unSubscribe(subscribeObject1);
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(this.OBSERVABLE$.isDestroyed).to.be.equal(true);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'destroy and try to use unSubscribeAll'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        this.OBSERVABLE$.subscribe((value) => {
            expect(value).to.be.equal('ERROR DATA');
        }, errorHandler);
        this.OBSERVABLE$.subscribe((value) => {
            expect(value).to.be.equal('ERROR DATA');
        }, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(2);
        this.OBSERVABLE$.destroy();
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        this.OBSERVABLE$.unsubscribeAll();
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(this.OBSERVABLE$.isDestroyed).to.be.equal(true);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'destroy and try to use getValue'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        this.OBSERVABLE$.subscribe((value) => {
            expect(value).to.be.equal('SOME DATA');
        }, errorHandler);
        this.OBSERVABLE$.next('SOME DATA');
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        this.OBSERVABLE$.destroy();
        expect(this.OBSERVABLE$.getValue()).to.be.equal(undefined);
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(this.OBSERVABLE$.isDestroyed).to.be.equal(true);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'destroy and try to use subscribe'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        this.OBSERVABLE$.subscribe((value) => {
            expect(value).to.be.equal('SOME DATA');
        }, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        this.OBSERVABLE$.destroy();
        this.OBSERVABLE$.subscribe((value) => {
            expect(value).to.be.equal('SOME DATA');
        }, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(this.OBSERVABLE$.isDestroyed).to.be.equal(true);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'destroy and try to use pipe'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        this.OBSERVABLE$.subscribe((value) => {
            expect('SOME DATA').to.be.equal(value);
        }, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        this.OBSERVABLE$.destroy();
        expect(this.OBSERVABLE$.pipe()).to.be.equal(undefined);
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(this.OBSERVABLE$.isDestroyed).to.be.equal(true);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'size() returns 0 after destroy'() {
        const observable = new Observable<number>(0);
        observable.subscribe((v) => v);
        observable.subscribe((v) => v);
        expect(observable.size()).to.be.equal(2);

        observable.destroy();
        expect(observable.size()).to.be.equal(0);
    }

    @test 'destroy during next() uses trash mechanism correctly'() {
        const observable = new Observable<number>(0);
        const received: number[] = [];

        // First subscriber calls destroy during next
        observable.subscribe((v) => {
            received.push(v * 10);
            if (v === 2) observable.destroy();
        });

        // The second subscriber should receive value before destruction
        observable.subscribe((v) => {
            received.push(v * 100);
        });

        observable.next(1);
        expect(received).to.be.eql([10, 100]);

        observable.next(2); // destroy is called after this next
        // Both subscribers receive the value
        expect(received).to.be.eql([10, 100, 20, 200]);

        observable.next(3); // killed, nothing happens
        expect(received).to.be.eql([10, 100, 20, 200]);
        expect(observable.isDestroyed).to.be.equal(true);
    }

    @test 'destroy during emission cleans up synchronously after next()'() {
        const observable = new Observable<string>("init");

        observable.subscribe((v) => {
            if (v === "trigger") observable.destroy();
        });

        observable.next("trigger");

        // Cleanup is synchronous — no microtask needed
        expect(observable.getValue()).to.be.undefined;
        expect(observable.size()).to.be.equal(0);
        expect(observable.isDestroyed).to.be.equal(true);
    }

    @test 'nested next() after destroy during emission is blocked'() {
        const observable = new Observable<number>(0);
        let callCount = 0;

        observable.subscribe((v) => {
            callCount++;
            if (v === 1) {
                observable.destroy();
                observable.next(2); // killed=true, should be blocked
            }
        });

        observable.next(1);
        expect(callCount).to.be.equal(1);
        expect(observable.isDestroyed).to.be.equal(true);
    }

    @test 'multiple subscribers all receive value before sync destroy cleanup'() {
        const observable = new Observable<number>(0);
        const received: number[] = [];

        observable.subscribe((v) => {
            received.push(1);
            if (v === 5) observable.destroy();
        });
        observable.subscribe((v) => { received.push(2); });
        observable.subscribe((v) => { received.push(3); });

        observable.next(5);

        // All 3 subscribers received the value
        expect(received).to.be.eql([1, 2, 3]);
        // Cleanup happened synchronously
        expect(observable.getValue()).to.be.undefined;
        expect(observable.size()).to.be.equal(0);
    }

}
