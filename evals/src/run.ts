import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createExtractor, DEFAULT_MODEL } from 'receipt-ocr-ng';
import { assertGitIgnored } from './guard.ts';
import { readSplit, scanDataset, selectItems, type Item, type MediaType, type SplitName } from './dataset.ts';
import type { ErrorType, Prediction, Value } from './types.ts';

/** The part of ReceiptExtractor the runner needs. Tests pass a fake. */
export interface Extractor {
    extractFromBase64(
        base64: string,
        mediaType: MediaType,
    ): Promise<{
        transaction: object | null;
        rawResponse: string;
        error?: string;
        model?: string;
        usage?: { promptTokens: number; completionTokens: number; totalTokens: number };
    }>;
}

export interface RunOptions {
    runDir: string;
    items: Item[];
    extractor: Extractor;
    model: string;
    /** Receipts in flight at once. The plan says one or two. */
    concurrency?: number;
    maxAttempts?: number;
    /** Re-run receipts that already have a prediction. */
    force?: boolean;
    sleep?: (ms: number) => Promise<void>;
    log?: (line: string) => void;
}

export interface RunSummary {
    attempted: number;
    skipped: number;
    byErrorType: Record<ErrorType, number>;
}

const PREDICTIONS = 'predictions.jsonl';

/** Last line per id wins, so a retried receipt supersedes its earlier failure. */
export function readPredictions(runDir: string): Map<string, Prediction> {
    const file = path.join(runDir, PREDICTIONS);
    const out = new Map<string, Prediction>();
    if (!existsSync(file)) return out;
    for (const line of readFileSync(file, 'utf8').split('\n')) {
        if (!line.trim()) continue;
        const p = JSON.parse(line) as Prediction;
        out.set(p.id, p);
    }
    return out;
}

interface ErrorLike {
    status?: number;
    message?: string;
    headers?: unknown;
}

const NETWORK_RE = /fetch failed|ECONN|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|socket hang up|timed out|Connection error/i;

/** Rate limits, server errors and network problems are worth retrying. A 400 or 401 will not get better. */
export function isRetryable(err: ErrorLike): boolean {
    if (typeof err.status === 'number') return err.status === 429 || err.status >= 500;
    return NETWORK_RE.test(err.message ?? '');
}

function retryAfterMs(err: ErrorLike): number | null {
    const h = err.headers as { get?: (k: string) => string | null } & Record<string, string> | undefined;
    if (!h) return null;
    const raw = typeof h.get === 'function' ? h.get('retry-after') : h['retry-after'];
    const secs = Number(raw);
    return Number.isFinite(secs) && secs > 0 ? secs * 1000 : null;
}

export function backoffMs(attempt: number, err: ErrorLike): number {
    const hinted = retryAfterMs(err);
    const exp = Math.min(60_000, 2_000 * 2 ** (attempt - 1));
    return Math.min(60_000, hinted ?? exp + Math.floor(Math.random() * 500));
}

async function predictOne(item: Item, o: Required<Pick<RunOptions, 'extractor' | 'model' | 'maxAttempts' | 'sleep'>>): Promise<Prediction> {
    const base64 = readFileSync(item.imagePath).toString('base64');
    const base: Prediction = {
        id: item.id,
        model: o.model,
        ok: false,
        errorType: 'api',
        transaction: null,
        rawResponse: null,
        latencyMs: 0,
        attempts: 0,
        at: new Date().toISOString(),
    };

    for (let attempt = 1; attempt <= o.maxAttempts; attempt++) {
        base.attempts = attempt;
        const t0 = performance.now();
        try {
            const res = await o.extractor.extractFromBase64(base64, item.mediaType);
            base.latencyMs = Math.round(performance.now() - t0);
            base.rawResponse = res.rawResponse;
            base.model = res.model ?? o.model;
            if (res.usage) base.usage = res.usage;
            if (res.error || !res.transaction) {
                base.errorType = 'parse';
                base.error = res.error ?? 'no transaction returned';
            } else {
                base.ok = true;
                base.errorType = 'none';
                base.transaction = res.transaction as Record<string, Value>;
            }
            return base;
        } catch (e) {
            base.latencyMs = Math.round(performance.now() - t0);
            const err = e as ErrorLike;
            base.error = err.message ?? String(e);
            if (typeof err.status === 'number') base.httpStatus = err.status;
            if (/^No response content/.test(base.error)) {
                base.errorType = 'empty';
                return base;
            }
            base.errorType = 'api';
            if (!isRetryable(err) || attempt === o.maxAttempts) return base;
            await o.sleep(backoffMs(attempt, err));
        }
    }
    return base;
}

