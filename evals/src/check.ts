import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { assertGitIgnored } from './guard.ts';
import { readSplit, scanDataset, type Scan, type Split } from './dataset.ts';

/** Minimums from PLAN.md, phase 1. */
export const TARGETS = {
    total: 100,
    bankMin: { opay: 8, palmpay: 8, kuda: 8, moniepoint: 8, gtb: 5, access: 5, zenith: 5, uba: 5, firstbank: 5 } as Record<string, number>,
    hardShare: 0.2,
};

function count<T extends string | null>(xs: T[]): Map<string, number> {
    const m = new Map<string, number>();
    for (const x of xs) m.set(x ?? '(not set)', (m.get(x ?? '(not set)') ?? 0) + 1);
    return m;
}

/** A progress report. It names ids, tags and counts, never receipt values. */
export function report(scan: Scan, split: Split | null): string {
    const out: string[] = [];
    const n = scan.items.length;
    const mark = (ok: boolean) => (ok ? 'ok ' : 'LOW');

    out.push(`Images ${scan.imageIds.length}, labels ${scan.labelIds.length}, verified ${n}, unverified ${scan.unverified.length}` +
        (scan.prefilledUnverified.length ? ` (${scan.prefilledUnverified.length} pre-filled from a model, not yet checked)` : ''));
    out.push(`[${mark(n >= TARGETS.total)}] total verified: ${n} / ${TARGETS.total}`);

    out.push('\nBy bank (verified):');
    const banks = count(scan.items.map((i) => i.label.tags.bank));
    for (const [bank, min] of Object.entries(TARGETS.bankMin)) {
        const c = banks.get(bank) ?? 0;
        out.push(`  [${mark(c >= min)}] ${bank.padEnd(12)} ${c} / ${min}`);
    }
    for (const [bank, c] of banks) if (!(bank in TARGETS.bankMin)) out.push(`        ${bank.padEnd(12)} ${c}`);

    out.push('\nBy kind (verified):');
    for (const [k, c] of count(scan.items.map((i) => i.label.tags.kind))) out.push(`        ${k.padEnd(14)} ${c}`);

    const hard = scan.items.filter((i) => i.label.tags.hard.length > 0).length;
    out.push(`\n[${mark(n === 0 ? false : hard / n >= TARGETS.hardShare)}] hard cases: ${hard} / ${n} (target at least ${TARGETS.hardShare * 100}%)`);
    for (const [h, c] of count(scan.items.flatMap((i) => i.label.tags.hard))) out.push(`        ${h.padEnd(14)} ${c}`);

    if (split) {
        const covered = new Set([...split.dev, ...split.test]);
        const missing = scan.items.filter((i) => !covered.has(i.id)).map((i) => i.id);
        out.push(`\nSplit (seed ${split.seed}): dev ${split.dev.length}, test ${split.test.length}` +
            (missing.length ? `. NOT in the split: ${missing.join(', ')} (verified after the split was made)` : ''));
    } else {
        out.push('\nNo split yet.');
    }

    out.push(scan.problems.length ? `\n${scan.problems.length} PROBLEM(S):` : '\nNo problems found.');
    for (const p of scan.problems) out.push(`  - ${p}`);
    return out.join('\n');
}

async function main(): Promise<void> {
    const evalsDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
    const { values } = parseArgs({ options: { 'data-dir': { type: 'string', default: path.join(evalsDir, 'data') } } });
    const dataDir = path.resolve(values['data-dir']!);
    assertGitIgnored(dataDir, 'The data folder');
    const scan = scanDataset(dataDir);
    console.log(report(scan, readSplit(dataDir)));
    process.exitCode = scan.problems.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch((e: unknown) => {
        console.error(`Error: ${(e as Error).message}`);
        process.exit(1);
    });
}
