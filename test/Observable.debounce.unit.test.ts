import {suite, test} from '@testdeck/mocha';
import * as _chai from 'chai';
import {expect} from 'chai';
import {Observable} from "../src/Libraries/Observables/Observable";
import {OrderedObservable} from "../src/Libraries/Observables/OrderedObservable";
import {IOrder} from "../src/Libraries/Observables/Types";

_chai.should();
_chai.expect;

@suite
class ObservableDebounceTest {
    OBSERVABLE$: Observable<string>;

    before() {
        this.OBSERVABLE$ = new Observable<string>("init");
    }

    after() {
        this.OBSERVABLE$.destroy();
    }

    @test 'debounce emits value after pause'(done: Function) {
        const results: string[] = [];
        const sub = this.OBSERVABLE$.pipe().debounce(50).subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("hello");

        setTimeout(() => {
            expect(results).to.deep.equal(["hello"]);
            sub.unsubscribe();
            done();
        }, 60);
    }

    @test 'debounce emits only last value on rapid calls'(done: Function) {
        const results: string[] = [];
        const sub = this.OBSERVABLE$.pipe().debounce(50).subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("h");
        this.OBSERVABLE$.next("he");
        this.OBSERVABLE$.next("hello");

        setTimeout(() => {
            expect(results).to.deep.equal(["hello"]);
            sub.unsubscribe();
            done();
        }, 60);
    }

    @test 'debounce with 0ms passes values synchronously'() {
        const results: string[] = [];
        const sub = this.OBSERVABLE$.pipe().debounce(0).subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("a");
        this.OBSERVABLE$.next("b");
        this.OBSERVABLE$.next("c");

        expect(results).to.deep.equal(["a", "b", "c"]);
        sub.unsubscribe();
    }

    @test 'debounce works with and() before it'(done: Function) {
        const results: string[] = [];
        const sub = this.OBSERVABLE$
            .pipe()
            .and((v: string) => v.length > 2)
            .debounce(50)
            .subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("hello");  // passes (len 5 > 2) → debounce stores "hello"
        this.OBSERVABLE$.next("no");     // rejected (len 2) → debounce NOT reset

        // Без фильтра: debounce хранил бы "no", результат ["no"]
        // С фильтром: debounce хранит "hello", результат ["hello"]
        setTimeout(() => {
            expect(results).to.deep.equal(["hello"]);
            sub.unsubscribe();
            done();
        }, 60);
    }

    @test 'debounce works with map() after it'(done: Function) {
        const results: string[] = [];
        const sub = this.OBSERVABLE$
            .pipe()
            .debounce(50)
            .map((v: string) => v.toUpperCase())
            .subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("hello");

        setTimeout(() => {
            expect(results).to.deep.equal(["HELLO"]);
            sub.unsubscribe();
            done();
        }, 60);
    }

    @test 'debounce cancels pending timer on unsubscribe'(done: Function) {
        const results: string[] = [];
        const sub = this.OBSERVABLE$.pipe().debounce(50).subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("ghost");
        sub.unsubscribe();

        setTimeout(() => {
            expect(results).to.deep.equal([]);
            done();
        }, 60);
    }

    @test 'debounce works with OrderedObservable'(done: Function) {
        const ordered$ = new OrderedObservable<string>("init");
        const results: string[] = [];
        const sub = ordered$.pipe().debounce(50).subscribe((v: string) => results.push(v));

        ordered$.next("ordered");

        setTimeout(() => {
            expect(results).to.deep.equal(["ordered"]);
            sub.unsubscribe();
            ordered$.destroy();
            done();
        }, 60);
    }

    @test 'debounce with and() filter after it rejects value'(done: Function) {
        const results: string[] = [];
        const sub = this.OBSERVABLE$
            .pipe()
            .debounce(50)
            .and((v: string) => v.length > 3)
            .subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("hi");

        setTimeout(() => {
            expect(results).to.deep.equal([]);
            sub.unsubscribe();
            done();
        }, 60);
    }

    @test 'debounce with unsubscribeBy() after it'(done: Function) {
        const results: string[] = [];
        const sub = this.OBSERVABLE$
            .pipe()
            .debounce(50)
            .unsubscribeBy((v: string) => v === "stop")
            .subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("stop");

        setTimeout(() => {
            expect(results).to.deep.equal([]);
            expect(this.OBSERVABLE$.size()).to.be.equal(0);
            done();
        }, 60);
    }

    @test 'debounce has independent state per subscriber'(done: Function) {
        const fast: string[] = [];
        const slow: string[] = [];

        const subFast = this.OBSERVABLE$.pipe().debounce(30).subscribe((v: string) => fast.push(v));
        const subSlow = this.OBSERVABLE$.pipe().debounce(80).subscribe((v: string) => slow.push(v));

        this.OBSERVABLE$.next("a");
        this.OBSERVABLE$.next("b");
        this.OBSERVABLE$.next("c");

        setTimeout(() => {
            try {
                expect(fast).to.deep.equal(["c"]);
                expect(slow).to.deep.equal([]);
            } catch (err) {
                done(err);
                return;
            }
        }, 50);

        setTimeout(() => {
            try {
                expect(fast).to.deep.equal(["c"]);
                expect(slow).to.deep.equal(["c"]);
                subFast.unsubscribe();
                subSlow.unsubscribe();
                done();
            } catch (err) {
                done(err);
            }
        }, 100);
    }

