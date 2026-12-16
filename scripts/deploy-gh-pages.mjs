import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const distDir = path.resolve('dist');
if (!fs.existsSync(distDir)) {
  console.error('dist/ not found. Run npm run build first.');
  process.exit(1);
}

const remoteUrl = execSync('git remote get-url origin', { encoding: 'utf8' }).trim();
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kvee-gh-pages-'));

try {
  fs.cpSync(distDir, tmpDir, { recursive: true });
  fs.writeFileSync(path.join(tmpDir, '.nojekyll'), '');

  const run = (cmd) => execSync(cmd, { cwd: tmpDir, stdio: 'inherit' });
  run('git init -b gh-pages');
  run('git add .');
  run('git commit -m "Deploy KVEE site to gh-pages"');
  run(`git push --force "${remoteUrl}" gh-pages:gh-pages`);
  console.log('\nDeployed dist/ to gh-pages successfully.');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
