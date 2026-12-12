#!/usr/bin/env node
/**
 * Regenerates the fictional example screens in public/screens/ ("Harvest", a
 * made-up grocery app) so the template renders out of the box. Optional: real
 * projects replace these with exported Figma frames or screenshots.
 * Needs Playwright (`npm i -D playwright` or a global install). Runs offline.
 */
import {createRequire} from 'node:module';
import path from 'node:path';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({chromium} = require('playwright'));
} catch {
  console.error('Playwright is not installed. Install it with `npm i -D playwright`, or skip this script.');
  process.exit(1);
}

const out = path.resolve(process.argv[2] ?? 'public/screens');
fs.mkdirSync(out, {recursive: true});

const font = `font-family: Inter, -apple-system, "Segoe UI", Roboto, sans-serif;`;
const green = '#1f7a4d';
const base = (w, body, bg = '#f6f5f1') =>
  `<!doctype html><html><head><style>*{box-sizing:border-box;margin:0;padding:0}body{${font}width:${w}px;background:${bg};color:#17201b}</style></head><body>${body}</body></html>`;

const status = `<div style="height:54px;display:flex;justify-content:space-between;align-items:center;padding:6px 34px 0 46px;font-weight:600;font-size:17px"><span>9:41</span><span style="letter-spacing:2px">▮▮▮ ◔ ▭</span></div>`;
const products = [
  ['Heirloom tomatoes', '$4.20 / lb', '#e2543b'],
  ['Sourdough loaf', '$6.50', '#c89b5e'],
  ['Baby spinach', '$3.10', '#4f9a4a'],
  ['Free-range eggs', '$5.80 / dozen', '#e9c46a'],
  ['Wild blueberries', '$7.25', '#4a5dc9'],
  ['Oat milk', '$3.95', '#d8cbb4'],
  ['Honeycrisp apples', '$2.90 / lb', '#d64545'],
  ['Aged cheddar', '$8.40', '#f0b23c'],
  ['Cold brew coffee', '$5.50', '#5b3a29'],
  ['Avocados (3)', '$4.75', '#567d2e'],
];
const card = ([name, price, color]) => `
  <div style="display:flex;gap:14px;align-items:center;background:#fff;border-radius:18px;padding:12px;margin:0 16px 12px;box-shadow:0 1px 2px rgba(0,0,0,.06)">
    <div style="width:76px;height:76px;border-radius:14px;background:${color}"></div>
    <div style="flex:1"><div style="font-weight:650;font-size:17px">${name}</div><div style="color:#66706a;font-size:15px;margin-top:4px">${price}</div></div>
    <div style="width:34px;height:34px;border-radius:17px;background:${green};color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px">+</div>
  </div>`;
const tabbar = `<div style="position:absolute;left:0;bottom:0;width:393px;height:83px;background:#fff;border-top:1px solid #e6e4dd;display:flex;justify-content:space-around;padding-top:10px;font-size:11px;color:#7b827d">
  ${['Shop', 'Search', 'Orders', 'Account'].map((t, i) => `<div style="text-align:center;${i === 0 ? `color:${green};font-weight:600` : ''}"><div style="width:24px;height:24px;border-radius:7px;margin:0 auto 4px;background:${i === 0 ? green : '#c9cdc8'}"></div>${t}</div>`).join('')}
</div>`;

const home = base(393, `<div style="position:relative;height:1800px">
  <div style="background:#f6f5f1;height:168px">${status}
    <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 20px 12px">
      <div style="font-size:30px;font-weight:750;letter-spacing:-.5px">Harvest</div>
      <div style="width:40px;height:40px;border-radius:12px;background:#fff;display:flex;flex-direction:column;gap:4px;align-items:center;justify-content:center"><i style="width:18px;height:2px;background:#17201b"></i><i style="width:18px;height:2px;background:#17201b"></i><i style="width:18px;height:2px;background:#17201b"></i></div>
    </div>
    <div style="margin:0 16px;height:44px;border-radius:12px;background:#fff;display:flex;align-items:center;padding:0 14px;color:#9aa19c;font-size:16px;box-shadow:inset 0 0 0 1px #e6e4dd">⌕&nbsp;&nbsp;<span id="ph">Search produce, bakery…</span></div>
  </div>
  <div style="display:flex;gap:8px;padding:14px 16px">${['All', 'Produce', 'Bakery', 'Dairy', 'Pantry'].map((c, i) => `<div style="padding:8px 14px;border-radius:999px;font-size:14px;font-weight:600;${i === 0 ? `background:${green};color:#fff` : 'background:#fff;color:#17201b'}">${c}</div>`).join('')}</div>
  <div style="margin:4px 16px 16px;height:150px;border-radius:22px;background:linear-gradient(135deg,${green},#59b07f);color:#fff;padding:20px"><div style="font-size:13px;opacity:.85;letter-spacing:1px">THIS WEEK</div><div style="font-size:26px;font-weight:750;margin-top:6px;line-height:1.1">Fresh from<br>local farms</div><div style="margin-top:14px;display:inline-block;background:#fff;color:${green};padding:7px 14px;border-radius:999px;font-weight:650;font-size:14px">Shop the box</div></div>
  <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 20px 10px"><div style="font-size:20px;font-weight:700">Popular</div><div style="color:${green};font-weight:600;font-size:15px">Filter</div></div>
  ${products.map(card).join('')}
  ${tabbar}
</div>`);

