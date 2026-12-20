// Start the static solo client, then run node scripts/share-cover.mjs <local URL>.
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const url = new URL(process.argv[2] ?? "http://127.0.0.1:5173/");
url.search = "?lang=en";
const output = new URL("../../../share/russian-roulette/cover.jpg", import.meta.url);
const browser = await chromium.launch({ channel: process.env.E2E_BROWSER_CHANNEL });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(url.href);
  await page.locator(".welcome .dealer.middle").waitFor();
  await page.addStyleTag({ content: `
    .welcome * { animation: none !important }
    .welcome header, .welcome footer, .welcome-actions, .welcome-copy p { display: none }
    .welcome { grid-template-rows: 1fr; padding: 0 80px 0 100px }
    .poster { grid-template-columns: 46% 54% }
    .welcome h1 { font-size: 182px; margin: 30px 0 0; text-shadow: 0 4px 18px #04171080 }
    .suits { font-size: 32px; justify-content: center; width: 395px }
    .suits:before, .suits:after { width: 67px }
    .portrait { width: 595px }
  ` });
  await page.evaluate(async () => {
    const artwork = new Image();
    artwork.src = JSON.parse(getComputedStyle(document.querySelector(".dealer")).backgroundImage.slice(4, -1));
    await Promise.all([artwork.decode(), document.fonts.ready]);
  });
  await page.screenshot({ path: fileURLToPath(output), quality: 92 });
} finally {
  await browser.close();
}
