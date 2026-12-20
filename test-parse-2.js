const fs = require('fs');
const cheerio = require('cheerio');

const html = fs.readFileSync('test-error3.html', 'utf8');
const $ = cheerio.load(html);

console.log("Validation Errors Found:");
$('.RHiWt').each((i, el) => {
    const text = $(el).text().trim();
    if (text) {
        let parentText = $(el).closest('.geS5n').find('.M7eMe').text().trim();
        console.log(` - Error: "${text}" on question "${parentText}"`);
    }
});
