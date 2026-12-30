// Optional build tool. Requires local Playwright and Chrome, no server or network.
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';

const { chromium } = createRequire(import.meta.url)('playwright');
const source = await readFile(new URL('../studio-field.js', import.meta.url));
const shader = 'data:text/javascript;base64,' + source.toString('base64');
const browser = await chromium.launch({ channel: 'chrome' });
try {
    for (const [format, width, height, density] of [['wide', 576, 324, .52], ['tall', 288, 576, .64]]) {
        const page = await browser.newPage();
        await page.evaluate(async ({ shader, width, height, density, format }) => {
            const { createField, fieldLayout } = await import(shader);
            const field = document.createElement('canvas');
            field.width = width;
            field.height = height;
            const draw = createField(field, format === 'tall');
            if (!draw) throw new Error('WebGL unavailable. Cannot render studio frames.');
            const layout = fieldLayout(width * 2.5, height * 2.5);
            const sheet = document.createElement('canvas');
            sheet.width = width * 4;
            sheet.height = height * 3;
            const ctx = sheet.getContext('2d', { alpha: false });
            window.renderSheet = index => {
                for (let slot = 0; slot < 12; slot++) {
                    const frame = index * 12 + slot;
                    draw(3 * frame / 143, frame / 12, 0, 0, density, 0, layout);
                    ctx.drawImage(field, slot % 4 * width, Math.floor(slot / 4) * height);
                }
                return sheet.toDataURL('image/webp', .84);
            };
        }, { shader, width, height, density, format });
        for (let index = 0; index < 12; index++) {
            const url = await page.evaluate(i => window.renderSheet(i), index);
            if (!url.startsWith('data:image/webp;base64,')) throw new Error('Missing WebP encoder');
            await writeFile(new URL(`../assets/field/${format}-${index}.webp`, import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
        }
        await page.close();
        console.log(`Rendered 144 ${format} frames`);
    }
} finally {
    await browser.close();
}
