import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DOWNLOAD_PACKAGES,
  formatBytes,
  validateExecutableHeader,
} from './downloadPackages';

test('DOWNLOAD_PACKAGES exposes primary Windows x64 .exe and secondary options', () => {
  const exe = DOWNLOAD_PACKAGES.find((p) => p.id === 'exe');
  const zip = DOWNLOAD_PACKAGES.find((p) => p.id === 'zip');
  const html = DOWNLOAD_PACKAGES.find((p) => p.id === 'html');

  assert.ok(exe && exe.primary, 'Primary .exe option must exist');
  assert.equal(exe.filename, 'Biorreactor.exe');
  assert.equal(exe.url, '/Biorreactor.exe');
  assert.ok(zip && zip.filename.endsWith('.zip'));
  assert.ok(html && html.filename.endsWith('.html'));
});

test('formatBytes formats byte sizes cleanly', () => {
  assert.equal(formatBytes(null), '—');
  assert.equal(formatBytes(0), '—');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(1024 * 1024 * 1.5), '1.50 MB');
});

test('validateExecutableHeader detects valid PE32+ x86-64 headers and rejects invalid buffers', () => {
  const invalid = new Uint8Array(128);
  assert.deepEqual(validateExecutableHeader(invalid), {
    isValidPE: false,
    is64Bit: false,
  });

  const pe64 = new Uint8Array(256);
  // MZ
  pe64[0] = 0x4d;
  pe64[1] = 0x5a;
  // e_lfanew = 0x80
  pe64[0x3c] = 0x80;
  // PE\0\0 at 0x80
  pe64[0x80] = 0x50;
  pe64[0x81] = 0x45;
  pe64[0x82] = 0x00;
  pe64[0x83] = 0x00;
  // Machine AMD64 = 0x8664 (little-endian: 0x64, 0x86)
  pe64[0x84] = 0x64;
  pe64[0x85] = 0x86;

  assert.deepEqual(validateExecutableHeader(pe64), {
    isValidPE: true,
    is64Bit: true,
  });
});
