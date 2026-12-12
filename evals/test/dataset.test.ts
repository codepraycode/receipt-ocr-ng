import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { assertGitIgnored } from '../src/guard.ts';
import { scanDataset, selectItems, validateLabel, DIRS } from '../src/dataset.ts';
import { emptyLabel, initDataset } from '../src/init.ts';
import { makeSplit } from '../src/split.ts';
import { report } from '../src/check.ts';
import type { Label } from '../src/types.ts';

const evalsDir = path.resolve(import.meta.dirname, '..');
const tmp = (p = 'evals-ds-') => mkdtempSync(path.join(os.tmpdir(), p));

/** Write a dataset: [id, label] pairs, with an image for each unless listed in `noImage`. */
function makeData(entries: [string, Label][], noImage: string[] = []): string {
    const dir = tmp();
    mkdirSync(path.join(dir, DIRS.images), { recursive: true });
    mkdirSync(path.join(dir, DIRS.labels), { recursive: true });
    for (const [id, label] of entries) {
        writeFileSync(path.join(dir, DIRS.labels, `${id}.json`), JSON.stringify(label));
        if (!noImage.includes(id)) writeFileSync(path.join(dir, DIRS.images, `${id}.png`), 'img');
    }
    return dir;
}

const label = (over: Partial<Label> & { bank?: string | null } = {}): Label => {
    const l = emptyLabel();
    l.verified = over.verified ?? true;
    l.tags.bank = over.bank === undefined ? 'opay' : over.bank;
    if (over.tags) l.tags = over.tags;
    if (over.expected) l.expected = over.expected;
    if (over.prefilled) l.prefilled = true;
    return l;
};

// ---------- validation ----------

test('validateLabel accepts a complete label', () => {
    assert.deepEqual(validateLabel(label()), []);
});

test('validateLabel names the problem but never echoes values', () => {
    const l = label() as unknown as Record<string, Record<string, unknown>>;
    l.expected!.amount = 'SECRET-VALUE-123'; // a string where a number belongs
    delete l.expected!.status;
    l.expected!.surprise = 'SECRET-VALUE-456';
    l.tags!.kind = 'receipt-ish';
    (l.tags!.hard as unknown as string[]) = ['blurry', 'typo'];
    const problems = validateLabel(l);
    assert.ok(problems.some((p) => p.includes('expected.amount must be a number')));
    assert.ok(problems.some((p) => p.includes('expected.status is missing')));
    assert.ok(problems.some((p) => p.includes('unknown field "surprise"')));
    assert.ok(problems.some((p) => p.includes('tags.kind')));
    assert.ok(problems.some((p) => p.includes('unknown tag')));
    assert.ok(!problems.join('\n').includes('SECRET-VALUE'));
});

// ---------- scanning and selecting ----------

test('scanDataset scores only verified labels and reports every problem', () => {
    const dir = makeData(
        [
            ['r-001', label()],
            ['r-002', label({ verified: false, prefilled: true })],
            ['r-003', label()], // label but no image
            ['bad id!', label()],
        ],
        ['r-003'],
    );
    writeFileSync(path.join(dir, DIRS.images, 'r-004.png'), 'img'); // image but no label
    const scan = scanDataset(dir);
    assert.deepEqual(scan.items.map((i) => i.id), ['r-001']);
    assert.deepEqual(scan.unverified, ['r-002']);
    assert.deepEqual(scan.prefilledUnverified, ['r-002']);
    const text = scan.problems.join('\n');
    assert.match(text, /r-003: label has no image/);
    assert.match(text, /r-004: image has no label/);
    assert.match(text, /id has characters other than/);
});

test('selectItems needs a split for dev/test, and applies the limit', () => {
    const dir = makeData([['r-001', label()], ['r-002', label()], ['r-003', label()]]);
    const { items } = scanDataset(dir);
    assert.throws(() => selectItems(items, null, 'dev'), /No split\.json/);
    assert.equal(selectItems(items, null, 'all').length, 3);
    const split = { seed: 1, devShare: 0.7, createdAt: '', dev: ['r-001', 'r-002'], test: ['r-003'] };
    assert.deepEqual(selectItems(items, split, 'dev').map((i) => i.id), ['r-001', 'r-002']);
    assert.deepEqual(selectItems(items, split, 'test').map((i) => i.id), ['r-003']);
    assert.equal(selectItems(items, split, 'dev', 1).length, 1);
});

