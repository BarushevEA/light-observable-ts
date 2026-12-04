import {suite, test} from '@testdeck/mocha';
import * as _chai from 'chai';
import {expect} from 'chai';
import {Observable} from "../src/Libraries/Observables/Observable";
import {OrderedObservable} from "../src/Libraries/Observables/OrderedObservable";
import {IOrder} from "../src/Libraries/Observables/Types";

_chai.should();
_chai.expect;

@suite
class ObservablePipeObsTest {
    private OBSERVABLE$: Observable<string>;

    before() {
        this.OBSERVABLE$ = new Observable('');
    }

    @test 'subscribe observable'() {
        let errorCounter = 0;
        let counter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            console.log("==================> ERROR", errorMessage);
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };

        const observable1 = new Observable("");
        const observable2 = new Observable("");

        const listener1 = (data: string) => {
            counter++;
            expect(data).to.be.equal('test');
        }
        const listener2 = (data: string) => {
            counter++;
            expect(data).to.be.equal('test');
        }
        const listener3 = (data: string) => {
            counter++;
            expect(data).to.be.equal('test');
        }

        observable1.subscribe(listener1, errorHandler);
        observable2.subscribe(listener2, errorHandler);

        this.OBSERVABLE$.subscribe(observable1, errorHandler);
        this.OBSERVABLE$.subscribe(observable2, errorHandler);
        this.OBSERVABLE$.subscribe(listener3, errorHandler);

        this.OBSERVABLE$.next('test');

        expect(3).to.be.equal(counter);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'subscribe observable with pipe'() {
        let errorCounter = 0;
        let counter1 = 0;
        let counter2 = 0;
        let counter3 = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            console.log("==================> ERROR", errorMessage);
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };

        const observable1 = new Observable("");
        const observable2 = new Observable("");

        const listener1 = (data: string) => {
            counter1++;
            expect(data).to.be.equal('test1');
        }
        const listener2 = (data: string) => {
            counter2++;
            expect(data).to.be.equal('test2');
        }
        const listener3 = () => {
            counter3++;
        }

        observable1.subscribe(listener1, errorHandler);
        observable2.subscribe(listener2, errorHandler);

        this.OBSERVABLE$.pipe()
            .and((str) => str === 'test1')
            .subscribe(observable1, errorHandler);
        this.OBSERVABLE$.pipe()
            .and((str) => str === 'test2')
            .subscribe(observable2, errorHandler);
        this.OBSERVABLE$.subscribe(listener3, errorHandler);

        this.OBSERVABLE$.next('test1');
        this.OBSERVABLE$.next('test1');
        this.OBSERVABLE$.next('test1');
        this.OBSERVABLE$.next('test1');

        this.OBSERVABLE$.next('test2');
        this.OBSERVABLE$.next('test2');
        this.OBSERVABLE$.next('test2');

        expect(4).to.be.equal(counter1);
        expect(3).to.be.equal(counter2);
        expect(7).to.be.equal(counter3);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'pipe chain and group of listeners'() {
        let errorCounter = 0;
        let counter = 0;
        let counter1 = 0;
        let counter2 = 0;
        let counter3 = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            errorCounter++;
            console.log("==================> ERROR", errorMessage);
            expect(false).to.be.equal(!!errorMessage);
        };
        const globalCounter = () => counter++;
        const listener1 = (str) => {
            counter1++;
            expect("111").to.be.equal(str);
        };
        const listener2 = (str) => {
            counter2++;
            expect("222").to.be.equal(str);
        };
        const listener3 = (str) => {
            counter3++;
            expect("333").to.be.equal(str);
        };


        const observable1 = new Observable("");
        const observable2 = new Observable("");
        const observable3 = new Observable("");

        observable1.pipe()
            .and((str) => str === "111")
            .subscribe(listener1);

        observable2.pipe()
            .and((str) => str === "222")
            .subscribe(listener2);

        observable3.pipe()
            .and((str) => str === "333")
            .subscribe(listener3);

        this.OBSERVABLE$.pipe()
            .and(data => data.length > 2)
            .subscribe([
                globalCounter,
                observable1,
                observable2,
                observable3
            ], errorHandler);

        this.OBSERVABLE$.of([
            "1",
            "1",
            "111",
            "111",
            "1",
            "222",
            "1",
            "222",
            "222",
            "444",
            "333",
            "444",
            "444",
        ]);

