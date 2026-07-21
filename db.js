const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');

function filePath(name) {
  return path.join(DATA_DIR, `${name}.json`);
}

function readData(name) {
  const raw = fs.readFileSync(filePath(name), 'utf8');
  return JSON.parse(raw || '[]');
}

function writeData(name, data) {
  fs.writeFileSync(filePath(name), JSON.stringify(data, null, 2), 'utf8');
}

function nextId(prefix, list) {
  let max = 0;
  list.forEach((item) => {
    const num = parseInt(String(item.id).replace(prefix, ''), 10);
    if (!Number.isNaN(num) && num > max) max = num;
  });
  return `${prefix}${max + 1}`;
}

module.exports = { readData, writeData, nextId };
