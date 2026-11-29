'use strict';

// Writes a demo catalogue: demo/demo-products.xlsx and demo/photos/<SKU>.jpg (sample pictures).
// Use it to show a new client how the shop looks before their own products are loaded.
//   npm run make-demo            -> ./demo
//   node scripts/make-demo.js D  -> D
// Every SKU starts with DEMO-, so the demo products are easy to find and remove later.
// Prices, stock and buying costs are made-up examples.

const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const sharp = require('sharp');

const out = path.resolve(process.argv[2] || path.join(__dirname, '..', 'demo'));

const HEAD = ['SKU', 'Name', 'Price', 'Sale price', 'Show price', 'Category', 'Brand', 'Colour', 'Material', 'Pack', 'Technology', 'AMS', 'Version', 'Size', 'Buying cost', 'Stock qty', 'Description', 'Image 1'];

// [sku, name, price, sale, showPrice, brand, colour, material, pack, technology, ams, version, size, cost, qty, description]
const CATS = [
  ['3D Printers', '#6d28d9', [
    ['PRN-01', 'Creality Ender-3 V3 SE FDM 3D Printer', 24500, '', 'yes', 'Creality', '', '', '', 'FDM/FFF', 'Without AMS', 'Global', '', 20000, 3, 'Direct drive, auto bed levelling, 220 x 220 x 250 mm build volume.'],
    ['PRN-02', 'Creality K1C High-Speed Enclosed 3D Printer', 52000, 49500, 'yes', 'Creality', '', '', '', 'FDM/FFF', 'Without AMS', 'Global', '', 43000, 2, 'Enclosed, fast printing, good for PLA, PETG and ABS.'],
    ['PRN-03', 'Bambu Lab A1 mini Combo (with AMS lite)', '', '', 'no', 'Bambu Lab', '', '', '', 'FDM/FFF', 'With AMS', 'Global', '', 40000, 1, 'Compact multi-colour printer. Ask us for today\'s price.'],
    ['PRN-04', 'Bambu Lab P1S Combo (with AMS)', '', '', 'no', 'Bambu Lab', '', '', '', 'FDM/FFF', 'With AMS', 'Global', '', 78000, 1, 'Enclosed multi-colour printer. Ask us for today\'s price.'],
    ['PRN-05', 'Elegoo Saturn 4 Ultra Resin 3D Printer', 62000, '', 'yes', 'Elegoo', '', '', '', 'Resin', '', 'Chinese', '', 48000, 2, '12K mono screen for very fine detail, miniatures and jewellery.'],
    ['PRN-06', 'Anycubic Photon Mono 4 Resin 3D Printer', 38500, 36000, 'yes', 'Anycubic', '', '', '', 'Resin', '', 'Global', '', 30000, 2, '10K mono screen resin printer for small, detailed parts.'],
  ]],
  ['Filament', '#e11d86', [
    ['FIL-01', 'PLA+ Filament 1.75mm 1kg - Black', 1650, 1450, 'yes', 'Sunlu', 'Black', 'PLA+', 'Spool', '', '', '', '', 1100, 25, 'Smooth, low warping, easy first choice for most printers.'],
    ['FIL-02', 'PLA+ Filament 1.75mm 1kg - White', 1650, '', 'yes', 'Sunlu', 'White', 'PLA+', 'Spool', '', '', '', '', 1100, 18, 'Smooth, low warping, 1 kg spool.'],
    ['FIL-03', 'PLA+ Filament 1.75mm 1kg - Red', 1650, '', 'yes', 'Sunlu', 'Red', 'PLA+', 'Spool', '', '', '', '', 1100, 14, 'Bright red, 1 kg spool.'],
    ['FIL-04', 'PLA+ Filament 1.75mm 1kg Refill - Black', 1500, '', 'yes', 'Sunlu', 'Black', 'PLA+', 'Refill', '', '', '', '', 980, 12, 'Refill without spool. Reuse your old spool and save money.'],
    ['FIL-05', 'PETG Filament 1.75mm 1kg - Black', 1950, '', 'yes', 'eSUN', 'Black', 'PETG', 'Spool', '', '', '', '', 1400, 10, 'Stronger and more heat resistant than PLA. Good for functional parts.'],
    ['FIL-06', 'ABS Filament 1.75mm 1kg - Grey', 1800, '', 'yes', 'Sunlu', 'Grey', 'ABS', 'Spool', '', '', '', '', 1250, 6, 'Tough and heat resistant. Print in an enclosed printer.'],
    ['FIL-07', 'TPU Flexible Filament 1.75mm 500g - Black', 2200, '', 'yes', 'eSUN', 'Black', 'TPU', 'Spool', '', '', '', '', 1600, 8, '95A flexible filament for phone cases, gaskets and grips.'],
    ['FIL-08', 'Silk PLA Filament 1.75mm 1kg - Gold', 2100, 1900, 'yes', 'Sunlu', 'Gold', 'Silk PLA', 'Spool', '', '', '', '', 1450, 9, 'Shiny metallic finish for decorations and gifts.'],
  ]],
  ['Resin', '#12b5cb', [
    ['RES-01', 'Standard Photopolymer Resin 1kg - Grey', 3200, '', 'yes', 'Elegoo', 'Grey', 'Standard', 'Bottle', '', '', '', '', 2300, 8, '405 nm resin for all LCD and DLP resin printers.'],
    ['RES-02', 'Water-Washable Resin 1kg - Clear', 3600, '', 'yes', 'Anycubic', 'Clear', 'Water washable', 'Bottle', '', '', '', '', 2700, 5, 'Wash the parts with plain water, no alcohol needed.'],
    ['RES-03', 'ABS-Like Resin 1kg - Black', 3900, '', 'yes', 'Elegoo', 'Black', 'ABS-like', 'Bottle', '', '', '', '', 2900, 4, 'Tougher resin with less brittleness for functional parts.'],
  ]],
  ['Nozzles', '#f59e0b', [
    ['NOZ-01', 'Brass Nozzle 0.4mm (MK8)', 120, '', 'yes', '', '', 'Brass', '', '', '', '', '0.4 mm', 60, 80, 'The standard nozzle for most printers. Fits MK8 hotends.'],
    ['NOZ-02', 'Brass Nozzle 0.2mm (MK8)', 130, '', 'yes', '', '', 'Brass', '', '', '', '', '0.2 mm', 65, 40, 'For very fine detail. Slower printing.'],
    ['NOZ-03', 'Hardened Steel Nozzle 0.6mm (MK8)', 350, '', 'yes', '', '', 'Hardened steel', '', '', '', '', '0.6 mm', 200, 25, 'For carbon fibre and glow-in-the-dark filaments. Faster printing.'],
    ['NOZ-04', 'Brass Nozzle Set 0.2 to 1.0mm (10 pieces)', 650, 580, 'yes', '', '', 'Brass', '', '', '', '', 'Assorted', 380, 15, 'Ten nozzles in a box with a cleaning needle.'],
  ]],
  ['Hotends & Extruders', '#16a34a', [
    ['HOT-01', 'All-metal Hotend Kit MK8 24V', 1450, '', 'yes', '', '', 'All-metal', '', '', '', '', '', 900, 10, 'Handles high-temperature filaments up to 300 degrees.'],
    ['HOT-02', 'Dual Gear Bowden Extruder', 950, '', 'yes', '', '', 'Aluminium', '', '', '', '', '', 560, 12, 'Strong grip for steady feeding. Fits 1.75 mm filament.'],
    ['HOT-03', 'Ceramic Heater Cartridge 24V 40W', 380, '', 'yes', '', '', '', '', '', '', '', '', 210, 30, 'Replacement heater for most hotends.'],
  ]],
  ['Heat bed & Build plates', '#ef4444', [
    ['BED-01', 'Heated Bed 235x235mm', '', '', 'no', '', '', '', '', '', '', '', '235 x 235 mm', 1800, 4, 'Price on request. Customers ask on WhatsApp.'],
    ['BED-02', 'PEI Spring Steel Build Plate 235x235mm', 2200, 2000, 'yes', '', '', 'PEI', '', '', '', '', '235 x 235 mm', 1500, 9, 'Flexible plate: bend it and the print pops off.'],
    ['BED-03', 'Tempered Glass Bed 220x220mm', 900, '', 'yes', '', '', 'Glass', '', '', '', '', '220 x 220 mm', 520, 11, 'Flat surface with a smooth bottom layer finish.'],
  ]],
  ['Motors & Electronics', '#2563eb', [
    ['ELE-01', 'NEMA 17 Stepper Motor 42-40', 1100, '', 'yes', '', '', '', '', '', '', '', '', 700, 20, '1.8 degree, 1.5 A. Fits most printers.'],
    ['ELE-02', 'Silent Mainboard V4.2.7 (32-bit)', 5200, 4900, 'yes', 'Creality', '', '', '', '', '', '', '', 3800, 5, 'Quiet TMC2208 drivers. Replacement board for Ender-3 printers.'],
    ['ELE-03', 'NTC 100K Thermistor (pack of 5)', 250, '', 'yes', '', '', '', 'Pack of 5', '', '', '', '', 120, 60, 'Temperature sensor for hotends and heated beds.'],
    ['ELE-04', 'Mechanical Limit Switch (pack of 3)', 220, '', 'yes', '', '', '', 'Pack of 3', '', '', '', '', 110, 45, 'Endstop switch with cable.'],
  ]],
  ['Tools & Accessories', '#9333ea', [
    ['TOL-01', 'Digital Caliper 150mm', 1100, '', 'yes', '', '', 'Stainless steel', '', '', '', '', '150 mm', 650, 14, 'Measure parts to 0.01 mm. Battery included.'],
    ['TOL-02', 'Nozzle Cleaning Kit (needles and brush)', 280, '', 'yes', '', '', '', '', '', '', '', '', 140, 35, 'Clears clogs. Includes 10 needles, a tweezer and a brush.'],
    ['TOL-03', 'Flush Cutter and Scraper Tool Set', 750, 690, 'yes', '', '', '', '', '', '', '', '', 430, 18, 'Trim supports and lift prints safely.'],
    ['TOL-04', 'Filament Dry Box (1 spool)', 2400, '', 'yes', '', '', '', '', '', '', '', '', 1600, 7, 'Keeps filament dry for cleaner prints.'],
  ]],
  ['Lubricants & Cleaning', '#0891b2', [
    ['LUB-01', 'PTFE Lubricant Grease 20g', 450, '', 'yes', '', '', '', '', '', '', '', '20 g', 250, 20, 'For lead screws, rods and linear rails.'],
    ['LUB-02', 'Machine Oil for Linear Rails 50ml', 320, '', 'yes', '', '', '', '', '', '', '', '50 ml', 170, 24, 'Light oil for smooth, quiet movement.'],
    ['LUB-03', 'Isopropyl Alcohol 99% 500ml', 750, '', 'yes', '', '', '', '', '', '', '', '500 ml', 420, 16, 'Cleans build plates and washes resin prints.'],
  ]],
];

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function wrapWords(text, max) {
  const lines = []; let cur = '';
  for (const w of String(text).split(/\s+/)) {
    if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 4);
}

