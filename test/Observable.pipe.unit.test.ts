import {suite, test} from '@testdeck/mocha';
import * as _chai from 'chai';
import {expect} from 'chai';
import {Observable} from "../src/Libraries/Observables/Observable";
import {OrderedObservable} from "../src/Libraries/Observables/OrderedObservable";
import {IOrder} from "../src/Libraries/Observables/Types";

_chai.should();
_chai.expect;

@suite
class ObservablePipeTest {
    private OBSERVABLE$: Observable<string>;

    before() {
        this.OBSERVABLE$ = new Observable('');
    }

    @test 'Add one by pipe and "once"'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const str = '0123456789';
        const listener = (value: string) => expect(value).to.be.equal(str);
        const subscribeObject = this.OBSERVABLE$
            .pipe()
            .once()
            .subscribe(listener, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        this.OBSERVABLE$.next(str);
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(0).to.be.equal(errorCounter);
        subscribeObject.unsubscribe();
    }

    @test 'Add one by pipe, "once" and one without pipe'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        let tmpArr: string[] = [];
        const listener1 = (value: string) => tmpArr.push('listener1:' + value);
        const listener2 = (value: string) => tmpArr.push('listener2:' + value);
        this.OBSERVABLE$
            .pipe()
            .once()
            .subscribe(listener1, errorHandler);
        this.OBSERVABLE$.subscribe(listener2, errorHandler);
        this.OBSERVABLE$.next('a');
        expect(tmpArr).to.be.eql(['listener1:a', 'listener2:a']);
        tmpArr = [];
        this.OBSERVABLE$.next('b');
        expect(tmpArr).to.be.eql(['listener2:b']);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'Add one by pipe and "once" after 10 changes'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const str = '0123456789';
        let counter = 0;
        const listener = (value: string) => expect(value).to.be.equal(str[0]);

        const subscribeObject = this.OBSERVABLE$
            .pipe()
            .once()
            .subscribe(listener, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        for (; counter < 10; counter++) this.OBSERVABLE$.next(str[counter]);
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(0).to.be.equal(errorCounter);
        subscribeObject.unsubscribe();
    }

    @test 'Add bad pipe'() {
        const str = '0123456789';
        this.OBSERVABLE$.pipe();
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        this.OBSERVABLE$.next(str);
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
    }

    @test 'Add one by pipe and "unsubscribeByPositive true"'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const str = '0123456789';
        const listener = (value: string) => expect(value).to.be.equal(str);
        const condition = () => true;
        const subscribeObject = this.OBSERVABLE$
            .pipe()
            .unsubscribeBy(condition)
            .subscribe(listener, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        this.OBSERVABLE$.next(str);
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(0).to.be.equal(errorCounter);
        subscribeObject.unsubscribe();
    }

    @test 'Add one by pipe and "unsubscribeBy true"'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const str = '0123456789';
        const listener = (value: string) => expect(value).to.be.equal(str);
        const condition = () => true;
        const subscribeObject = this.OBSERVABLE$
            .pipe()
            .unsubscribeBy(condition)
            .subscribe(listener, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        this.OBSERVABLE$.next(str);
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(0).to.be.equal(errorCounter);
        subscribeObject.unsubscribe();
    }

    @test 'Add one by pipe and "unsubscribeByPositive false"'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const str = '0123456789';
        const listener = (value: string) => expect(value).to.be.equal(str);
        const condition = () => false;
        const subscribeObject = this.OBSERVABLE$
            .pipe()
            .unsubscribeBy(condition)
            .subscribe(listener, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        this.OBSERVABLE$.next(str);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        expect(0).to.be.equal(errorCounter);
        subscribeObject.unsubscribe();
    }

    @test 'Add one by pipe and "unsubscribeByPositive" (5 negative, 5 positive)'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        let counter = 0;
        const str = '0123456789';
        const listener = (value: string) => expect(value).to.be.equal(str[counter]);
        const condition = () => counter > 4;
        const subscribeObject = this.OBSERVABLE$
            .pipe()
            .unsubscribeBy(condition)
            .subscribe(listener, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        for (; counter < 10; counter++) {
            this.OBSERVABLE$.next(str[counter]);
        }
        expect(this.OBSERVABLE$.size()).to.be.equal(0);
        expect(0).to.be.equal(errorCounter);
        subscribeObject.unsubscribe();
    }

