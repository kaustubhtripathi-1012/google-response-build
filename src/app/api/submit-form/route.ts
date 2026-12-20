import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const { formAction, fbzx, pageHistory, emailAddress, entries } = await request.json();

        if (!formAction || typeof formAction !== 'string' || !formAction.startsWith('https://docs.google.com/forms/')) {
            return NextResponse.json({ error: 'Invalid Google Form Action URL' }, { status: 400 });
        }

        if (!entries || typeof entries !== 'object' || Array.isArray(entries)) {
            return NextResponse.json({ error: 'Entries must be an object' }, { status: 400 });
        }

        // Prepare url-encoded body
        const formData = new URLSearchParams();

        if (emailAddress) {
            formData.append('emailAddress', emailAddress);
        }

        if (fbzx) {
            formData.append('fbzx', fbzx);
            formData.append('draftResponse', `[null,null,"${fbzx}"]`);
        }

        if (pageHistory) {
            formData.append('pageHistory', pageHistory);
        }

        formData.append('fvv', '1');

        // entries structure: { [entryId: string]: string | string[] }
        const sentinelsSeen = new Set<string>();
        for (const [key, value] of Object.entries(entries as unknown as Record<string, string | string[]>)) {
            if (Array.isArray(value)) {
                value.forEach(val => formData.append(key, val));
            } else {
                formData.append(key, value);
            }
            // Google Forms requires a companion `_sentinel` field for every answered field
            if (key.startsWith('entry.')) {
                sentinelsSeen.add(key + '_sentinel');
            }
        }
        // Append all sentinel fields
        for (const sentinel of sentinelsSeen) {
            formData.append(sentinel, '');
        }

        try {
            require('fs').appendFileSync('payload-debug.log', formData.toString() + '\\n');
        } catch (e) { }

        const response = await fetch(formAction, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'User-Agent':
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
                'Referer': formAction.replace('/formResponse', '/viewform'),
            },
            body: formData.toString(),
            cache: 'no-store',
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error("Submission failed with status", response.status);
            try {
                require('fs').appendFileSync('form-error.log', new Date().toISOString() + ' ' + response.status + ' ' + errorText + '\n');
            } catch (fsErr) { }

            let cleanMessage = 'Submission to Google Forms failed';
            if (errorText.includes('The question has changed')) {
                cleanMessage = 'Invalid option submitted: One or more selected answers do not match the options allowed in the form.';
            } else if (errorText.includes('This is a required question')) {
                cleanMessage = 'Missing required field: One or more required questions were not filled.';
            }

            return NextResponse.json({ error: cleanMessage }, { status: response.status });
        }

        const responseText = await response.text();

        // Basic verification it succeeded (sometimes forms say "Your response has been recorded.")
        // But it's reliable enough that if there wasn't a 400 status, it went through.
        return NextResponse.json({
            success: true,
            message: 'Successfully submitted'
        });

    } catch (error: any) {
        console.error('Submit Form Error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
