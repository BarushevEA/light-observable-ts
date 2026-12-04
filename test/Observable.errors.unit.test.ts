import {suite, test} from '@testdeck/mocha';
import * as _chai from 'chai';
import {expect} from 'chai';
import {Observable} from "../src/Libraries/Observables/Observable";
import {OrderedObservable} from "../src/Libraries/Observables/OrderedObservable";
import {IOrder} from "../src/Libraries/Observables/Types";

_chai.should();
_chai.expect;

@suite
class ObservableErrorsTest {
    private OBSERVABLE$: Observable<string>;

    before() {
        this.OBSERVABLE$ = new Observable('');
    }

    @test 'error listener'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(true).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const dataArr: string[] = [];
        const listener1 = () => {
            throw new Error('LISTENER ERROR');
        };
        const listener2 = (value: string) => {
            dataArr.push(value);
        };
        this.OBSERVABLE$.subscribe(listener1, errorHandler);
        this.OBSERVABLE$.subscribe(listener2, errorHandler);
        this.OBSERVABLE$.subscribe(listener1);
        this.OBSERVABLE$.next('1');
        expect(3).to.be.equal(this.OBSERVABLE$.size());
        expect(['1']).to.be.eql(dataArr);
        expect(1).to.be.equal(errorCounter);
    }

    @test 'error condition'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(true).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const dataArr: string[] = [];
        const listener1 = (value: string) => dataArr.push(value);
        const listener2 = (value: string) => dataArr.push(value);
        this.OBSERVABLE$
            .pipe()
            .and(() => {
                throw new Error('CONDITION ERROR');
            })
            .subscribe(listener1, errorHandler);
        this.OBSERVABLE$.subscribe(listener2, errorHandler);
        this.OBSERVABLE$.next('1');
        expect(2).to.be.equal(this.OBSERVABLE$.size());
        expect(['1']).to.be.eql(dataArr);
        expect(1).to.be.equal(errorCounter);
    }

    @test 'subscribe undefined listener'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const listener1 = undefined;
        const subscribe = this.OBSERVABLE$.subscribe(listener1, errorHandler);
        expect(subscribe).to.not.be.equal(undefined);
        expect(0).to.be.equal(this.OBSERVABLE$.size());
        expect(0).to.be.equal(errorCounter);
    }

    @test 'subscribe custom error handler'() {
        let counter = 0;
        const data = "test";
        const listener1 = (value: string) => {
            console.log(value);
            throw new Error('TEST ERROR HANDLER');
        };
        const errorHandler = (errorData: any) => {
            expect(data).to.be.equal(errorData);
            counter++;
        };
        this.OBSERVABLE$.subscribe(listener1, errorHandler);
        expect(1).to.be.equal(this.OBSERVABLE$.size());
        this.OBSERVABLE$.next(data);
        expect(1).to.be.equal(counter);
    }

    @test 'addFilter without errorHandler uses default'() {
        const observable = new Observable<number>(0);
        const received: number[] = [];

        // addFilter without errorHandler
        observable.addFilter().and((v) => v > 0);
        observable.subscribe((v) => received.push(v));

        observable.next(1);
        observable.next(-1); // blocked by filter
        observable.next(2);

        expect(received).to.be.eql([1, 2]);
    }

}
