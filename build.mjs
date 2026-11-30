import { execSync } from 'child_process';

const env = process.env.DEPLOY_ENV || process.env.AWS_BRANCH || 'dev';
const mode = env === 'uat' ? 'uat' : env === 'prod' || env === 'production' ? 'production' : 'development';

console.log(`Building tradenxt-vendor with mode: ${mode} (env: ${env})`);
execSync(`vite build --mode ${mode}`, { stdio: 'inherit', shell: true });
