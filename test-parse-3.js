const fs = require('fs');
const cheerio = require('cheerio');

const html = fs.readFileSync('form-error.log', 'utf8');
const doc = html.substring(html.lastIndexOf('<!DOCTYPE'));
const $ = cheerio.load(doc);

const inputs = [];
$('input').each((i, el) => {
    const name = $(el).attr('name');
    if (name && name.startsWith('entry.')) {
        inputs.push(name);
    }
});
console.log("Input elements:", [...new Set(inputs)]);

// Extract from script tag again but correctly traverse grid data
const fbDataMatch = doc.match(/var FB_PUBLIC_LOAD_DATA_ = (\[.*?\]);\s*<\/script>/);
if (fbDataMatch) {
    const rawData = JSON.parse(fbDataMatch[1]);
    const questions = rawData[1][1];
    questions.forEach(q => {
        // Grid type is 7
        if (q[3] === 7) {
            console.log("\nGrid Question Title:", q[1]);
            const gridRows = q[4];
            gridRows.forEach(row => {
                console.log(`  Row ${row[3][0]}: entry.${row[0]}`);
            });
        }
    });
}
