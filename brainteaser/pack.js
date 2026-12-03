// pack brainteaser into .toolpkg (manifest at zip root)
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const SRC = 'D:/axing/leaxinggames public/brainteaser';
const VERSION = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8')).version;
const OUT = `D:/axing/dev/artifacts/brainteaser-${VERSION}.toolpkg`;

fs.mkdirSync('D:/axing/dev/artifacts', { recursive: true });

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function dosTime(d) {
  const time = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() / 2)) & 0xffff;
  const date = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;
  return { time, date };
}

const entries = [];
function addFile(zipPath, absPath) {
  entries.push({ name: zipPath.split('\\').join('/'), data: fs.readFileSync(absPath) });
}
function addDir(zipPath) {
  entries.push({ name: zipPath.split('\\').join('/') + '/', data: Buffer.alloc(0) });
}

addDir('dist');
addDir('src');
addFile('manifest.json', path.join(SRC, 'manifest.json'));
addFile('dist/main.js', path.join(SRC, 'dist/main.js'));
addFile('dist/tools.js', path.join(SRC, 'dist/tools.js'));
addFile('dist/state.js', path.join(SRC, 'dist/state.js'));
addFile('src/main.ts', path.join(SRC, 'src/main.ts'));
addFile('src/tools.ts', path.join(SRC, 'src/tools.ts'));
addFile('src/state.ts', path.join(SRC, 'src/state.ts'));
addFile('package.json', path.join(SRC, 'package.json'));
addFile('tsconfig.json', path.join(SRC, 'tsconfig.json'));

const now = new Date();
const { time, date } = dosTime(now);
const locals = [];
const centrals = [];
let offset = 0;

for (const e of entries) {
  const nameBuf = Buffer.from(e.name, 'utf8');
  const crc = crc32(e.data);
  const isDir = e.name.endsWith('/');
  const comp = isDir ? e.data : zlib.deflateRawSync(e.data);

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0x0800, 6);
  local.writeUInt16LE(isDir ? 0 : 8, 8);
  local.writeUInt16LE(time, 10);
  local.writeUInt16LE(date, 12);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(comp.length, 18);
  local.writeUInt32LE(e.data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);
  local.writeUInt16LE(0, 28);
  locals.push(local, nameBuf, comp);

  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(0x0800, 8);
  central.writeUInt16LE(isDir ? 0 : 8, 10);
  central.writeUInt16LE(time, 12);
  central.writeUInt16LE(date, 14);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(comp.length, 20);
  central.writeUInt32LE(e.data.length, 24);
  central.writeUInt16LE(nameBuf.length, 28);
  central.writeUInt16LE(0, 30);
  central.writeUInt16LE(0, 32);
  central.writeUInt16LE(0, 34);
  central.writeUInt16LE(0, 36);
  central.writeUInt32LE(0, 38);
  central.writeUInt32LE(offset, 42);
  centrals.push(central, nameBuf);

  offset += local.length + nameBuf.length + comp.length;
}

const centralBuf = Buffer.concat(centrals);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0);
end.writeUInt16LE(0, 4);
end.writeUInt16LE(0, 6);
end.writeUInt16LE(entries.length, 8);
end.writeUInt16LE(entries.length, 10);
end.writeUInt32LE(centralBuf.length, 12);
end.writeUInt32LE(offset, 16);
end.writeUInt16LE(0, 20);

fs.writeFileSync(OUT, Buffer.concat([...locals, centralBuf, end]));
console.log('WRITTEN=' + OUT);
console.log('ENTRIES=' + entries.length);
console.log('SIZE=' + fs.statSync(OUT).size);
for (const e of entries) console.log('  ' + e.name);