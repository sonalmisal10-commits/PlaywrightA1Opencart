const { spawnSync } = require('node:child_process');
const path = require('node:path');

const targets = {
    local: 'http://localhost/opencart/',
    server: 'https://awesomeqa.com/ui/',
};

const targetName = process.argv[2];
if (targetName && targetName !== 'both' && !Object.prototype.hasOwnProperty.call(targets, targetName)) {
    console.error(`Unknown target "${targetName}". Choose "local", "server", or "both".`);
    process.exit(2);
}

const projectRoot = path.resolve(__dirname, '..');
const playwrightCli = require.resolve('@playwright/test/cli');
const testFile = 'tests/web/end-to-end-shopping-flow.spec.ts';
const targetNames = targetName === 'both'
    ? ['server', 'local']
    : [targetName || undefined];
let exitCode = 0;

for (const name of targetNames) {
    const environment = { ...process.env };
    if (name) {
        environment.WEB_APP_URL = targets[name];
    }
    console.log(`Running end-to-end test against ${name || 'configured WEB_APP_URL'}.`);

    const result = spawnSync(
        process.execPath,
        [playwrightCli, 'test', testFile, '--project=chromium', ...process.argv.slice(name ? 3 : 2)],
        {
            cwd: projectRoot,
            env: environment,
            stdio: 'inherit',
        },
    );

    if (result.error) {
        console.error(`Unable to start Playwright: ${result.error.message}`);
        if (exitCode === 0) {
            exitCode = 1;
        }
    } else if (result.status !== 0 && exitCode === 0) {
        exitCode = result.status ?? 1;
    }
}

process.exit(exitCode);