        expect(2).to.be.equal(counter1);
        expect(3).to.be.equal(counter2);
        expect(1).to.be.equal(counter3);
        expect(9).to.be.equal(counter);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'advanced usage: filters, pipes, switch/case, observable-to-observable'() {
        // Constants
        const HAIR = { BLOND: "BLOND", BLACK: "BLACK", BROWN: "BROWN" };
        const GENDER = { MAN: "MAN", WOMAN: "WOMAN" };
        const MAJOR = { DOCTOR: "DOCTOR", DRIVER: "DRIVER", CHILD: "CHILD" };

        // Person class
        class Person {
            constructor(
                public name: string,
                public age: number,
                public gender: string,
                public major: string,
                public hairColor: string
            ) {}
        }

        // Create Observables
        const personal$ = new Observable<Person | null>(null);
        const men$ = new Observable<Person | null>(null);
        const women$ = new Observable<Person | null>(null);

        // Define filters
        const youngAgeFilter = (person: Person | null) => person !== null && person.age > 17;
        const oldAgeFilter = (person: Person | null) => person !== null && person.age < 60;
        const menFilter = (person: Person | null) => person !== null && person.gender === GENDER.MAN;
        const womenFilter = (person: Person | null) => person !== null && person.gender === GENDER.WOMAN;
        const blondFilter = (person: Person | null) => person !== null && person.hairColor === HAIR.BLOND;
        const blackFilter = (person: Person | null) => person !== null && person.hairColor === HAIR.BLACK;

        const personValidationFilters = [
            (person: Person | null) => !!person,
            (person: Person | null) => person !== null && "name" in person,
            (person: Person | null) => person !== null && "age" in person,
            (person: Person | null) => person !== null && "gender" in person,
            (person: Person | null) => person !== null && "major" in person,
            (person: Person | null) => person !== null && "hairColor" in person,
        ];

        // Collect results
        const menReadyToWork: string[] = [];
        const womenReadyToWork: string[] = [];
        const blondAndBlackPeople: string[] = [];

        // Apply filters to men$ and women$
        men$.addFilter()
            .allOf(personValidationFilters)
            .and(menFilter);

        women$.addFilter()
            .allOf(personValidationFilters)
            .and(womenFilter);

        // Subscribe callbacks
        men$.pipe()!
            .allOf(personValidationFilters)
            .subscribe((worker: Person | null) => {
                if (worker) menReadyToWork.push(`${worker.name} ${worker.age} ${worker.major}`);
            });

        women$.pipe()!
            .allOf(personValidationFilters)
            .subscribe((worker: Person | null) => {
                if (worker) womenReadyToWork.push(`${worker.name} ${worker.age} ${worker.major}`);
            });

        // Stream by age filters to men$/women$
        personal$.pipe()!
            .and(youngAgeFilter)
            .and(oldAgeFilter)
            .subscribe([men$, women$]);

        // Stream by hair color
        personal$.pipe()!
            .choice()
            .or(blackFilter)
            .or(blondFilter)
            .subscribe((person: Person | null) => {
                if (person) blondAndBlackPeople.push(`${person.name} ${person.age} ${person.hairColor}`);
            });

        // Stream people
        personal$.of([
            new Person('Alex', 35, GENDER.MAN, MAJOR.DOCTOR, HAIR.BLOND),
            new Person('John', 45, GENDER.MAN, MAJOR.DRIVER, HAIR.BLACK),
            new Person('Alice', 30, GENDER.WOMAN, MAJOR.DOCTOR, HAIR.BROWN),
            new Person('Sophia', 36, GENDER.WOMAN, MAJOR.DRIVER, HAIR.BLOND),
            new Person('Matthew', 15, GENDER.MAN, MAJOR.CHILD, HAIR.BROWN),
            new Person('Emily', 17, GENDER.WOMAN, MAJOR.CHILD, HAIR.BLACK),
            new Person('James', 40, GENDER.MAN, MAJOR.DOCTOR, HAIR.BLOND),
            new Person('Emma', 35, GENDER.WOMAN, MAJOR.DRIVER, HAIR.BROWN),
            new Person('Michael', 15, GENDER.MAN, MAJOR.CHILD, HAIR.BLACK),
            new Person('Olivia', 16, GENDER.WOMAN, MAJOR.CHILD, HAIR.BLOND)
        ]);

        // Verify men ready to work (age 18-59, gender MAN)
        expect(menReadyToWork).to.deep.equal([
            'Alex 35 DOCTOR',
            'John 45 DRIVER',
            'James 40 DOCTOR'
        ]);

        // Verify women ready to work (age 18-59, gender WOMAN)
        expect(womenReadyToWork).to.deep.equal([
            'Alice 30 DOCTOR',
            'Sophia 36 DRIVER',
            'Emma 35 DRIVER'
        ]);

        // Verify blond and black hair of people (all ages)
        expect(blondAndBlackPeople).to.deep.equal([
            'Alex 35 BLOND',
            'John 45 BLACK',
            'Sophia 36 BLOND',
            'Emily 17 BLACK',
            'James 40 BLOND',
            'Michael 15 BLACK',
            'Olivia 16 BLOND'
        ]);
    }

}
