// Build a self-contained, offline HTML document. No npm packages are needed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { version } = require('./package.json');

const source = name => path.join(__dirname, 'src', name);
const read = name => fs.readFileSync(source(name), 'utf8').replaceAll('\r\n', '\n');
const modules = [
  'core', 'handling', 'dynamics', 'physics', 'pass', 'engineering', 'tracks', 'traffic', 'trial', 'locale',
  'render', 'cars', 'districts', 'signs', 'landscape', 'scenery', 'effects', 'world',
  'ui', 'tuning', 'options', 'flow', 'input', 'controller', 'devices', 'hud', 'radio', 'audio', 'mods', 'routes', 'main'
];

const js = modules.map(name => read(name + '.js')).join('\n');
const html = read('index.html')
  .replace('/*CSS*/', () => read('style.css'))
  .replace('/*GAME*/', () => js)
  .replace('BUILD_REPORT', () => read('report.txt'))
  .replace('WORLD_CIRCUITS', () => fs.readFileSync(path.join(__dirname, 'mods', 'WorldCircuits.map'),'utf8').replaceAll('\r\n','\n').replaceAll('<','\\u003c'))
  .replace('AUDIO_DATA', () => fs.readFileSync(source('audio/loop.mp3')).toString('base64'));

assert(html.includes('LICENSE | APEX LINE ' + version));
assert(html.includes('WebGL2'));
assert(!/BUILD_REPORT|WORLD_CIRCUITS|AUDIO_DATA|\/\*GAME\*\/|\/\*CSS\*\//.test(html));
assert(!/(?:https?:\/\/|fetch\(|XMLHttpRequest|import\(|sourceMappingURL|serviceWorker|<script[^>]* src=|\burl\s*\((?!#fillRise\)))/i.test(html));
new Function(html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>')));
const dist = path.join(__dirname, 'dist');
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, 'game.html'), html);
console.log('dist/game.html', Buffer.byteLength(html), 'bytes');
console.log('SHA-256', createHash('sha256').update(html).digest('hex'));
