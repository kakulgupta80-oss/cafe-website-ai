import { CAFE_INFO, COMBO_DEALS, MENU_ITEMS, formatInr } from '../data/menuData';

export function downloadPrintableMenu(): void {
  const categories = ['Coffee & Brews', 'Artisan Mains', 'Desserts'] as const;

  const categoryHtml = categories
    .map((cat) => {
      const items = MENU_ITEMS.filter((m) => m.category === cat);
      const rows = items
        .map(
          (item) => `
          <div class="item">
            <div class="item-head">
              <span class="item-name">${item.name}${item.isJainFriendly ? ' <span class="tag">Jain Friendly</span>' : ''}</span>
              <span class="item-price">${formatInr(item.price)}</span>
            </div>
            <p class="item-desc">${item.description}</p>
            <p class="item-notes">${item.tastingNotes}</p>
          </div>`
        )
        .join('');
      return `
        <section class="category">
          <h2>${cat}</h2>
          <div class="grid">${rows}</div>
        </section>`;
    })
    .join('');

  const combosHtml = COMBO_DEALS.map(
    (combo) => `
      <div class="combo">
        <div class="item-head">
          <span class="item-name">${combo.name} <span class="tag">${combo.serves}</span></span>
          <span class="item-price"><del>${formatInr(combo.regularPrice)}</del> ${formatInr(combo.comboPrice)}</span>
        </div>
        <p class="item-desc">${combo.itemsIncluded.join(' + ')}</p>
      </div>`
  ).join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Aroma & Ember — Menu</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap');
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 40px 28px;
      background: #FAF7F2;
      color: #1E1B18;
      font-family: 'Plus Jakarta Sans', sans-serif;
      line-height: 1.5;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      border: 1px solid rgba(30,27,24,0.16);
      padding: 40px;
      background: #FAF7F2;
    }
    header {
      text-align: center;
      border-bottom: 1px solid rgba(30,27,24,0.16);
      padding-bottom: 24px;
      margin-bottom: 28px;
    }
    h1 {
      font-family: 'Playfair Display', serif;
      font-size: 36px;
      margin: 0 0 6px;
      letter-spacing: -0.02em;
    }
    .subtitle { color: #5A524A; font-size: 14px; margin: 0 0 8px; }
    .meta { font-size: 12px; color: #5A524A; }
    h2 {
      font-family: 'Playfair Display', serif;
      font-size: 22px;
      color: #C85A32;
      border-bottom: 1px solid rgba(200,90,50,0.28);
      padding-bottom: 6px;
      margin: 28px 0 16px;
    }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px 28px; }
    .item, .combo { break-inside: avoid; }
    .item-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      font-weight: 600;
      font-size: 15px;
    }
    .item-price { font-variant-numeric: tabular-nums; white-space: nowrap; }
    .item-price del { color: #8A7F74; font-weight: 400; margin-right: 6px; }
    .item-desc { font-size: 13px; color: #4A433C; margin: 4px 0 2px; }
    .item-notes { font-size: 11px; color: #8A7F74; margin: 0; }
    .tag {
      font-size: 10px;
      font-weight: 600;
      color: #C85A32;
      border: 1px solid rgba(200,90,50,0.4);
      padding: 1px 5px;
      margin-left: 6px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px solid rgba(30,27,24,0.15);
      text-align: center;
      font-size: 12px;
      color: #5A524A;
    }
    @media print {
      body { padding: 0; background: #fff; }
      .sheet { border: none; padding: 20px; }
    }
    @media (max-width: 640px) {
      .grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <header>
      <h1>${CAFE_INFO.name}</h1>
      <p class="subtitle">${CAFE_INFO.tagline}</p>
      <p class="meta">${CAFE_INFO.addressLine1}, ${CAFE_INFO.addressLine2} · ${CAFE_INFO.hoursDisplay} · ${CAFE_INFO.phone}</p>
    </header>
    ${categoryHtml}
    <section class="category">
      <h2>Curated Food Combos</h2>
      <div class="grid">${combosHtml}</div>
    </section>
    <footer>
      Prices inclusive of craft preparation; 5% GST applicable at billing. Dedicated zero-onion, zero-garlic Jain kitchen available.
    </footer>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'Aroma-and-Ember-Menu.html';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
