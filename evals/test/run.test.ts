import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { backoffMs, isRetryable, readPredictions, runEval, type Extractor } from '../src/run.ts';
import type { Item } from '../src/dataset.ts';
import { emptyLabel } from '../src/init.ts';

const tmp = () => mkdtempSync(path.join(os.tmpdir(), 'evals-run-'));

function items(n: number): Item[] {
    const dir = tmp();
    return Array.from({ length: n }, (_, i) => {
        const id = `r-${String(i + 1).padStart(3, '0')}`;
        const imagePath = path.join(dir, `${id}.jpg`);
        writeFileSync(imagePath, 'not-a-real-image');
        return { id, imagePath, mediaType: 'image/jpeg', label: emptyLabel() };
    });
}

const OK = {
    transaction: { amount: 100, status: 'successful' },
    rawResponse: '{}',
    model: 'm',
    usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
};
const httpError = (status: number) => Object.assign(new Error(`HTTP ${status}`), { status });
const noSleep = async () => {};

/** An extractor that plays back `script` (one entry per call): a result, or an Error to throw. */
function scripted(...script: (typeof OK | Error | { transaction: null; rawResponse: string; error: string })[]): Extractor & { calls: number } {
    const ex = {
        calls: 0,
        async extractFromBase64() {
            const step = script[Math.min(ex.calls++, script.length - 1)]!;
            if (step instanceof Error) throw step;
            return step;
        },
    };
    return ex;
}

test('a good receipt records model, usage, latency and one attempt', async () => {
    const runDir = tmp();
    await runEval({ runDir, items: items(1), extractor: scripted(OK), model: 'm', sleep: noSleep });
    const p = readPredictions(runDir).get('r-001')!;
    assert.equal(p.ok, true);
    assert.equal(p.errorType, 'none');
    assert.equal(p.attempts, 1);
    assert.equal(p.model, 'm');
    assert.deepEqual(p.usage, OK.usage);
    assert.equal(typeof p.latencyMs, 'number');
    assert.deepEqual(p.transaction, OK.transaction);
});

test('a rate limit (429) is retried, then succeeds', async () => {
    const runDir = tmp();
    let slept = 0;
    const ex = scripted(httpError(429), OK);
    await runEval({ runDir, items: items(1), extractor: ex, model: 'm', sleep: async () => void slept++ });
    const p = readPredictions(runDir).get('r-001')!;
    assert.equal(p.ok, true);
    assert.equal(p.attempts, 2);
    assert.equal(slept, 1);
});

test('a client error (400) is not retried and is an api failure', async () => {
    const runDir = tmp();
    const ex = scripted(httpError(400));
    await runEval({ runDir, items: items(1), extractor: ex, model: 'm', sleep: noSleep });
    const p = readPredictions(runDir).get('r-001')!;
    assert.equal(p.errorType, 'api');
    assert.equal(p.httpStatus, 400);
    assert.equal(p.attempts, 1);
    assert.equal(ex.calls, 1);
});

test('persistent server errors stop after maxAttempts', async () => {
    const runDir = tmp();
    const ex = scripted(httpError(503));
    await runEval({ runDir, items: items(1), extractor: ex, model: 'm', maxAttempts: 3, sleep: noSleep });
    assert.equal(ex.calls, 3);
    assert.equal(readPredictions(runDir).get('r-001')!.attempts, 3);
    assert.equal(readPredictions(runDir).get('r-001')!.errorType, 'api');
});

test('a network error without a status is retried', async () => {
    const runDir = tmp();
    const ex = scripted(new Error('fetch failed'), OK);
    await runEval({ runDir, items: items(1), extractor: ex, model: 'm', sleep: noSleep });
    assert.equal(readPredictions(runDir).get('r-001')!.attempts, 2);
});

