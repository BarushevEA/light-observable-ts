import {suite, test} from '@testdeck/mocha';
import * as _chai from 'chai';
import {expect} from 'chai';
import {Observable} from "../src/Libraries/Observables/Observable";
import {OrderedObservable} from "../src/Libraries/Observables/OrderedObservable";
import {IOrder} from "../src/Libraries/Observables/Types";

_chai.should();
_chai.expect;

@suite
class ObservableInTest {
    private OBSERVABLE$: Observable<string>;

    before() {
        this.OBSERVABLE$ = new Observable('');
    }

    @test 'in() should emit object entries as [key, value] tuples'() {
        const received: Array<[string, number]> = [];
        const obj = {a: 1, b: 2, c: 3};

        this.OBSERVABLE$.subscribe((tuple: any) => received.push(tuple));
        this.OBSERVABLE$.in(obj);

        expect(received.length).to.be.equal(3);
        expect(received).to.deep.include(['a', 1]);
        expect(received).to.deep.include(['b', 2]);
        expect(received).to.deep.include(['c', 3]);
        // Verify tuple access
        expect(received[0][0]).to.be.a('string');
        expect(received[0][1]).to.be.a('number');
    }

    @test 'in() should handle empty objects'() {
        const received: any[] = [];
        const obj = {};

        this.OBSERVABLE$.subscribe((pair: any) => received.push(pair));
        this.OBSERVABLE$.in(obj);

        expect(received.length).to.be.equal(0);
    }

    @test 'in() should work with pipe transformations'() {
        const received: string[] = [];
        const obj = {name: 'Alice', age: '30', city: 'NYC'};

        this.OBSERVABLE$.pipe()
            .and((tuple: any) => tuple[1].length > 2)
            .subscribe((tuple: any) => received.push(`${tuple[0]}:${tuple[1]}`));

        this.OBSERVABLE$.in(obj);

        expect(received.length).to.be.equal(2);
        expect(received).to.include('name:Alice');
        expect(received).to.include('city:NYC');
    }

    @test 'in() should not emit when disabled'() {
        const received: any[] = [];
        const obj = {x: 10, y: 20};

        this.OBSERVABLE$.subscribe((pair: any) => received.push(pair));
        this.OBSERVABLE$.disable();
        this.OBSERVABLE$.in(obj);

        expect(received.length).to.be.equal(0);
    }

    @test 'in() should respect hasOwnProperty check'() {
        const received: any[] = [];
        const obj = Object.create({inherited: 'value'});
        obj.own = 'ownValue';

        this.OBSERVABLE$.subscribe((tuple: any) => received.push(tuple));
        this.OBSERVABLE$.in(obj);

        expect(received.length).to.be.equal(1);
        expect(received[0]).to.deep.equal(['own', 'ownValue']);
    }

    @test 'in() should work with numeric keys'() {
        const received: any[] = [];
        const obj: Record<number, string> = {1: 'one', 2: 'two', 3: 'three'};

        this.OBSERVABLE$.subscribe((tuple: any) => received.push(tuple));
        this.OBSERVABLE$.in(obj);

        expect(received.length).to.be.equal(3);
        expect(received).to.deep.include(['1', 'one']);
    }

}