async function picture(file, color, category, name) {
  const lines = wrapWords(name.replace(/\s*\(.*$/, ''), 20);
  const text = lines.map((l, i) => `<text x="400" y="${380 + i * 62}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="52" fill="#ffffff">${esc(l)}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="#1f1147"/></linearGradient></defs>
<rect width="800" height="800" fill="url(#g)"/>
<circle cx="690" cy="110" r="190" fill="#ffffff" fill-opacity="0.08"/><circle cx="90" cy="720" r="150" fill="#ffffff" fill-opacity="0.08"/>
<rect x="60" y="64" width="${28 + category.length * 17}" height="52" rx="26" fill="#ffffff" fill-opacity="0.2"/>
<text x="${60 + (28 + category.length * 17) / 2}" y="100" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="700" fill="#ffffff">${esc(category)}</text>
${text}
<text x="400" y="740" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="30" fill="#ffffff" fill-opacity="0.75">Sample picture</text></svg>`;
  await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toFile(file);
}

(async () => {
  fs.mkdirSync(path.join(out, 'photos'), { recursive: true });
  const rows = [HEAD];
  let n = 0;
  for (const [category, color, items] of CATS) {
    for (const it of items) {
      const sku = 'DEMO-' + it[0];
      rows.push([sku, it[1], it[2], it[3], it[4], category, it[5], it[6], it[7], it[8], it[9], it[10], it[11], it[12], it[13], it[14], it[15], sku + '.jpg']);
      await picture(path.join(out, 'photos', sku + '.jpg'), color, category, it[1]);
      n++;
    }
  }
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 15 }, { wch: 46 }, { wch: 9 }, { wch: 10 }, { wch: 10 }, { wch: 22 }, { wch: 11 }, { wch: 9 }, { wch: 15 }, { wch: 10 }, { wch: 11 }, { wch: 12 }, { wch: 9 }, { wch: 13 }, { wch: 11 }, { wch: 9 }, { wch: 60 }, { wch: 18 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Products');
  XLSX.writeFile(wb, path.join(out, 'demo-products.xlsx'));
  console.log(`${n} demo products in ${CATS.length} categories written to ${out}`);
})().catch((e) => { console.error(e); process.exit(1); });
