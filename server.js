import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const windows = process.platform === 'win32';
const venvPython = resolve(root, windows ? '.venv/Scripts/python.exe' : '.venv/bin/python');
const python = process.env.PYTHON_BIN || (existsSync(venvPython) ? venvPython : 'python3');

const backend = spawn(python, ['-m', 'uvicorn', 'reviewpilot.api.main:app', '--reload'], {
  cwd: root,
  stdio: 'inherit',
});
const authBackend = spawn(process.execPath, ['backend/server.js'], {
  cwd: root,
  stdio: 'inherit',
});
const frontend = spawn('npm', ['run', 'dev', '--prefix', 'frontend'], {
  cwd: root,
  stdio: 'inherit',
  shell: windows,
});

function stop() {
  backend.kill('SIGTERM');
  authBackend.kill('SIGTERM');
  frontend.kill('SIGTERM');
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
backend.on('error', (error) => console.error(`Could not start Python API: ${error.message}`));
authBackend.on('error', (error) => console.error(`Could not start Node auth API: ${error.message}`));
frontend.on('error', (error) => console.error(`Could not start React frontend: ${error.message}`));
