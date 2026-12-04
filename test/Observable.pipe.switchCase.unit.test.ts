import {suite, test} from '@testdeck/mocha';
import * as _chai from 'chai';
import {expect} from 'chai';
import {Observable} from "../src/Libraries/Observables/Observable";
import {OrderedObservable} from "../src/Libraries/Observables/OrderedObservable";
import {IOrder} from "../src/Libraries/Observables/Types";

_chai.should();
_chai.expect;

@suite
class ObservablePipeSwitchCaseTest {
    private OBSERVABLE$: Observable<string>;

    before() {
        this.OBSERVABLE$ = new Observable('');
    }

    @test 'pipe chain switch/case'() {
        let errorCounter = 0;
        let counter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            console.log("==================> ERROR", errorMessage);
            expect(false).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const listener1 = (data: string) => {
            counter++;
            if (counter === 1) expect("111").to.be.equal(data);
            if (counter === 2) expect("222").to.be.equal(data);
            if (counter === 3) expect("333").to.be.equal(data);
            if (counter === 4) expect("333").to.be.equal(data);
        };
        this.OBSERVABLE$.pipe()
            .choice()
            .or(data => data === "111")
            .or(data => data === "222")
            .or(data => data === "333")
            .subscribe(listener1, errorHandler);

        this.OBSERVABLE$.next("111");
        this.OBSERVABLE$.next("1234");
        this.OBSERVABLE$.next("11111");
        this.OBSERVABLE$.next("11115");
        this.OBSERVABLE$.next("1");
        this.OBSERVABLE$.next("22325");
        this.OBSERVABLE$.next("222");
        this.OBSERVABLE$.next("333");
        this.OBSERVABLE$.next("333");

        expect(4).to.be.equal(counter);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'pipe chain emitByPositive + switch/case'() {
        let errorCounter = 0;
        let counter = 0;

        const GENDER = {
            MAN: "MAN",
            WOMAN: "WOMAN"
        }

        const MAJOR = {
            DOCTOR: "DOCTOR",
            LAWYER: "LAWYER",
            ACTOR: "ACTOR",
            DRIVER: "DRIVER",
            FARMER: "FARMER",
            CHILD: "CHILD",
        }

        class Person {
            constructor(public name, public age, public gender, public major) {
                this.name = name;
                this.age = age;
                this.gender = gender;
                this.major = major;
            }
        }

        const observable$ = new Observable<Person>(null);

        const manFilter = person => person.gender === GENDER.MAN;
        const manListener = person => {
            counter++
            console.log("=> manListener", person);
            if (counter === 1) {
                expect(person.gender).to.be.equal(GENDER.MAN);
                expect(true).to.be.equal(person.age > 17 && person.age < 60);
            }
            if (counter === 2) {
                expect(person.gender).to.be.equal(GENDER.MAN);
                expect(true).to.be.equal(person.age > 17 && person.age < 60);
            }
        };

        observable$.pipe()
            .and(manFilter)
            .choice()
            .or(person => person.age > 17 && person.age < 60)
            .or(person => person.major === MAJOR.FARMER)
            .subscribe(manListener);

        observable$.of([
            new Person("Andrey", 16, GENDER.MAN, MAJOR.CHILD),
            new Person("Irog", 6, GENDER.MAN, MAJOR.CHILD),
            new Person("Dasha", 18, GENDER.WOMAN, MAJOR.FARMER),
            new Person("Tolya", 10, GENDER.MAN, MAJOR.CHILD),
            new Person("Kostya", 35, GENDER.MAN, MAJOR.DRIVER),
            new Person("Natasha", 60, GENDER.WOMAN, MAJOR.ACTOR),
            new Person("Kiril", 25, GENDER.MAN, MAJOR.FARMER),
            new Person("Karina", 30, GENDER.WOMAN, MAJOR.DOCTOR),
            new Person("Sofia", 45, GENDER.WOMAN, MAJOR.LAWYER),
            new Person("Judy", 55, GENDER.WOMAN, MAJOR.DOCTOR),
        ])


        expect(2).to.be.equal(counter);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'refine arr'() {
        let errorCounter = 0;
        let glCounter = 0;
        let targetCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            console.log("==================> ERROR", errorMessage);
            expect(true).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const globalCounter = () => glCounter++;
        const targetListener = () => {
            targetCounter++;
        };
        const targetObservable$ = new Observable("");
        targetObservable$
            .pipe()
            .and(str => str.includes("1"))
            .allOf([
                str => str.includes("2"),
                str => str.length < 5,
            ])
            .subscribe(targetListener);

        this.OBSERVABLE$.subscribe([globalCounter, targetObservable$], errorHandler);

        this.OBSERVABLE$.of([
            "1",
            "12",
            "123",
            "123",
            "1234",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
        ]);

        expect(12).to.be.equal(glCounter);
        expect(4).to.be.equal(targetCounter);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'refine arr (pushRefiners not array)'() {
        let errorCounter = 0;
        let glCounter = 0;
        let targetCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            console.log("==================> ERROR", errorMessage);
            expect(true).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const globalCounter = () => glCounter++;
        const targetListener = () => {
            targetCounter++;
        };
        const targetObservable$ = new Observable("");
        targetObservable$.pipe()
            .and(str => str.includes("1"))
            .allOf(<any>"10")
            .and(str => str.includes("5"))
            .subscribe(targetListener);

        this.OBSERVABLE$.subscribe([globalCounter, targetObservable$], errorHandler);

        this.OBSERVABLE$.of([
            "1",
            "12",
            "123",
            "123",
            "1234",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
        ]);

        expect(12).to.be.equal(glCounter);
        expect(7).to.be.equal(targetCounter);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'pipe cases arr'() {
        let errorCounter = 0;
        let glCounter = 0;
        let targetCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            console.log("==================> ERROR", errorMessage);
            expect(true).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const globalCounter = () => glCounter++;
        const targetListener = () => {
            targetCounter++;
        };
        const targetObservable$ = new Observable("");
        targetObservable$.pipe()
            .choice()
            .anyOf([
                str => str.includes("2"),
                str => str.includes("5"),
            ])
            .or(str => str.includes("7"))
            .subscribe(targetListener);

        this.OBSERVABLE$.subscribe([globalCounter, targetObservable$], errorHandler);

        this.OBSERVABLE$.of([
            "1",
            "2",
            "3",
            "4",
            "5",
            "6",
            "7",
            "8",
            "9",
            "10",
            "11",
            "12",
            "13",
            "14",
            "15",
            "16",
        ]);

        expect(16).to.be.equal(glCounter);
        expect(5).to.be.equal(targetCounter);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'pipe cases arr (pushCases not array)'() {
        let errorCounter = 0;
        let glCounter = 0;
        let targetCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            console.log("==================> ERROR", errorMessage);
            expect(true).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const globalCounter = () => glCounter++;
        const targetListener = () => {
            targetCounter++;
        };
        const targetObservable$ = new Observable("");
        targetObservable$.pipe()
            .choice()
            .or(str => str.includes("7"))
            .anyOf(<any>10)
            .or(str => str.includes("6"))
            .subscribe(targetListener);

        this.OBSERVABLE$.subscribe([globalCounter, targetObservable$], errorHandler);

        this.OBSERVABLE$.of([
            "1",
            "2",
            "3",
            "4",
            "5",
            "6",
            "7",
            "8",
            "9",
            "10",
            "11",
            "12",
            "13",
            "14",
            "15",
            "16",
        ]);

        expect(16).to.be.equal(glCounter);
        expect(3).to.be.equal(targetCounter);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'then by arr'() {
        let errorCounter = 0;
        let glCounter = 0;
        let targetCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            console.log("==================> ERROR", errorMessage);
            expect(true).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const globalCounter = () => glCounter++;
        const targetListener = () => {
            targetCounter++;
        };
        const targetObservable$ = new Observable("");
        targetObservable$
            .pipe()
            .and(str => str.includes("2"))
            .map<number>(str => str.length)
            .and(num => num > 3)
            .subscribe(targetListener);

        this.OBSERVABLE$.subscribe([globalCounter, targetObservable$], errorHandler);

        this.OBSERVABLE$.of([
            "1",
            "12",
            "123",
            "123",
            "1234",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
        ]);

        expect(12).to.be.equal(glCounter);
        expect(8).to.be.equal(targetCounter);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'then by arr once'() {
        let errorCounter = 0;
        let glCounter = 0;
        let targetCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            console.log("==================> ERROR", errorMessage);
            expect(true).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const globalCounter = () => glCounter++;
        const targetListener = (num: number) => {
            targetCounter++;
            expect(5).to.be.equal(num);
        };
        const targetObservable$ = new Observable("");
        targetObservable$
            .pipe()
            .and(str => str.includes("2"))
            .map<number>(str => str.length)
            .and(num => num > 4)
            .once()
            .subscribe(targetListener);

        this.OBSERVABLE$.subscribe([globalCounter, targetObservable$], errorHandler);

        this.OBSERVABLE$.of([
            "1",
            "12",
            "123",
            "123",
            "1234",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
        ]);

        expect(12).to.be.equal(glCounter);
        expect(1).to.be.equal(targetCounter);
        expect(0).to.be.equal(errorCounter);
    }

    @test 'then by arr once and multiply'() {
        let errorCounter = 0;
        let glCounter = 0;
        let targetCounter = 0;
        const errorHandler = (errorData: any, errorMessage: any) => {
            console.log("==================> ERROR", errorMessage);
            expect(true).to.be.equal(!!errorMessage);
            errorCounter++;
        };
        const globalCounter = () => glCounter++;
        const targetListener = (num: number) => {
            targetCounter++;
            expect(10).to.be.equal(num);
        };
        const targetObservable$ = new Observable("");
        targetObservable$
            .pipe()
            .and(str => str.includes("2"))
            .map<number>(str => str.length)
            .and(num => num > 4)
            .map<number>(num => num * 2)
            .once()
            .subscribe(targetListener);

        this.OBSERVABLE$.subscribe([globalCounter, targetObservable$], errorHandler);

        this.OBSERVABLE$.of([
            "1",
            "12",
            "123",
            "123",
            "1234",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
            "12345",
        ]);

        expect(12).to.be.equal(glCounter);
        expect(1).to.be.equal(targetCounter);
        expect(0).to.be.equal(errorCounter);
    }

    // ==================== EDGE CASES ====================

}
