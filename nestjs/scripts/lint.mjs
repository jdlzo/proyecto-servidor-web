import { globSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const files = globSync(['src/**/*.ts', 'test/**/*.ts']);

if (files.length === 0) {
    console.error('No se encontraron archivos TypeScript para lintar.');
    process.exit(1);
}

const bin = join(
    process.cwd(),
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'oxlint.cmd' : 'oxlint',
);

const result = spawnSync(bin, files, { stdio: 'inherit', shell: true });

if (result.error) {
    console.error(result.error);
    process.exit(1);
}

process.exit(result.status ?? 1);