test('unparseable output is a parse failure, kept raw, not retried', async () => {
    const runDir = tmp();
    const ex = scripted({ transaction: null, rawResponse: 'garbage', error: 'Failed to parse' });
    await runEval({ runDir, items: items(1), extractor: ex, model: 'm', sleep: noSleep });
    const p = readPredictions(runDir).get('r-001')!;
    assert.equal(p.errorType, 'parse');
    assert.equal(p.ok, false);
    assert.equal(p.rawResponse, 'garbage');
    assert.equal(ex.calls, 1);
});

test('empty model output is its own category, not an api failure', async () => {
    const runDir = tmp();
    const ex = scripted(new Error('No response content received from Groq API.'));
    await runEval({ runDir, items: items(1), extractor: ex, model: 'm', sleep: noSleep });
    assert.equal(readPredictions(runDir).get('r-001')!.errorType, 'empty');
    assert.equal(ex.calls, 1);
});

test('resume: finished receipts are skipped, api failures are tried again, parse failures are not', async () => {
    const runDir = tmp();
    const its = items(3);
    // First run: r-001 ok, r-002 parse failure, r-003 api failure (400, no retry).
    const first = {
        calls: 0,
        async extractFromBase64() {
            const n = ++first.calls;
            if (n === 1) return OK;
            if (n === 2) return { transaction: null, rawResponse: 'x', error: 'Failed to parse' };
            throw httpError(400);
        },
    };
    await runEval({ runDir, items: its, extractor: first, model: 'm', sleep: noSleep });

    const second = scripted(OK);
    const summary = await runEval({ runDir, items: its, extractor: second, model: 'm', sleep: noSleep });
    assert.equal(summary.skipped, 2); // r-001 and r-002 already have the model's answer
    assert.equal(second.calls, 1); // only r-003
    assert.equal(readPredictions(runDir).get('r-003')!.ok, true); // later line supersedes the failure
    assert.equal(readPredictions(runDir).get('r-002')!.errorType, 'parse');
    assert.equal(readFileSync(path.join(runDir, 'predictions.jsonl'), 'utf8').trim().split('\n').length, 4); // append-only
});

test('force re-runs everything', async () => {
    const runDir = tmp();
    const its = items(2);
    await runEval({ runDir, items: its, extractor: scripted(OK), model: 'm', sleep: noSleep });
    const ex = scripted(OK);
    await runEval({ runDir, items: its, extractor: ex, model: 'm', sleep: noSleep, force: true });
    assert.equal(ex.calls, 2);
});

test('never more receipts in flight than the concurrency limit', async () => {
    const runDir = tmp();
    let inFlight = 0;
    let peak = 0;
    const ex: Extractor = {
        async extractFromBase64() {
            peak = Math.max(peak, ++inFlight);
            await new Promise((r) => setTimeout(r, 5));
            inFlight--;
            return OK;
        },
    };
    await runEval({ runDir, items: items(8), extractor: ex, model: 'm', concurrency: 2, sleep: noSleep });
    assert.equal(peak, 2);
    assert.equal(readPredictions(runDir).size, 8);
});

test('retry classification and Retry-After handling', () => {
    assert.equal(isRetryable({ status: 429 }), true);
    assert.equal(isRetryable({ status: 500 }), true);
    assert.equal(isRetryable({ status: 401 }), false);
    assert.equal(isRetryable({ message: 'ECONNRESET' }), true);
    assert.equal(isRetryable({ message: 'something else' }), false);
    assert.equal(backoffMs(1, { headers: { 'retry-after': '7' } }), 7000);
    assert.equal(backoffMs(1, { headers: new Headers({ 'retry-after': '3' }) }), 3000);
    assert.ok(backoffMs(3, {}) >= 8000 && backoffMs(3, {}) < 8500); // 2s * 2^2, plus jitter
    assert.ok(backoffMs(10, {}) <= 60_000);
});

test('the run directory is created if missing', async () => {
    const runDir = path.join(tmp(), 'nested', 'run');
    await runEval({ runDir, items: items(1), extractor: scripted(OK), model: 'm', sleep: noSleep });
    mkdirSync(runDir, { recursive: true });
    assert.equal(readPredictions(runDir).size, 1);
});
