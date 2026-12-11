import { execFileSync } from 'node:child_process'

if (process.platform === 'darwin') {
  execFileSync('xcrun', ['clang', '-std=c11', '-O2', '-Wall', '-Wextra', '-fblocks',
    'native/capture.c', '-framework', 'CoreFoundation', '-framework', 'CoreGraphics',
    '-o', 'dist/mouse-capture'], { stdio: 'inherit' })
}
