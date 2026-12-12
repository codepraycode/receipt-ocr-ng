import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { FIELDS, HARD_CASES, KINDS, type Label, type Value } from './types.ts';

export type MediaType = 'image/jpeg' | 'image/png' | 'image/webp';

export const IMAGE_TYPES: Record<string, MediaType> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
};

/** Receipt ids appear in reports, so they must not carry names: r-001, r-002... */
export const ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

export const DIRS = { images: 'images', labels: 'labels' } as const;
export const SPLIT_FILE = 'split.json';

export interface Item {
    id: string;
    imagePath: string;
    mediaType: MediaType;
    label: Label;
}

export interface Split {
    seed: number;
    devShare: number;
    createdAt: string;
    dev: string[];
    test: string[];
}

export interface Scan {
    /** Labelled, verified, valid, with an image: what gets scored. */
    items: Item[];
    /** Ids with a label that a human has not marked verified yet. */
    unverified: string[];
    /** Ids whose label was pre-filled by a model and not yet verified. */
    prefilledUnverified: string[];
    /** Problems, phrased with ids and field names only. Never values. */
    problems: string[];
    imageIds: string[];
    labelIds: string[];
}

const STRING_FIELDS = new Set([
    'amount_raw',
    'currency',
    'direction',
    'sender_name',
    'sender_account',
    'sender_bank',
    'recipient_name',
    'recipient_account',
    'recipient_bank',
    'reference',
    'transaction_date',
    'transaction_type',
    'status',
    'platform',
    'platform_raw',
    'narration',
]);
const NUMBER_FIELDS = new Set(['amount', 'fee']);

/** Returns what is wrong with a parsed label file. Messages never include values. */
export function validateLabel(raw: unknown): string[] {
    const problems: string[] = [];
    if (typeof raw !== 'object' || raw === null) return ['label is not an object'];
    const l = raw as Record<string, unknown>;

    if (typeof l.verified !== 'boolean') problems.push('"verified" must be true or false');

    const tags = l.tags as Record<string, unknown> | undefined;
    if (typeof tags !== 'object' || tags === null) {
        problems.push('"tags" is missing');
    } else {
        if (tags.bank !== null && typeof tags.bank !== 'string') problems.push('tags.bank must be a string or null');
        if (tags.kind !== null && !(KINDS as readonly unknown[]).includes(tags.kind)) {
            problems.push(`tags.kind must be null or one of: ${KINDS.join(', ')}`);
        }
        if (!Array.isArray(tags.hard)) {
            problems.push('tags.hard must be a list');
        } else {
            for (const h of tags.hard) {
                if (!(HARD_CASES as readonly unknown[]).includes(h)) {
                    problems.push(`tags.hard has an unknown tag (allowed: ${HARD_CASES.join(', ')})`);
                    break;
                }
            }
        }
    }

    const exp = l.expected as Record<string, unknown> | undefined;
    if (typeof exp !== 'object' || exp === null) {
        problems.push('"expected" is missing');
        return problems;
    }
    for (const f of FIELDS) {
        if (!(f in exp)) {
            problems.push(`expected.${f} is missing (use null when it is not on the receipt)`);
            continue;
        }
        const v = exp[f];
        if (v === null) continue;
        if (NUMBER_FIELDS.has(f) && typeof v !== 'number') problems.push(`expected.${f} must be a number or null`);
        if (STRING_FIELDS.has(f) && typeof v !== 'string') problems.push(`expected.${f} must be a string or null`);
    }
    for (const k of Object.keys(exp)) {
        if (!(FIELDS as readonly string[]).includes(k)) problems.push(`expected has an unknown field "${k}"`);
    }
    return problems;
}

function listIds(dir: string, accept: (file: string) => boolean): Map<string, string> {
    const out = new Map<string, string>();
    if (!existsSync(dir)) return out;
    for (const file of readdirSync(dir)) {
        if (!accept(file)) continue;
        out.set(path.parse(file).name, file);
    }
    return out;
}

export function scanDataset(dataDir: string): Scan {
    const images = listIds(path.join(dataDir, DIRS.images), (f) => path.extname(f).toLowerCase() in IMAGE_TYPES);
    const labels = listIds(path.join(dataDir, DIRS.labels), (f) => f.endsWith('.json'));

    const scan: Scan = {
        items: [],
        unverified: [],
        prefilledUnverified: [],
        problems: [],
        imageIds: [...images.keys()].sort(),
        labelIds: [...labels.keys()].sort(),
    };

    for (const id of [...images.keys(), ...labels.keys()]) {
        if (!ID_RE.test(id)) scan.problems.push(`${JSON.stringify(id)}: id has characters other than letters, digits, - and _`);
    }
    for (const id of images.keys()) if (!labels.has(id)) scan.problems.push(`${id}: image has no label`);
    for (const id of labels.keys()) if (!images.has(id)) scan.problems.push(`${id}: label has no image`);

    for (const [id, file] of labels) {
        let raw: unknown;
        try {
            raw = JSON.parse(readFileSync(path.join(dataDir, DIRS.labels, file), 'utf8'));
        } catch {
            scan.problems.push(`${id}: label is not valid JSON`);
            continue;
        }
        const bad = validateLabel(raw);
        if (bad.length) {
            for (const b of bad) scan.problems.push(`${id}: ${b}`);
            continue;
        }
        const label = raw as Label;
        if (!label.verified) {
            scan.unverified.push(id);
            if (label.prefilled) scan.prefilledUnverified.push(id);
            continue;
        }
        const imageFile = images.get(id);
        // Ids appear in reports. One that fails the check is already listed as a problem: never score it.
        if (!imageFile || !ID_RE.test(id)) continue;
        scan.items.push({
            id,
            imagePath: path.join(dataDir, DIRS.images, imageFile),
            mediaType: IMAGE_TYPES[path.extname(imageFile).toLowerCase()]!,
            label,
        });
    }
    scan.items.sort((a, b) => a.id.localeCompare(b.id));
    return scan;
}

export function readSplit(dataDir: string): Split | null {
    const file = path.join(dataDir, SPLIT_FILE);
    if (!existsSync(file)) return null;
    return JSON.parse(readFileSync(file, 'utf8')) as Split;
}

export type SplitName = 'dev' | 'test' | 'all';

/** Pick the items for a split. `all` ignores split.json; dev/test require it. */
export function selectItems(items: Item[], split: Split | null, which: SplitName, limit?: number): Item[] {
    let picked = items;
    if (which !== 'all') {
        if (!split) throw new Error('No split.json yet. Run the split step first (it needs verified labels).');
        const ids = new Set(which === 'dev' ? split.dev : split.test);
        picked = items.filter((i) => ids.has(i.id));
    }
    return limit === undefined ? picked : picked.slice(0, limit);
}

export type { Value };
