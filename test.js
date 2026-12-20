const axios = require('axios');
const cheerio = require('cheerio');

async function run() {
    try {
        const formUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSfB2jU89aX24R7-oO8U0L8uO5vB2I8cQdY-HwH_C6KkT3Kx_A/viewform';
        console.log("Fetching form...", formUrl);
        const { data: html } = await axios.get(formUrl);
        const $ = cheerio.load(html);

        let formAction = $('form').attr('action');
        if (!formAction && html.includes('formResponse')) {
            const match = html.match(/action="([^"]+formResponse[^"]*)"/);
            if (match) formAction = match[1];
        }

        const fbzx = $('input[name="fbzx"]').val() || '-8628941019056461998';
        const pageHistory = $('input[name="pageHistory"]').val() || '0';

        console.log("Extracted: ");
        console.log("action:", formAction);
        console.log("fbzx:", fbzx);
        console.log("pageHistory:", pageHistory);

        const params = new URLSearchParams();
        params.append('fbzx', fbzx);
        params.append('pageHistory', pageHistory);
        params.append('fvv', '1');
        params.append('draftResponse', `[null,null,"${fbzx}"]`);

        // Need to extract the specific entry ID for this test form
        // My test form has one short answer question, I need its entry ID
        const fbDataMatch = html.match(/var FB_PUBLIC_LOAD_DATA_ = (\[.*?\]);\s*<\/script>/);
        let entryId = null;
        if (fbDataMatch) {
            const rawData = JSON.parse(fbDataMatch[1]);
            const questionItems = rawData[1][1];
            if (questionItems && questionItems.length > 0) {
                const item = questionItems[0];
                if (item[4] && item[4][0]) {
                    entryId = `entry.${item[4][0][0]}`;
                }
            }
        }

        console.log("entryId:", entryId);
        if (entryId) {
            params.append(entryId, 'Test Answer 123');
        }

        console.log("Submitting...");
        const response = await axios.post(formAction, params.toString(), {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
                'Referer': formUrl
            },
            validateStatus: () => true // Resolve all statuses
        });

        console.log("Status:", response.status);
        if (response.status >= 400) {
            console.log("Error body:", response.data);
        } else {
            console.log("Success body intro:", response.data.substring(0, 200));
        }

    } catch (err) {
        console.error("Script Error:", err.message);
    }
}

run();