    @test 'Try use .unsubscribeByPositive(condition) when "condition" is undefined'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(true).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const str = '0123456789';
        const dataArr: string[] = [];
        const listener = (value: string) => dataArr.push(value);
        this.OBSERVABLE$
            .pipe()
            .unsubscribeBy(undefined)
            .subscribe(listener, errorHandler);
        this.OBSERVABLE$.next(str);
        expect([]).to.be.eql(dataArr);
        expect(1).to.be.equal(this.OBSERVABLE$.size());
        expect(1).to.be.equal(errorCounter);
    }

    @test 'Add one by pipe and "emitByPositive true"'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const str = '0123456789';
        const listener = (value: string) => expect(value).to.be.equal(str);
        const condition = () => true;
        const subscribeObject = this.OBSERVABLE$
            .pipe()
            .and(condition)
            .subscribe(listener, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        this.OBSERVABLE$.next(str);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        expect(0).to.be.equal(errorCounter);
        subscribeObject.unsubscribe();
    }

    @test 'Add one by pipe and "emitByPositive false"'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const str = '0123456789';
        const listener = (value: string) => expect(value).to.be.equal(null);
        const condition = () => false;
        const subscribeObject = this.OBSERVABLE$
            .pipe()
            .and(condition)
            .subscribe(listener, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        this.OBSERVABLE$.next(str);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        expect(0).to.be.equal(errorCounter);
        subscribeObject.unsubscribe();
    }

    @test 'Add one by pipe and "emitByPositive" (5 negative, 5 positive)'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        let counter = 0;
        const str = '0123456789';
        const listener = (value: string) => {
            expect(value).to.be.equal(str[counter]);
            expect(true).to.be.equal(counter > 4 && counter < 10);
        };
        const condition = () => counter > 4;
        const subscribeObject = this.OBSERVABLE$
            .pipe()
            .and(condition)
            .subscribe(listener, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        for (; counter < 10; counter++) {
            this.OBSERVABLE$.next(str[counter]);
        }
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        expect(0).to.be.equal(errorCounter);
        subscribeObject.unsubscribe();
    }

    @test 'Add one by pipe and "emitByPositive" (5 positive 5 negative)'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        let counter = 0;
        const str = '0123456789';
        const listener = (value: string) => {
            expect(value).to.be.equal(str[counter]);
            expect(true).to.be.equal(counter > -1 && counter < 5);
        };
        const condition = () => counter < 5;
        const subscribeObject = this.OBSERVABLE$
            .pipe()
            .and(condition)
            .subscribe(listener, errorHandler);
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        for (; counter < 10; counter++) {
            this.OBSERVABLE$.next(str[counter]);
        }
        expect(this.OBSERVABLE$.size()).to.be.equal(1);
        expect(0).to.be.equal(errorCounter);
        subscribeObject.unsubscribe();
    }

    @test 'Try use .emitByPositive(condition) when "condition" is undefined'() {
        let errorCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            expect(true).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const str = '0123456789';
        const dataArr: string[] = [];
        const listener = (value: string) => dataArr.push(value);
        this.OBSERVABLE$
            .pipe()
            .and(undefined)
            .subscribe(listener, errorHandler);
        this.OBSERVABLE$.next(str);
        expect([]).to.be.eql(dataArr);
        expect(1).to.be.equal(this.OBSERVABLE$.size());
        expect(1).to.be.equal(errorCounter);
    }

    @test 'pipe chain emitByPositive'() {
        let errorCounter = 0;
        let counter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            console.log("==================> ERROR", errorMessage);
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const listener1 = (data: string) => {
            counter++;
            if (counter === 1) expect("11315").to.be.equal(data);
            if (counter === 2) expect("22325").to.be.equal(data);
        };
        this.OBSERVABLE$.pipe()
            .and(data => data.length === 5)
            .and(data => data[2] === "3")
            .and(data => data[4] === "5")
            .subscribe(listener1, errorHandler);

        this.OBSERVABLE$.next("11315");
        this.OBSERVABLE$.next("1234");
        this.OBSERVABLE$.next("11111");
        this.OBSERVABLE$.next("11115");
        this.OBSERVABLE$.next("1");
        this.OBSERVABLE$.next("22325");

        expect(2).to.be.equal(counter);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'pipe chain emitByPositive + once'() {
        let errorCounter = 0;
        let counter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            console.log("==================> ERROR", errorMessage);
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const listener1 = (data: string) => {
            counter++;
            if (counter === 1) expect("1234").to.be.equal(data);
        };
        this.OBSERVABLE$.pipe()
            .and(data => data.length < 5)
            .once()
            .subscribe(listener1, errorHandler);

        this.OBSERVABLE$.next("11315");
        this.OBSERVABLE$.next("11111");
        this.OBSERVABLE$.next("11115");
        this.OBSERVABLE$.next("1234");
        this.OBSERVABLE$.next("1");
        this.OBSERVABLE$.next("345");
        this.OBSERVABLE$.next("22325");

        expect(1).to.be.equal(counter);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'pipe chain unsubscribeByPositive'() {
        let errorCounter = 0;
        let counter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            console.log("==================> ERROR", errorMessage);
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const listener1 = (data: string) => {
            counter++;
            expect("11315").to.be.equal(data);
        };
        this.OBSERVABLE$.pipe()
            .unsubscribeBy(data => data === "11")
            .and((str) => str === "11315")
            .subscribe(listener1, errorHandler);

        this.OBSERVABLE$.next("11315");
        this.OBSERVABLE$.next("11315");
        this.OBSERVABLE$.next("11315");
        this.OBSERVABLE$.next("11315");
        this.OBSERVABLE$.next("11");
        this.OBSERVABLE$.next("11315");
        this.OBSERVABLE$.next("11315");
        this.OBSERVABLE$.next("11315");
        this.OBSERVABLE$.next("11315");
        this.OBSERVABLE$.next("11315");

        expect(4).to.be.equal(counter);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'subscriber unsubscribes itself on first call via setOnce in regular subscribe'() {
        const observable = new Observable<number>(0);
        const received: number[] = [];

        // setOnce via pipe
        observable.pipe()!.once().subscribe((v) => received.push(v));

        // Also regular subscriber
        observable.subscribe((v) => received.push(v * 10));

        expect(observable.size()).to.be.equal(2);

        observable.next(1);
        expect(observable.size()).to.be.equal(1); // setOnce unsubscribed
        expect(received).to.be.eql([1, 10]);

        observable.next(2);
        expect(received).to.be.eql([1, 10, 20]); // only regular subscriber received
    }

}
