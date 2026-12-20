const axios = require('axios');
const fs = require('fs');

async function testSubmit() {
    try {
        const payload = new URLSearchParams();

        // Let's look at the parsed array from earlier
        // We know there are Grid questions

        // This is the new form URL
        const formUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSeNaiEEx8te6mI6rBPjcfX2N2SSea9gxB7Q83g8UyzScR76WQ/formResponse';

        payload.append('fvv', '1');
        payload.append('pageHistory', '0');
        payload.append('fbzx', '4241031336049247071');

        // Let's only submit ONE required field to see if it complains about missing fields
        // What is your primary mode of transportation?
        payload.append('entry.116567612', 'Walking');

        const res = await axios.post(formUrl, payload.toString(), {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });

        console.log("Success:", res.status);
    } catch (e) {
        console.log("Failed:", e.response.status);
        fs.writeFileSync('test-error.html', e.response.data);
    }
}
testSubmit();
