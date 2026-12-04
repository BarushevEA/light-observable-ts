export type BenchmarkMetrics = Record<string, {samples: number; total: number}>;

export function logicalWorkUnits(name: string): number {
    const subscribers = Number(name.match(/(\d+)\s+(?:subscribers|listeners)/)?.[1] ?? 1);
    const operators = Number(name.match(/(\d+)\s+operators/)?.[1]
        ?? (/filter\s*\+\s*map|shared transformed|group fan-out/i.test(name) ? 2
            : (/scan|fold|reduction/i.test(name) ? 1 : 0)));
    const isShared = /shared transformed|group fan-out/i.test(name);
    const operatorExecutions = operators * (isShared ? 1 : subscribers);

    // Count both logical operator executions and final listener deliveries.
    // Shared pipelines execute operators once, then fan out to N listeners.
    return operatorExecutions + subscribers;
}

export function recordBenchmark(metrics: BenchmarkMetrics, name: string, target: any): number {
    const logicalOpsPerSec = target.hz * logicalWorkUnits(name);
    const key = String(target.name).split(' ')[0];
    const entry = metrics[key] ?? (metrics[key] = {samples: 0, total: 0});
    entry.samples++;
    entry.total += logicalOpsPerSec;
    return logicalOpsPerSec;
}

export function printBenchmarkAverage(label: string, metrics: BenchmarkMetrics): void {
    console.log(`\n${label} average logical ops/sec:`);
    for (const [name, entry] of Object.entries(metrics)) {
        console.log(`  ${name}: ${(entry.total / entry.samples).toFixed(0)}`);
    }
}
