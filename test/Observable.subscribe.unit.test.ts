import {suite, test} from '@testdeck/mocha';
import * as _chai from 'chai';
import {expect} from 'chai';
import {Observable} from "../src/Libraries/Observables/Observable";
import {OrderedObservable} from "../src/Libraries/Observables/OrderedObservable";
import {IOrder} from "../src/Libraries/Observables/Types";

_chai.should();
_chai.expect;

@suite
class ObservableSubscribeTest {
    private OBSERVABLE$: Observable<string>;

    before() {
        this.OBSERVABLE$ = new Observable('');
    }

    @test 'Observable is created'() {
        expect(this.OBSERVABLE$.getValue()).to.be.equal('');
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
    }

    @test 'Add one subscriber'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const subscribeObject = this.OBSERVABLE$.subscribe((value: string) => console.log(value), errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        expect(0).to.be.equal(errorCounter);
        subscribeObject.unsubscribe();
    }

    @test 'unsubscribe one by subject'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const subscribeObject = this.OBSERVABLE$.subscribe((value: string) => console.log(value), errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        subscribeObject.unsubscribe();
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'unsubscribe one by subject twice'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const subscribeObject = this.OBSERVABLE$.subscribe((value: string) => console.log(value), errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        subscribeObject.unsubscribe();
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(0).to.be.equal(errorCounter);
        subscribeObject.unsubscribe();
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'unsubscribe one by observable'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const subscribeObject = this.OBSERVABLE$.subscribe((value: string) => console.log(value), errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        this.OBSERVABLE$.unSubscribe(subscribeObject);
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'unsubscribe all'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const subs1 = this.OBSERVABLE$.subscribe((value: string) => console.log(value));
        this.OBSERVABLE$.subscribe((value: string) => console.log(value), errorHandler);
        this.OBSERVABLE$.subscribe((value: string) => console.log(value), errorHandler);
        this.OBSERVABLE$.subscribe((value: string) => console.log(value), errorHandler);
        expect(4).to.be.equal(this.OBSERVABLE$.size());
        this.OBSERVABLE$.unsubscribeAll();
        expect(0).to.be.equal(this.OBSERVABLE$.size());

        subs1.unsubscribe();

        expect(0).to.be.equal(this.OBSERVABLE$.size());
        this.OBSERVABLE$.subscribe((value: string) => {
            console.log(value);
            expect("test").to.be.equal(value);
        });
        expect(1).to.be.equal(this.OBSERVABLE$.size());
        this.OBSERVABLE$.next("test");
        expect(0).to.be.equal(errorCounter);
    }

    @test 'Add one subscriber and listen one event'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const str = '1';
        const listener = (value: string) => {
            expect(value).to.be.equal(str);
        };
        this.OBSERVABLE$.subscribe(listener, errorHandler);
        this.OBSERVABLE$.next(str);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'Add one subscriber and listen ten events'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const str = '0123456789';
        let counter = 0;
        const listener = (value: string) => expect(value).to.be.equal(str[counter]);

        this.OBSERVABLE$.subscribe(listener, errorHandler);
        for (; counter < 10; counter++) this.OBSERVABLE$.next(str[counter]);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'Add one subscriber and get value after one change'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const str = '0123456789';
        let counter = 0;
        const listener = (value: string) => value;

        this.OBSERVABLE$.subscribe(listener, errorHandler);
        for (; counter < 1; counter++) this.OBSERVABLE$.next(str[counter]);

        expect(this.OBSERVABLE$.getValue()).to.be.equal('0');
        expect(0).to.be.equal(errorCounter);
    }

    @test 'Add one subscriber and get value after five changes'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const str = '0123456789';
        let counter = 0;
        const listener = (value: string) => value;

        this.OBSERVABLE$.subscribe(listener, errorHandler);
        for (; counter < 5; counter++) this.OBSERVABLE$.next(str[counter]);

        expect(this.OBSERVABLE$.getValue()).to.be.equal('4');
        expect(0).to.be.equal(errorCounter);
    }

    @test 'Add one subscriber and get value after ten changes'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const str = '0123456789';
        let counter = 0;
        const listener = (value: string) => value;

