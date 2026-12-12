import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createExtractor, DEFAULT_MODEL } from 'receipt-ocr-ng';
import { assertGitIgnored } from './guard.ts';
import { DIRS, IMAGE_TYPES, type MediaType } from './dataset.ts';
import { FIELDS, type Label, type Value } from './types.ts';

export interface Prefiller {
    extractFromBase64(b64: string, mt: MediaType): Promise<{ transaction: object | null }>;
}

export function emptyLabel(): Label {
    return {
        verified: false,
        tags: { bank: null, kind: null, hard: [] },
        expected: Object.fromEntries(FIELDS.map((f) => [f, null])) as Label['expected'],
    };
}

function listImages(dir: string): string[] {
    return readdirSync(dir, { recursive: true, encoding: 'utf8' })
        .filter((f) => path.extname(f).toLowerCase() in IMAGE_TYPES)
        .sort()
        .map((f) => path.join(dir, f));
}

function nextNumber(imagesDir: string): number {
    const nums = readdirSync(imagesDir)
        .map((f) => /^r-(\d+)\./.exec(f)?.[1])
        .filter((n): n is string => n !== undefined)
        .map(Number);
    return nums.length ? Math.max(...nums) + 1 : 1;
}

export interface InitResult {
    imported: string[];
    duplicates: number;
}

/**
 * Copy images from `srcDir` into the dataset under anonymous ids (r-001, r-002...)
 * and create a label stub for each. The source folder is never modified.
 * Images already imported (same content) are skipped.
 */
export async function initDataset(opts: { srcDir: string; dataDir: string; prefiller?: Prefiller }): Promise<InitResult> {
    const imagesDir = path.join(opts.dataDir, DIRS.images);
    const labelsDir = path.join(opts.dataDir, DIRS.labels);
    mkdirSync(imagesDir, { recursive: true });
    mkdirSync(labelsDir, { recursive: true });

    const mapFile = path.join(opts.dataDir, 'source-map.json');
    const map: Record<string, { source: string; sha256: string }> = existsSync(mapFile)
        ? (JSON.parse(readFileSync(mapFile, 'utf8')) as typeof map)
        : {};
    const seen = new Set(Object.values(map).map((m) => m.sha256));

    const result: InitResult = { imported: [], duplicates: 0 };
    let n = nextNumber(imagesDir);

    for (const file of listImages(opts.srcDir)) {
        const bytes = readFileSync(file);
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        if (seen.has(sha256)) {
            result.duplicates++;
            continue;
        }
        seen.add(sha256);

        const id = `r-${String(n++).padStart(3, '0')}`;
        const ext = path.extname(file).toLowerCase();
        copyFileSync(file, path.join(imagesDir, id + ext));

        const label = emptyLabel();
        if (opts.prefiller) {
            const res = await opts.prefiller.extractFromBase64(bytes.toString('base64'), IMAGE_TYPES[ext]!);
            if (res.transaction) {
                const t = res.transaction as Record<string, Value>;
                for (const f of FIELDS) label.expected[f] = t[f] ?? null;
                label.prefilled = true;
            }
        }
        writeFileSync(path.join(labelsDir, `${id}.json`), JSON.stringify(label, null, 2) + '\n');
        map[id] = { source: file, sha256 };
        result.imported.push(id);
    }
    writeFileSync(mapFile, JSON.stringify(map, null, 2) + '\n');
    return result;
}

async function main(): Promise<void> {
    const evalsDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
    const { values, positionals } = parseArgs({
        allowPositionals: true,
        options: {
            prefill: { type: 'boolean', default: false },
            model: { type: 'string' },
            'data-dir': { type: 'string', default: path.join(evalsDir, 'data') },
        },
    });
    const src = positionals[0];
    if (!src) throw new Error('Usage: init <folder-of-receipt-images> [--prefill] [--model <id>]');

    const dataDir = path.resolve(values['data-dir']!);
    assertGitIgnored(dataDir, 'The data folder');

    let prefiller: Prefiller | undefined;
    if (values.prefill) {
        const envFile = path.join(evalsDir, '.env');
        if (existsSync(envFile)) process.loadEnvFile(envFile);
        if (!process.env.GROQ_API_KEY) throw new Error('GROQ_API_KEY is not set (evals/.env).');
        prefiller = createExtractor({ groqApiKey: process.env.GROQ_API_KEY, model: values.model ?? DEFAULT_MODEL });
    }

    const r = await initDataset({ srcDir: path.resolve(src), dataDir, prefiller });
    console.log(`Imported ${r.imported.length} image(s), skipped ${r.duplicates} duplicate(s).`);
    console.log(r.imported.length ? `New ids: ${r.imported[0]} .. ${r.imported.at(-1)}` : '');
    console.log('\nNext: open each label file, fill in the tags (bank, kind, hard), check EVERY field against');
    console.log('the image, then set "verified": true. Unverified labels are never scored.');
    if (values.prefill) {
        console.log('\nPre-filled values come from the model being evaluated. Agreeing with them by default');
        console.log('would inflate the score. Read the image first, then compare.');
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch((e: unknown) => {
        console.error(`Error: ${(e as Error).message}`);
        process.exit(1);
    });
}
