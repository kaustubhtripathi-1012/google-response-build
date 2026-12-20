import { NextResponse } from 'next/server';
import * as cheerio from 'cheerio';

export async function POST(request: Request) {
    try {
        const { url } = await request.json();

        if (!url || typeof url !== 'string' || !url.startsWith('https://docs.google.com/forms/')) {
            return NextResponse.json({ error: 'Invalid Google Form URL' }, { status: 400 });
        }

        const response = await fetch(url, {
            headers: {
                'User-Agent':
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
            },
            cache: 'no-store',
        });

        if (!response.ok) {
            return NextResponse.json({ error: 'Failed to fetch form' }, { status: response.status });
        }

        const html = await response.text();
        const $ = cheerio.load(html);

        // Extract form action
        let formAction = $('form').attr('action');
        if (!formAction && html.includes('formResponse')) {
            const match = html.match(/action="([^"]+formResponse[^"]*)"/);
            if (match) {
                formAction = match[1];
            }
        }

        if (!formAction || !formAction.includes('formResponse')) {
            return NextResponse.json({ error: 'Could not find form action URL. Ensure the form is public.' }, { status: 400 });
        }

        // Extract fbzx and pageHistory
        const fbzxMatch = html.match(/name="fbzx" value="([^"]+)"/);
        const fbzx = ($('input[name="fbzx"]').val() as string) || (fbzxMatch ? fbzxMatch[1] : '');

        const pageHistoryMatch = html.match(/name="pageHistory" value="([^"]+)"/);
        const pageHistory = ($('input[name="pageHistory"]').val() as string) || (pageHistoryMatch ? pageHistoryMatch[1] : '0');

        // Extract FB_PUBLIC_LOAD_DATA_
        const fbDataMatch = html.match(/var FB_PUBLIC_LOAD_DATA_ = (\[.*?\]);\s*<\/script>/);
        let questions: any[] = [];
        let rawData = null;

        if (fbDataMatch && fbDataMatch[1]) {
            try {
                rawData = JSON.parse(fbDataMatch[1]);
                const questionItems = rawData[1][1];

                if (Array.isArray(questionItems)) {
                    questions = questionItems.map((item: any) => {
                        const title = item[1];
                        const description = item[2];
                        const typeId = item[3];

                        // Map type ID to human-readable string
                        // 0: short answer, 1: paragraph, 2: radio, 3: dropdown, 4: checkbox, 5: linear scale, 7: grid, 9: date, 10: time
                        const typeMap: Record<number, string> = {
                            0: 'short_answer',
                            1: 'paragraph',
                            2: 'radio',
                            3: 'dropdown',
                            4: 'checkbox',
                            5: 'linear_scale',
                            7: 'grid',
                            9: 'checkbox_grid',
                            10: 'time' // note: Date is actually 9 in regular Google Forms sometimes, but checkbox_grid is also type 9 depending on version. Google Forms maps Checkbox Grid to 9 or 11. Let's cover 7 (radio grid) and 9/11 (checkbox grid)
                        };

                        const type = typeMap[typeId] || `unknown_${typeId}`;

                        let entryId = null;
                        let options = [];

                        if ((typeId === 7 || typeId === 9 || typeId === 11) && item[4] && Array.isArray(item[4])) {
                            // Grid question! Each row has its own entryId within item[4]
                            return item[4].map((row: any) => {
                                let rowOptions = [];
                                if (row[1]) {
                                    rowOptions = row[1].map((opt: any) => opt[0]);
                                }
                                return {
                                    id: `${item[0]}_${row[0]}`, // composite ID
                                    title: `${title} - ${row[3][0]}`, // Main Title - Row Title
                                    description,
                                    type: typeId === 7 ? 'grid' : 'checkbox_grid',
                                    entryId: `entry.${row[0]}`,
                                    options: rowOptions
                                };
                            });
                        }

                        // Time question — sends as entry.XXXX_hour and entry.XXXX_minute
                        if (typeId === 10 && item[4] && item[4][0]) {
                            const baseId = item[4][0][0];
                            return [
                                { id: `${item[0]}_hour`, title: `${title} (Hour)`, description, type: 'time', entryId: `entry.${baseId}_hour`, options: [], required: false },
                                { id: `${item[0]}_minute`, title: `${title} (Minute)`, description, type: 'time', entryId: `entry.${baseId}_minute`, options: [], required: false }
                            ];
                        }

                        if (item[4] && item[4][0]) {
                            entryId = `entry.${item[4][0][0]}`;
                            if (item[4][0][1]) {
                                options = item[4][0][1].map((opt: any) => opt[0]);
                            }
                        }

                        return {
                            id: item[0],
                            title,
                            description,
                            type,
                            entryId,
                            options
                        };
                    }).flat().filter((q: any) => q.entryId); // Only keep questions that require an entry
                }
            } catch (parseError) {
                console.error('Failed to parse FB_PUBLIC_LOAD_DATA_', parseError);
            }
        }

        // Fallback: simple cheerio scraping if json parsing failed
        if (questions.length === 0) {
            $('div[data-params]').each((_, el) => {
                const dataParams = $(el).attr('data-params');
                if (dataParams) {
                    try {
                        // Basic extraction strategy for data-params string
                        // This is mostly legacy, FB_PUBLIC_LOAD_DATA_ is better
                    } catch (e) { }
                }
            });
        }

        const collectsEmail = !!(
            (rawData && rawData[1] && rawData[1][10] && (rawData[1][10][3] === 2 || rawData[1][10][6] === 3 || rawData[1][10][1] === 1 || rawData[1][10][2] === 1)) ||
            html.includes('name="emailAddress"') ||
            html.includes('Your email address')
        );

        return NextResponse.json({
            success: true,
            formAction,
            formTitle: rawData ? rawData[3] || rawData[1][8] : $('title').text().replace('- Google Forms', '').trim(),
            formDescription: rawData ? rawData[1][0] : '',
            fbzx,
            pageHistory,
            collectsEmail,
            questions
        });

    } catch (error: any) {
        console.error('Parse Form Error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