const product = base(393, `<div style="position:relative;height:852px;background:#fff">
  <div style="height:380px;background:radial-gradient(circle at 50% 55%,#f08a6e,#e2543b 60%,#b8392a)">${status}
    <div style="display:flex;justify-content:space-between;padding:4px 16px"><div style="width:40px;height:40px;border-radius:20px;background:rgba(255,255,255,.9);display:flex;align-items:center;justify-content:center;font-size:20px">‹</div><div style="width:40px;height:40px;border-radius:20px;background:rgba(255,255,255,.9);display:flex;align-items:center;justify-content:center">♡</div></div>
  </div>
  <div style="padding:22px 20px"><div style="color:${green};font-weight:650;font-size:14px;letter-spacing:1px">PRODUCE · LOCAL</div>
  <div style="font-size:30px;font-weight:750;margin-top:6px;letter-spacing:-.5px">Heirloom tomatoes</div>
  <div style="font-size:22px;font-weight:650;margin-top:8px">$4.20 <span style="font-size:15px;color:#66706a;font-weight:500">/ lb</span></div>
  <div style="color:#4c5550;font-size:16px;line-height:1.5;margin-top:16px">Grown 40 miles away at Two Rivers Farm and picked yesterday. Sweet, juicy and perfect for summer salads.</div>
  <div style="display:flex;gap:10px;margin-top:20px">${['Organic', 'Vine-ripened', 'In season'].map((t) => `<div style="padding:7px 12px;border-radius:10px;background:#eef6f1;color:${green};font-size:14px;font-weight:600">${t}</div>`).join('')}</div></div>
  <div style="position:absolute;left:16px;right:16px;bottom:34px;display:flex;gap:12px;align-items:center">
    <div style="display:flex;align-items:center;gap:16px;border-radius:16px;background:#f2f1ec;padding:14px 18px;font-size:20px;font-weight:600">−<span>1 lb</span>+</div>
    <div style="flex:1;height:56px;border-radius:16px;background:${green};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px">Add to cart · $4.20</div>
  </div></div>`);

const sheet = base(393, `<div style="height:470px;background:#fff;border-radius:28px 28px 0 0;padding:10px 20px 0">
  <div style="width:40px;height:5px;border-radius:3px;background:#d6d6d0;margin:0 auto 18px"></div>
  <div style="font-size:22px;font-weight:700;margin-bottom:16px">Filter</div>
  ${[['Organic only', true], ['Local farms', true], ['On sale', false], ['Gluten free', false]].map(([t, on]) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:14px 0;border-bottom:1px solid #eeede8;font-size:17px">${t}<div style="width:51px;height:31px;border-radius:16px;background:${on ? green : '#e3e3de'};position:relative"><div style="position:absolute;top:2px;${on ? 'right' : 'left'}:2px;width:27px;height:27px;border-radius:14px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2)"></div></div></div>`).join('')}
  <div style="margin-top:22px;height:54px;border-radius:16px;background:${green};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:17px">Show 24 results</div>
</div>`, 'transparent');

const drawer = base(300, `<div style="height:852px;background:#fff;padding:70px 24px">
  <div style="display:flex;gap:12px;align-items:center;margin-bottom:30px"><div style="width:52px;height:52px;border-radius:26px;background:#cfe6d9"></div><div><div style="font-weight:700;font-size:18px">Alex Morgan</div><div style="color:#66706a;font-size:14px">Member since 2024</div></div></div>
  ${['Orders', 'Saved items', 'Delivery addresses', 'Payment methods', 'Help', 'Settings'].map((t, i) => `<div style="padding:15px 0;font-size:18px;font-weight:${i === 0 ? 650 : 500};color:${i === 0 ? green : '#17201b'};border-bottom:1px solid #f0efea">${t}</div>`).join('')}
