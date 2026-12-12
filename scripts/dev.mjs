import { spawn } from 'node:child_process';
import { build } from 'esbuild';
import { createServer } from 'vite';

async function buildElectron() {
  const shared = {
    bundle: true,
    platform: 'node',
    format: 'cjs',
    external: ['electron'],
  };
  await Promise.all([
    build({ ...shared, entryPoints: ['electron/main.ts'], outfile: 'dist-electron/main.cjs' }),
    build({ ...shared, entryPoints: ['electron/preload.ts'], outfile: 'dist-electron/preload.cjs' }),
  ]);
}

async function main() {
  await buildElectron();
  const server = await createServer({ server: { port: 5173 } });
  await server.listen();
  const url = `http://localhost:${server.config.server.port || 5173}`;

  const electronBin = process.platform === 'win32'
    ? 'node_modules/.bin/electron.cmd'
    : 'node_modules/.bin/electron';

  const child = spawn(electronBin, ['.'], {
    stdio: 'inherit',
    env: { ...process.env, VITE_DEV_SERVER_URL: url },
  });

  const cleanup = async () => {
    await server.close();
    process.exit(0);
  };

  child.on('exit', cleanup);
  process.on('SIGINT', () => child.kill('SIGINT'));
  process.on('SIGTERM', () => child.kill('SIGTERM'));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
