import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';

/**
 * The dataset and the raw predictions contain names and account numbers.
 * If `p` lives inside a git repository, refuse to continue unless git ignores it.
 * Outside any repository nothing can be committed by accident, so that passes.
 */
export function assertGitIgnored(p: string, what: string): void {
    mkdirSync(p, { recursive: true });
    const dir = existsSync(p) && statSync(p).isDirectory() ? p : path.dirname(p);

    const inRepo = spawnSync('git', ['-C', dir, 'rev-parse', '--is-inside-work-tree'], {
        encoding: 'utf8',
    });
    if (inRepo.status !== 0) return;

    const ignored = spawnSync('git', ['-C', dir, 'check-ignore', '-q', '--', p]);
    if (ignored.status !== 0) {
        throw new Error(
            `${what} (${p}) is inside a git repository but is not git-ignored. ` +
                `It holds personal data: add it to .gitignore first.`,
        );
    }
}