        this.OBSERVABLE$.subscribe(listener, errorHandler);
        for (; counter < 10; counter++) this.OBSERVABLE$.next(str[counter]);

        expect(this.OBSERVABLE$.getValue()).to.be.equal('9');
        expect(0).to.be.equal(errorCounter);
    }

    @test 'pause / resume'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        let counter = 0;
        let accumulatorStr = '';
        const str = '0123456789';
        const listener = (value: string) => accumulatorStr += value;
        const subscribeObject = this.OBSERVABLE$.subscribe(listener, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        for (; counter < 10; counter++) {
            (counter === 4) && (subscribeObject as any).pause();
            (counter === 8) && (subscribeObject as any).resume();
            this.OBSERVABLE$.next(str[counter]);
        }
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        expect(accumulatorStr).to.be.equal('012389');
        expect(errorCounter).to.be.equal(0);
        subscribeObject.unsubscribe();
    }

    @test 'order identification'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const listener = (value: string) => value;
        const subscribeObject = <IOrder><any>this.OBSERVABLE$.subscribe(listener, errorHandler);
        subscribeObject.order = 11011;
        expect(subscribeObject.order).to.be.equal(11011);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'defect field "observable" from subscribeObject'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const listener = (value: string) => {
            expect(value).to.be.equal('ERROR WAY');
        };
        const subscribeObject = this.OBSERVABLE$.subscribe(listener, errorHandler);
        (subscribeObject as any).observer = 0;
        this.OBSERVABLE$.next('some data');
        expect(0).to.be.equal(errorCounter);
    }

    @test 'defect field "listener" from subscribeObject'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const listener = (value: string) => {
            expect(value).to.be.equal('ERROR DATA');
        };
        const subscribeObject = this.OBSERVABLE$.subscribe(listener, errorHandler);
        (subscribeObject as any).listener = 0;
        this.OBSERVABLE$.next('VALID DATA');
        expect(0).to.be.equal(errorCounter);
    }

    @test 'multi use'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        let counter = 0;
        const str = '0123456789';
        const subscribeObject1 = this.OBSERVABLE$.subscribe((value) => {
            expect(value).to.be.equal(str[counter]);
            (<IOrder><any>subscribeObject1).order = 1;
        }, errorHandler);
        const subscribeObject2 = this.OBSERVABLE$.subscribe((value) => {
            expect(value).to.be.equal(str[counter]);
            (<IOrder><any>subscribeObject2).order = 2;
        }, errorHandler);
        const subscribeObject3 = this.OBSERVABLE$.subscribe((value) => {
            expect(value).to.be.equal(str[counter]);
            (<IOrder><any>subscribeObject3).order = 3;
        }, errorHandler);
        const subscribeObject4 = this.OBSERVABLE$.subscribe((value) => {
            expect(value).to.be.equal(str[counter]);
            (<IOrder><any>subscribeObject4).order = 4;
        }, errorHandler);
        const subscribeObject5 = this.OBSERVABLE$.subscribe((value) => {
            expect(value).to.be.equal(str[counter]);
            (<IOrder><any>subscribeObject5).order = 5;
        }, errorHandler);
        for (; counter < str.length; counter++) {
            this.OBSERVABLE$.next(str[counter]);
        }
        expect(this.OBSERVABLE$.size()).to.be.equal(5);
        expect((<IOrder><any>subscribeObject1).order).to.be.equal(1);
        expect((<IOrder><any>subscribeObject2).order).to.be.equal(2);
        expect((<IOrder><any>subscribeObject3).order).to.be.equal(3);
        expect((<IOrder><any>subscribeObject4).order).to.be.equal(4);
        expect((<IOrder><any>subscribeObject5).order).to.be.equal(5);
        subscribeObject1.unsubscribe();
        expect(this.OBSERVABLE$.size()).to.be.equal(4);
        subscribeObject2.unsubscribe();
        expect(this.OBSERVABLE$.size()).to.be.equal(3);
        subscribeObject3.unsubscribe();
        expect(this.OBSERVABLE$.size()).to.be.equal(2);
        subscribeObject4.unsubscribe();
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        subscribeObject5.unsubscribe();
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'unsubscribe during next() - trash logic'() {
        const observable = new Observable<number>(0);
        const received: number[] = [];
        let sub1Called = 0;
        let sub2Called = 0;

        const sub1 = observable.subscribe((value) => {
            sub1Called++;
            received.push(value * 10);
            // Unsubscribe during next()
            if (value === 2) sub1.unsubscribe();
        });

        observable.subscribe((value) => {
            sub2Called++;
            received.push(value * 100);
        });

        expect(observable.size()).to.be.equal(2);

        observable.next(1);
        observable.next(2); // sub1 unsubscribes here
        observable.next(3); // sub1 won't receive this

        expect(sub1Called).to.be.equal(2); // received 1 and 2
        expect(sub2Called).to.be.equal(3); // received 1, 2, 3
        expect(observable.size()).to.be.equal(1);
        expect(received).to.be.eql([10, 100, 20, 200, 300]);
    }

    @test 'multiple unsubscribe during single next()'() {
        const observable = new Observable<number>(0);
        const received: string[] = [];
        const subs: any[] = [];

        // Create 5 subscribers
        for (let i = 0; i < 5; i++) {
            const sub = observable.subscribe((value) => {
                received.push(`sub${i}:${value}`);
                // All odd subscribers unsubscribe when value=1
                if (value === 1 && i % 2 === 1) {
                    sub.unsubscribe();
                }
            });
            subs.push(sub);
        }

        expect(observable.size()).to.be.equal(5);

        observable.next(1); // sub1, sub3 will unsubscribe
        expect(observable.size()).to.be.equal(3);

        observable.next(2); // only sub0, sub2, sub4 will receive
        expect(received.filter(r => r.includes(':2')).length).to.be.equal(3);
    }

    @test 'pause and resume subscription'() {
        const observable = new Observable<number>(0);
        const received: number[] = [];

        const sub = observable.pipe()!.subscribe((value) => {
            received.push(value);
        });

        observable.next(1);
        expect(received).to.be.eql([1]);

        (<any>sub).pause();
        observable.next(2);
        observable.next(3);
        expect(received).to.be.eql([1]); // didn't receive 2, 3

        (<any>sub).resume();
        observable.next(4);
        expect(received).to.be.eql([1, 4]);
    }

    @test 'unSubscribe with null/undefined listener'() {
        const observable = new Observable<number>(0);
        observable.subscribe((v) => v);
        expect(observable.size()).to.be.equal(1);

        // Should not throw
        observable.unSubscribe(<any>null);
        observable.unSubscribe(<any>undefined);

        expect(observable.size()).to.be.equal(1);
    }

    @test 'unsubscribeAll during next() is safe - uses deferred cleanup'() {
        const observable = new Observable<number>(0);
        let callCount = 0;

        observable.subscribe((v) => {
            callCount++;
            if (v === 2) observable.unsubscribeAll();
        });

        observable.subscribe((v) => {
            callCount++;
        });

        observable.next(1);
        expect(callCount).to.be.equal(2);

        observable.next(2); // unsubscribeAll is called but deferred
        // All subscribers receive the value in this cycle
        expect(callCount).to.be.equal(4);

        observable.next(3); // no one receives - all unsubscribed
        expect(callCount).to.be.equal(4);
        expect(observable.size()).to.be.equal(0);
    }

    @test 'many subscribers (100)'() {
        const observable = new Observable<string>('');
        const values: number[] = [];

        for (let i = 0; i < 100; i++) {
            const idx = i;
            observable.subscribe((value: string) => {
                values.push(idx);
            });
        }

        expect(observable.size()).to.be.equal(100);

        observable.next('test');

        expect(values.length).to.be.equal(100);
        for (let i = 0; i < 100; i++) {
            expect(values[i]).to.be.equal(i);
        }
    }

    @test 'error in subscriber does not break emission to others'() {
        const observable = new Observable<number>(0);
        let callCount = 0;
        let errorCaught = false;

        observable.subscribe(
            (value: number) => {
                throw new Error('Test error');
            },
            (err: any, msg: string) => {
                errorCaught = true;
            }
        );

        observable.subscribe((value: number) => {
            callCount++;
        });

        observable.next(42);

        expect(errorCaught).to.be.equal(true);
        expect(callCount).to.be.equal(1); // the second subscriber still called
    }

}
