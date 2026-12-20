const fs = require('fs');
const cheerio = require('cheerio');

try {
    const log = fs.readFileSync('form-error.log', 'utf8');
    const htmlLines = log.split('\n');
    let lastHtml = null;

    for (const line of htmlLines) {
        if (!line) continue;
        const htmlStart = line.indexOf('<!DOCTYPE');
        if (htmlStart > -1) {
            lastHtml = line.substring(htmlStart);
        }
    }

    if (lastHtml) {
        const errorMatch = lastHtml.match(/var FB_PUBLIC_LOAD_DATA_ = (\[.*?\]);\s*<\/script>/);
        if (errorMatch) {
            const data = JSON.parse(errorMatch[1]);
            console.log(JSON.stringify(data[0], null, 2));
            console.log(JSON.stringify(data[1], null, 2));
        }
    }
} catch (e) {
    console.error(e);
}