export async function runEval(opts: RunOptions): Promise<RunSummary> {
    const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
    const log = opts.log ?? (() => {});
    const concurrency = Math.max(1, opts.concurrency ?? 1);
    const maxAttempts = opts.maxAttempts ?? 4;

    mkdirSync(opts.runDir, { recursive: true });
    const existing = readPredictions(opts.runDir);

    // Skip receipts that already have an answer from the model. Infrastructure
    // failures are not an answer, so they are tried again.
    const todo = opts.items.filter((i) => opts.force || !existing.has(i.id) || existing.get(i.id)!.errorType === 'api');
    const summary: RunSummary = {
        attempted: 0,
        skipped: opts.items.length - todo.length,
        byErrorType: { none: 0, parse: 0, empty: 0, api: 0 },
    };

    let next = 0;
    async function worker(): Promise<void> {
        while (next < todo.length) {
            const item = todo[next++]!;
            const p = await predictOne(item, { extractor: opts.extractor, model: opts.model, maxAttempts, sleep });
            appendFileSync(path.join(opts.runDir, PREDICTIONS), JSON.stringify(p) + '\n');
            summary.attempted++;
            summary.byErrorType[p.errorType]++;
            log(`[${summary.attempted}/${todo.length}] ${p.id} ${p.errorType} ${p.latencyMs}ms attempts=${p.attempts}`);
        }
    }
    await Promise.all(Array.from({ length: Math.min(concurrency, todo.length) }, worker));
    return summary;
}

// ---------- command line ----------

function slug(s: string): string {
    return s.replace(/[^A-Za-z0-9.]+/g, '-').replace(/^-|-$/g, '');
}

function git(args: string[]): string {
    try {
        return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
        return 'unknown';
    }
}

async function main(): Promise<void> {
    const here = path.dirname(new URL(import.meta.url).pathname);
    const evalsDir = path.resolve(here, '..');
    const { values } = parseArgs({
        options: {
            model: { type: 'string' },
            split: { type: 'string', default: 'dev' },
            limit: { type: 'string' },
            concurrency: { type: 'string', default: '1' },
            'run-name': { type: 'string' },
            force: { type: 'boolean', default: false },
            'confirm-test': { type: 'boolean', default: false },
            'data-dir': { type: 'string', default: path.join(evalsDir, 'data') },
            'runs-dir': { type: 'string', default: path.join(evalsDir, 'runs') },
        },
    });

    const split = values.split as SplitName;
    if (!['dev', 'test', 'all'].includes(split)) throw new Error('--split must be dev, test or all');
    if (split !== 'dev' && !values['confirm-test']) {
        throw new Error(
            `--split ${split} includes the held-out test set. The plan says to run it once, at the end. ` +
                'Pass --confirm-test if that is what you mean.',
        );
    }

    const dataDir = path.resolve(values['data-dir']!);
    const runsDir = path.resolve(values['runs-dir']!);
    assertGitIgnored(dataDir, 'The data folder');
    assertGitIgnored(runsDir, 'The runs folder');

    const envFile = path.join(evalsDir, '.env');
    if (existsSync(envFile)) process.loadEnvFile(envFile);
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error('GROQ_API_KEY is not set. Put it in evals/.env (git-ignored).');

    const scan = scanDataset(dataDir);
    if (scan.problems.length) {
        throw new Error(`The dataset has ${scan.problems.length} problem(s). Run the check step and fix them first.`);
    }
    const limit = values.limit ? Number(values.limit) : undefined;
    const items = selectItems(scan.items, readSplit(dataDir), split, limit);
    if (items.length === 0) throw new Error('No verified receipts selected.');

    const model = values.model ?? DEFAULT_MODEL;
    const date = new Date().toISOString().slice(0, 10);
    const runName = values['run-name'] ?? `${date}-${slug(model)}-${split}`;
    const runDir = path.join(runsDir, runName);

    mkdirSync(runDir, { recursive: true });
    const metaFile = path.join(runDir, 'run.json');
    if (!existsSync(metaFile)) {
        const pkg = JSON.parse(readFileSync(path.join(evalsDir, '..', 'packages', 'receipt-ocr-ng', 'package.json'), 'utf8')) as { version: string };
        writeFileSync(
            metaFile,
            JSON.stringify(
                {
                    model,
                    split,
                    startedAt: new Date().toISOString(),
                    packageVersion: pkg.version,
                    commit: git(['rev-parse', 'HEAD']),
                    dirty: git(['status', '--porcelain', '--', 'packages']) !== '',
                    receipts: items.length,
                },
                null,
                2,
            ),
        );
    }

    console.log(`Run ${runName}: ${items.length} receipt(s), model ${model}, concurrency ${values.concurrency}`);
    const summary = await runEval({
        runDir,
        items,
        model,
        extractor: createExtractor({ groqApiKey: apiKey, model }),
        concurrency: Number(values.concurrency),
        force: values.force,
        log: console.log,
    });
    console.log(`\nDone. attempted=${summary.attempted} skipped(already done)=${summary.skipped}`);
    console.log(`  ok=${summary.byErrorType.none} parse=${summary.byErrorType.parse} empty=${summary.byErrorType.empty} api=${summary.byErrorType.api}`);
    if (summary.byErrorType.api > 0) console.log('  api failures are infrastructure, not the model: run again to retry them.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch((e: unknown) => {
        console.error(`Error: ${(e as Error).message}`);
        process.exit(1);
    });
}
