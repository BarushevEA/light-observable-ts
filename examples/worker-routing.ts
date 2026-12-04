import {Observable} from '../src/Libraries/Observables';

type Worker = {name: string; age: number; gender: 'man' | 'woman'};

const workers$ = new Observable<Worker>();
const men$ = new Observable<Worker>();
const women$ = new Observable<Worker>();

men$.addFilter().and(worker => worker.gender === 'man');
women$.addFilter().and(worker => worker.gender === 'woman');

men$.subscribe(worker => console.log('Men:', worker.name));
women$.subscribe(worker => console.log('Women:', worker.name));

workers$.pipe()
    .and(worker => worker.age >= 18 && worker.age < 60)
    .subscribe([men$, women$]);

workers$.of([
    {name: 'Alex', age: 35, gender: 'man'},
    {name: 'Alice', age: 30, gender: 'woman'},
    {name: 'Emily', age: 17, gender: 'woman'},
]);

workers$.destroy();
men$.destroy();
women$.destroy();
