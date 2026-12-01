// Mọi file .js của game phải parse được: một lỗi cú pháp (vd. dấu nháy chưa escape trong whatsnew.js) làm cả game trắng trên web
// mà các test sim khác không bắt được nếu file đó không được import trong test.
import { readdirSync, readFileSync, mkdtempSync, writeFileSync } from 'fs';
import { execFileSync } from 'child_process';
import { join } from 'path';
import { tmpdir } from 'os';
const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), tmp = mkdtempSync(join(tmpdir(), 'syn-'));
const files = [...readdirSync(root).filter(f => f.endsWith('.js')), ...readdirSync(join(root, 'gfx')).filter(f => f.endsWith('.js')).map(f => 'gfx/' + f)];
let fail = 0;
for (const f of files) {
  const t = join(tmp, f.replace('/', '_') + '.mjs'); writeFileSync(t, readFileSync(join(root, f)));
  try { execFileSync(process.execPath, ['--check', t], { stdio: 'pipe' }); } catch (e) { fail++; console.log('FAIL ' + f + '\n' + String(e.stderr).split('\n').slice(0, 4).join('\n')); }
}
console.log((fail ? fail + ' file(s) with syntax errors' : 'OK   all ' + files.length + ' game files parse'));
process.exitCode = fail ? 1 : 0;
