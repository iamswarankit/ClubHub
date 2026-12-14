const fs = require('fs').promises;
const path = require('path');

async function readJSON(filename) {
  const filePath = path.join(__dirname, '..', 'data', filename);
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw || '[]');
  } catch (error) {
    if (error.code === 'ENOENT') {
      await writeJSON(filename, []);
      return [];
    }
    throw error;
  }
}

async function writeJSON(filename, data) {
  const filePath = path.join(__dirname, '..', 'data', filename);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

module.exports = { readJSON, writeJSON };