    @test 'debounce delays group listeners'(done: Function) {
        const results: string[] = [];
        const sub = this.OBSERVABLE$
            .pipe()
            .debounce(50)
            .group()
            .add((v: string) => results.push(v));

        this.OBSERVABLE$.next("hello");
        expect(results).to.deep.equal([]);

        setTimeout(() => {
            expect(results).to.deep.equal(["hello"]);
            sub.unsubscribe();
            done();
        }, 60);
    }

    @test 'destroy cancels pending debounce timer'(done: Function) {
        const results: string[] = [];
        this.OBSERVABLE$.pipe().debounce(50).subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("ghost");
        this.OBSERVABLE$.destroy();

        setTimeout(() => {
            expect(results).to.deep.equal([]);
            done();
        }, 60);
    }

    @test 'double debounce cascades delays'(done: Function) {
        const results: string[] = [];
        const sub = this.OBSERVABLE$
            .pipe()
            .debounce(30)
            .debounce(50)
            .subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("a");
        this.OBSERVABLE$.next("b");
        this.OBSERVABLE$.next("c");

        // После 40ms: первый debounce(30) сработал, второй(50) ещё нет
        setTimeout(() => {
            try {
                expect(results).to.deep.equal([]);
            } catch (err) {
                done(err);
                return;
            }
        }, 40);

        // После 90ms: оба debounce сработали (30 + 50 = 80ms)
        setTimeout(() => {
            try {
                expect(results).to.deep.equal(["c"]);
                sub.unsubscribe();
                done();
            } catch (err) {
                done(err);
            }
        }, 100);
    }

    @test 'triple debounce cascades all delays'(done: Function) {
        const results: string[] = [];
        const sub = this.OBSERVABLE$
            .pipe()
            .debounce(20)
            .debounce(20)
            .debounce(20)
            .subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("x");

        // После 50ms: два debounce сработали, третий ещё нет
        setTimeout(() => {
            try {
                expect(results).to.deep.equal([]);
            } catch (err) {
                done(err);
                return;
            }
        }, 50);

        // После 70ms: все три debounce сработали (20 + 20 + 20 = 60ms)
        setTimeout(() => {
            try {
                expect(results).to.deep.equal(["x"]);
                sub.unsubscribe();
                done();
            } catch (err) {
                done(err);
            }
        }, 80);
    }

    @test 'and() between two debounces filters after first delay'(done: Function) {
        const results: string[] = [];
        const sub = this.OBSERVABLE$
            .pipe()
            .debounce(30)
            .and((v: string) => v.length > 2)
            .debounce(50)
            .subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("hi");
        this.OBSERVABLE$.next("no");

        // После первого debounce(30): and() отклоняет "no" (len <= 2) → второй debounce не запускается
        setTimeout(() => {
            try {
                expect(results).to.deep.equal([]);
            } catch (err) {
                done(err);
                return;
            }
        }, 100);

        // Теперь отправляем подходящее значение
        setTimeout(() => {
            this.OBSERVABLE$.next("hello");
        }, 110);

        // debounce(30) + debounce(50) = ~80ms после "hello"
        setTimeout(() => {
            try {
                expect(results).to.deep.equal(["hello"]);
                sub.unsubscribe();
                done();
            } catch (err) {
                done(err);
            }
        }, 250);
    }

    @test 'map() between two debounces transforms between delays'(done: Function) {
        const results: string[] = [];
        const sub = this.OBSERVABLE$
            .pipe()
            .debounce(30)
            .map((v: string) => v.toUpperCase())
            .debounce(50)
            .subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("hello");

        setTimeout(() => {
            expect(results).to.deep.equal(["HELLO"]);
            sub.unsubscribe();
            done();
        }, 100);
    }

    @test 'debounce works with choice().or() after it'(done: Function) {
        const results: string[] = [];
        const sub = this.OBSERVABLE$
            .pipe()
            .debounce(50)
            .choice()
            .or((v: string) => v.startsWith("h"))
            .subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("hello");

        setTimeout(() => {
            try {
                expect(results).to.deep.equal(["hello"]);
                sub.unsubscribe();
                done();
            } catch (err) {
                done(err);
            }
        }, 60);
    }

    @test 'unsubscribeAll cancels pending debounce timer'(done: Function) {
        const results: string[] = [];
        this.OBSERVABLE$.pipe().debounce(50).subscribe((v: string) => results.push(v));

        this.OBSERVABLE$.next("ghost");
        this.OBSERVABLE$.unsubscribeAll();

        setTimeout(() => {
            expect(results).to.deep.equal([]);
            done();
        }, 60);
    }

}