</div>`, 'transparent');

const modal = base(320, `<div style="background:#fff;border-radius:22px;padding:24px;text-align:center">
  <div style="width:56px;height:56px;border-radius:28px;background:#eef6f1;color:${green};margin:0 auto 14px;display:flex;align-items:center;justify-content:center;font-size:28px">✓</div>
  <div style="font-size:20px;font-weight:700">Added to your box</div>
  <div style="color:#66706a;font-size:15px;margin-top:6px;line-height:1.4">Delivery Thursday, 8–10 am.<br>Free over $35.</div>
  <div style="margin-top:18px;height:48px;border-radius:14px;background:${green};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700">View cart</div>
</div>`, 'transparent');

const toast = base(360, `<div style="background:#17201b;color:#fff;border-radius:14px;padding:16px 18px;font-size:15px;font-weight:600;display:flex;justify-content:space-between"><span>Saved to your favourites</span><span style="color:#8fd3ac">Undo</span></div>`, 'transparent');

const dashboard = base(1440, `<div style="display:flex;min-height:1700px">
  <div style="width:240px;background:#17201b;color:#cfd6d1;padding:28px 22px;font-size:15px"><div style="color:#fff;font-size:22px;font-weight:750;margin-bottom:34px">Harvest <span style="color:#8fd3ac">Ops</span></div>
    ${['Overview', 'Orders', 'Inventory', 'Farms', 'Deliveries', 'Reports'].map((t, i) => `<div style="padding:11px 12px;border-radius:10px;margin-bottom:4px;${i === 0 ? 'background:#2b3a31;color:#fff;font-weight:600' : ''}">${t}</div>`).join('')}</div>
  <div style="flex:1;padding:32px 40px">
    <div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:30px;font-weight:750">Overview</div><div style="display:flex;gap:10px"><div style="padding:10px 16px;border-radius:10px;background:#fff;box-shadow:inset 0 0 0 1px #e6e4dd">This week</div><div style="padding:10px 16px;border-radius:10px;background:${green};color:#fff;font-weight:600">Export</div></div></div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px;margin-top:26px">${[['Orders', '12,480', '+18%'], ['Revenue', '$412k', '+22%'], ['Avg. basket', '$33.10', '+4%'], ['On-time', '97.2%', '+1.1pt']].map(([a, b, c]) => `<div style="background:#fff;border-radius:16px;padding:20px"><div style="color:#66706a;font-size:14px">${a}</div><div style="font-size:30px;font-weight:750;margin-top:8px">${b}</div><div style="color:${green};font-weight:600;margin-top:6px">${c}</div></div>`).join('')}</div>
    <div style="background:#fff;border-radius:16px;padding:22px;margin-top:18px;height:360px"><div style="font-weight:700;font-size:18px">Orders per day</div>
      <div style="display:flex;align-items:flex-end;gap:14px;height:270px;margin-top:20px">${[40, 52, 47, 60, 72, 66, 81, 77, 90, 86, 95, 100].map((h) => `<div style="flex:1;height:${h}%;border-radius:8px 8px 0 0;background:linear-gradient(${green},#59b07f)"></div>`).join('')}</div></div>
    <div style="background:#fff;border-radius:16px;padding:22px;margin-top:18px"><div style="font-weight:700;font-size:18px;margin-bottom:10px">Recent orders</div>
      ${Array.from({length: 14}, (_, i) => `<div style="display:grid;grid-template-columns:1fr 1fr 1fr 120px;padding:14px 0;border-bottom:1px solid #f0efea;font-size:15px"><span>#HV-${20480 + i}</span><span>${['Brooklyn', 'Queens', 'Hoboken', 'Jersey City'][i % 4]}</span><span>$${(28 + i * 3.4).toFixed(2)}</span><span style="color:${i % 3 ? green : '#c28a1c'};font-weight:600">${i % 3 ? 'Delivered' : 'In transit'}</span></div>`).join('')}</div>
  </div></div>`);

const shots = [
  ['home', home, 393, 1800],
  ['product', product, 393, 852],
  ['filter-sheet', sheet, 393, 470],
  ['menu-drawer', drawer, 300, 852],
  ['added-modal', modal, 320, null],
  ['saved-toast', toast, 360, null],
  ['dashboard', dashboard, 1440, 1700],
];

const browser = await chromium.launch();
for (const [name, html, w, h] of shots) {
  const page = await browser.newPage({viewport: {width: w, height: h ?? 400}, deviceScaleFactor: w > 1000 ? 1 : 2});
  await page.setContent(html);
  const el = await page.$('body > div');
  await el.screenshot({path: path.join(out, `${name}.png`), omitBackground: true});
  await page.close();
  console.log('wrote', name);
}
await browser.close();
