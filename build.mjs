import { execSync } from 'child_process';

const branch = process.env.AWS_BRANCH || 'dev';
const mode = branch === 'uat' ? 'uat' : branch === 'prod' ? 'production' : 'development';

console.log(`Building with mode: ${mode} (branch: ${branch})`);
execSync(`npx tsc -b && npx vite build --mode ${mode}`, { stdio: 'inherit', shell: true });
