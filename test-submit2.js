const axios = require('axios');
const fs = require('fs');
const cheerio = require('cheerio');

async function scrapeAndSubmit() {
    try {
        const formUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSeNaiEEx8te6mI6rBPjcfX2N2SSea9gxB7Q83g8UyzScR76WQ/viewform?usp=dialog';
        const res = await axios.get(formUrl);
        const $ = cheerio.load(res.data);

        const payload = new URLSearchParams();

        // Let's add all visible hidden inputs
        $('input[type="hidden"]').each((i, el) => {
            const name = $(el).attr('name');
            const value = $(el).attr('value');
            if (name) payload.append(name, value || '');
        });

        // This includes fbzx, pageHistory, draftResponse, fvv etc.
        console.log("Hidden fields set:");
        for (const [k, v] of payload) {
            console.log(`  ${k} = ${v}`);
        }

        // Now let's try a test submission without answering required questions. 
        // We SHOULD get a 400 that actually has validation DOM errors.
        const postUrl = formUrl.replace('/viewform', '/formResponse');

        try {
            const pRes = await axios.post(postUrl, payload.toString(), {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            });
            console.log("Success?", pRes.status);
        } catch (e) {
            console.log("Failed POST with status", e.response.status);
            fs.writeFileSync('test-error2.html', e.response.data);
        }

    } catch (e) {
        console.error(e);
    }
}
scrapeAndSubmit();