// ---------- splitting ----------

test('makeSplit is deterministic, disjoint, complete and balanced per bank', () => {
    const ids = Array.from({ length: 20 }, (_, i) => ({
        id: `r-${String(i + 1).padStart(3, '0')}`,
        label: label({ bank: i < 10 ? 'opay' : i < 18 ? 'kuda' : 'uba' }),
    }));
    const a = makeSplit(ids, 7, 0.7);
    const b = makeSplit(ids, 7, 0.7);
    assert.deepEqual({ dev: a.dev, test: a.test }, { dev: b.dev, test: b.test });
    assert.notDeepEqual(makeSplit(ids, 8, 0.7).dev, a.dev); // a different seed gives a different split
    assert.equal(a.dev.length + a.test.length, 20);
    assert.equal(new Set([...a.dev, ...a.test]).size, 20);
    assert.equal(a.dev.filter((id) => a.test.includes(id)).length, 0);
    for (const [bank, [lo, hi]] of [['opay', [0, 10]], ['kuda', [10, 18]], ['uba', [18, 20]]] as const) {
        const group = ids.slice(lo, hi).map((x) => x.id);
        assert.ok(group.some((id) => a.dev.includes(id)), `${bank} appears in dev`);
        assert.ok(group.some((id) => a.test.includes(id)), `${bank} appears in test`);
    }
});

test('makeSplit puts a bank with one receipt in dev', () => {
    const s = makeSplit([{ id: 'r-001', label: label({ bank: 'wema' }) }], 1, 0.7);
    assert.deepEqual(s.dev, ['r-001']);
    assert.deepEqual(s.test, []);
});

test('split command refuses to overwrite an existing split without --force', () => {
    const dir = makeData(Array.from({ length: 6 }, (_, i) => [`r-00${i + 1}`, label()] as [string, Label]));
    const run = (...extra: string[]) =>
        spawnSync('node', [path.join(evalsDir, 'src/split.ts'), '--data-dir', dir, ...extra], { encoding: 'utf8' });
    assert.equal(run().status, 0);
    const before = readFileSync(path.join(dir, 'split.json'), 'utf8');
    const second = run('--seed', '99');
    assert.notEqual(second.status, 0);
    assert.match(second.stderr, /already exists/);
    assert.equal(readFileSync(path.join(dir, 'split.json'), 'utf8'), before);
    assert.equal(run('--seed', '99', '--force').status, 0);
});

// ---------- init ----------

test('init imports under anonymous ids, leaves the source alone, and dedupes by content', async () => {
    const src = tmp('evals-src-');
    writeFileSync(path.join(src, 'Jane Doe receipt.JPG'), 'bytes-A');
    writeFileSync(path.join(src, 'copy-of-same.jpg'), 'bytes-A');
    writeFileSync(path.join(src, 'other.png'), 'bytes-B');
    writeFileSync(path.join(src, 'notes.txt'), 'ignore me');
    const dataDir = tmp();

    const r = await initDataset({ srcDir: src, dataDir });
    assert.equal(r.imported.length, 2);
    assert.equal(r.duplicates, 1);
    assert.deepEqual(readdirSync(path.join(dataDir, DIRS.images)).sort(), ['r-001.jpg', 'r-002.png']);
    assert.ok(!readdirSync(path.join(dataDir, DIRS.images)).join().includes('Jane')); // no names in ids
    assert.deepEqual(readdirSync(src).sort(), ['Jane Doe receipt.JPG', 'copy-of-same.jpg', 'notes.txt', 'other.png']);

    const stub = JSON.parse(readFileSync(path.join(dataDir, DIRS.labels, 'r-001.json'), 'utf8')) as Label;
    assert.equal(stub.verified, false);
    assert.ok(Object.values(stub.expected).every((v) => v === null));
    assert.deepEqual(validateLabel(stub), []);

    // Importing again adds nothing; new files continue the numbering.
    assert.equal((await initDataset({ srcDir: src, dataDir })).imported.length, 0);
    writeFileSync(path.join(src, 'third.webp'), 'bytes-C');
    assert.deepEqual((await initDataset({ srcDir: src, dataDir })).imported, ['r-003']);
});

