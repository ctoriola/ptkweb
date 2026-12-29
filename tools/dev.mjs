// The whole thing on this computer, CMS included: npm run dev. Nothing here touches GitHub or the live site.
import { execSync } from 'node:child_process';
import { start } from '../tests/harness.mjs';

execSync('node build.mjs', { cwd: import.meta.dirname, stdio: 'inherit' });
const t = await start({ port: Number(process.env.PORT ?? 8080) });
console.log(`\nSite   ${t.url}/\nAdmin  ${t.url}/admin/\nSetup key  ${t.env.CMS_SETUP_KEY}\n\nThis is a practice copy. It is thrown away when you stop it (Ctrl+C).`);
process.on('SIGINT', () => { t.close(); process.exit(0); });
