import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { assertGitIgnored } from './guard.ts';
import { scanDataset, SPLIT_FILE, type Item, type Split } from './dataset.ts';

/** FNV-1a: a small, stable string hash, so the same seed and ids always give the same split. */
function hash(s: string): number {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h;
}

/**
 * Split into dev and test, separately within each bank so both sets cover the
 * same banks. Deterministic for a given seed. A bank with a single receipt goes to dev.
 */
export function makeSplit(items: Pick<Item, 'id' | 'label'>[], seed: number, devShare: number): Split {
    const groups = new Map<string, string[]>();
    for (const it of items) {
        const bank = it.label.tags.bank ?? 'unknown';
        (groups.get(bank) ?? groups.set(bank, []).get(bank)!).push(it.id);
    }
    const dev: string[] = [];
    const test: string[] = [];
    for (const ids of [...groups.values()]) {
        ids.sort((a, b) => hash(`${seed}:${a}`) - hash(`${seed}:${b}`) || a.localeCompare(b));
        const nDev = ids.length === 1 ? 1 : Math.min(ids.length - 1, Math.max(1, Math.round(ids.length * devShare)));
        dev.push(...ids.slice(0, nDev));
        test.push(...ids.slice(nDev));
    }
    return { seed, devShare, createdAt: new Date().toISOString(), dev: dev.sort(), test: test.sort() };
}

async function main(): Promise<void> {
    const evalsDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
    const { values } = parseArgs({
        options: {
            seed: { type: 'string', default: '1' },
            'dev-share': { type: 'string', default: '0.7' },
            force: { type: 'boolean', default: false },
            'data-dir': { type: 'string', default: path.join(evalsDir, 'data') },
        },
    });
    const dataDir = path.resolve(values['data-dir']!);
    assertGitIgnored(dataDir, 'The data folder');

    const file = path.join(dataDir, SPLIT_FILE);
    if (existsSync(file) && !values.force) {
        throw new Error(
            'split.json already exists. Re-splitting after you have looked at results leaks the test set into ' +
                'your tuning. Pass --force only if you really mean to start over.',
        );
    }
    const scan = scanDataset(dataDir);
    if (scan.problems.length) throw new Error(`The dataset has ${scan.problems.length} problem(s). Run the check step first.`);
    if (scan.items.length < 2) throw new Error('Need at least 2 verified receipts to split.');

    const split = makeSplit(scan.items, Number(values.seed), Number(values['dev-share']));
    writeFileSync(file, JSON.stringify(split, null, 2) + '\n');
    console.log(`Split ${scan.items.length} verified receipts: dev=${split.dev.length}, test=${split.test.length} (seed ${split.seed}).`);
    console.log('Tune on dev. Run test once, at the end.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch((e: unknown) => {
        console.error(`Error: ${(e as Error).message}`);
        process.exit(1);
    });
}