test('init --prefill fills expected values but never marks them verified', async () => {
    const src = tmp('evals-src-');
    writeFileSync(path.join(src, 'a.jpg'), 'bytes');
    const dataDir = tmp();
    const prefiller = { extractFromBase64: async () => ({ transaction: { amount: 250, status: 'successful', reference: 'EX-1' } }) };
    await initDataset({ srcDir: src, dataDir, prefiller });
    const l = JSON.parse(readFileSync(path.join(dataDir, DIRS.labels, 'r-001.json'), 'utf8')) as Label;
    assert.equal(l.expected.amount, 250);
    assert.equal(l.expected.fee, null);
    assert.equal(l.prefilled, true);
    assert.equal(l.verified, false);
    assert.deepEqual(scanDataset(dataDir).items, []); // not scored until a human verifies it
    assert.deepEqual(scanDataset(dataDir).prefilledUnverified, ['r-001']);
});

// ---------- check report ----------

test('the check report shows counts and gaps, and no receipt values', () => {
    const l = label({ bank: 'opay', expected: { ...emptyLabel().expected, reference: 'SECRET-REF-999', recipient_name: 'SECRET NAME' } });
    l.tags.hard = ['blurry'];
    const dir = makeData([['r-001', l]]);
    const text = report(scanDataset(dir), null);
    assert.match(text, /total verified: 1 \/ 100/);
    assert.match(text, /\[LOW\] opay\s+1 \/ 8/);
    assert.match(text, /hard cases: 1 \/ 1/);
    assert.match(text, /No split yet/);
    assert.ok(!text.includes('SECRET'));
});

// ---------- the privacy guard ----------

function gitRepo(): string {
    const dir = tmp('evals-git-');
    spawnSync('git', ['init', '-q', dir]);
    return dir;
}

test('guard: refuses a folder inside a git repo that is not ignored', () => {
    const repo = gitRepo();
    assert.throws(() => assertGitIgnored(path.join(repo, 'data'), 'The data folder'), /not git-ignored/);
});

test('guard: accepts a folder that git ignores', () => {
    const repo = gitRepo();
    writeFileSync(path.join(repo, '.gitignore'), 'data/\n');
    assert.doesNotThrow(() => assertGitIgnored(path.join(repo, 'data'), 'The data folder'));
});

test('guard: accepts a folder outside any repo', () => {
    assert.doesNotThrow(() => assertGitIgnored(path.join(tmp('evals-plain-'), 'data'), 'The data folder'));
});

test('the real evals data and runs folders are git-ignored in this repo', () => {
    assert.doesNotThrow(() => assertGitIgnored(path.join(evalsDir, 'data'), 'data'));
    assert.doesNotThrow(() => assertGitIgnored(path.join(evalsDir, 'runs'), 'runs'));
});

// ---------- run command guards ----------

test('run command refuses the test split without --confirm-test', () => {
    const r = spawnSync('node', [path.join(evalsDir, 'src/run.ts'), '--split', 'test', '--data-dir', tmp()], {
        encoding: 'utf8',
        env: { ...process.env, GROQ_API_KEY: '' },
    });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /--confirm-test/);
});

test('run command needs an API key, and says where to put it', () => {
    const r = spawnSync('node', [path.join(evalsDir, 'src/run.ts'), '--data-dir', tmp(), '--runs-dir', tmp()], {
        encoding: 'utf8',
        env: { ...process.env, GROQ_API_KEY: '' },
    });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /GROQ_API_KEY is not set/);
    assert.ok(existsSync(evalsDir));
    void copyFileSync;
});
