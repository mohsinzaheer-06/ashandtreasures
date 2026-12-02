async page => {
  const BASE = 'http://localhost:3000';
  const SHOT_DIR = 'tmp_screenshots';
  const report = {
    overflowFailures: [],
    interactiveResults: {},
    screenshots: [],
    errors: [],
  };

  const gotoPage = async (route) => {
    await page.goto(BASE + route, { waitUntil: 'load' });
    await page.waitForSelector('main, #root > div', { timeout: 10000 });
    await page.waitForTimeout(250);
  };

  const checkOverflow = async (label) => {
    const res = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      bw: document.body.scrollWidth,
      iw: window.innerWidth,
      ih: window.innerHeight,
    }));
    if (res.sw > res.iw + 1 || res.bw > res.iw + 1) {
      report.overflowFailures.push({ label, ...res });
    }
    return res;
  };

  // 1. Seed 1 cart item
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoPage('/product/badakhshan-lapis-lazuli-bracelet');
  await page.locator('button:has-text("Add to Cart"):visible').first().click();
  await page.waitForTimeout(300);
  const closeDrawer = page.locator('button[aria-label="Close shopping bag"]');
  if (await closeDrawer.isVisible()) {
    await closeDrawer.click();
    await page.waitForTimeout(200);
  }

  // 2. Modals & AI chat lifecycle on 320x568, 768x1024, 1440x900
  for (const [vw, vh] of [[320, 568], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await gotoPage('/');

    // Search Modal
    await page.locator('button[aria-label="Search gemstones and jewellery"]').click();
    await page.waitForTimeout(250);
    const sRes = await checkOverflow(`search-modal-${vw}`);
    report.interactiveResults[`searchModal_${vw}`] = sRes.sw <= sRes.iw + 1;
    await page.locator('button[aria-label="Close search"]').click();
    await page.waitForTimeout(200);

    // Quick View Modal (>= 640px)
    await gotoPage('/shop');
    await page.locator('h1').waitFor({ state: 'visible', timeout: 10000 });
    if (vw >= 640) {
      const qvBtn = page.locator('button[aria-label^="Quick view"]').first();
      await qvBtn.waitFor({ state: 'visible', timeout: 10000 });
      await qvBtn.click();
      await page.waitForTimeout(300);
      const qvRes = await checkOverflow(`quickview-${vw}`);
      const addVisible = await page.locator('[role="dialog"] button:has-text("Add to Bag")').isVisible();
      report.interactiveResults[`quickviewAddToBag_${vw}`] = addVisible && qvRes.sw <= qvRes.iw + 1;
      await page.locator('button[aria-label="Close quick view"]').click();
      await page.waitForTimeout(200);
    }

    // Cart Drawer
    await page.locator('button[aria-label^="Open shopping bag"]').first().click();
    await page.waitForTimeout(300);
    const cdRes = await checkOverflow(`cart-drawer-${vw}`);
    report.interactiveResults[`cartDrawer_${vw}`] = cdRes.sw <= cdRes.iw + 1;
    await page.locator('button[aria-label="Close shopping bag"]').click();
    await page.waitForTimeout(200);

    // AI Launcher + Chat send + Minimize + Restore + Close
    const fab = page.locator('button[aria-label*="chat and support menu"]');
    await fab.waitFor({ state: 'visible', timeout: 5000 });
    await fab.click();
    await page.waitForTimeout(450);
    await page.locator('button[aria-label="Open Ash & Treasures AI Chat"]').click();
    await page.waitForTimeout(350);
    const aiRes = await checkOverflow(`ai-chat-${vw}`);
    await page.locator('textarea[aria-label="Message Ash & Treasures AI Assistant"]').fill('Gift under 5000');
    await page.locator('button[aria-label="Send message"]').click();
    await page.waitForTimeout(600);
    await page.locator('button[aria-label="Minimize chat"]').click();
    await page.waitForTimeout(250);
    await page.locator('button:has-text("Ash & Treasures AI")').click();
    await page.waitForTimeout(250);
    await page.locator('button[aria-label="Close chat"]').click();
    await page.waitForTimeout(250);
    report.interactiveResults[`aiChatLifecycle_${vw}`] = aiRes.sw <= aiRes.iw + 1;
  }

  // 3. Checkout promo code + Order confirmation + Empty Cart check
  await page.setViewportSize({ width: 375, height: 812 });
  await gotoPage('/checkout');
  await page.waitForSelector('#fullName', { timeout: 10000 });
  await page.locator('button:has-text("WELCOME10")').click();
  await page.waitForTimeout(300);
  await page.fill('#fullName', 'Ayesha Test');
  await page.fill('#phone', '03001234567');
  await page.fill('#address', 'House 12, Street 4, DHA');
  await page.fill('#city', 'Lahore');
  await page.locator('button[type="submit"]:has-text("Place Order")').click();
  await page.waitForTimeout(900);
  report.interactiveResults.checkoutOrderPlaced = page.url().includes('/order-confirmation/');
  await checkOverflow('order-confirmation-375');

  // Empty cart check
  await gotoPage('/cart');
  const emptyCartText = await page.locator('h2:has-text("Your shopping bag is empty")').isVisible();
  report.interactiveResults.emptyCartRendered = emptyCartText;
  await checkOverflow('empty-cart-375');

  // 4. Admin Portal Login + Products tab + Product Editor
  await gotoPage('/admin');
  await page.fill('input[type="password"]', 'ash-treasures-admin-2026');
  await page.locator('button[type="submit"]:has-text("Sign In")').click();
  await page.waitForTimeout(800);
  const adminProductsTab = page.locator('button:has-text("Products & Inventory")');
  report.interactiveResults.adminLoggedIn = await adminProductsTab.isVisible();
  if (report.interactiveResults.adminLoggedIn) {
    await adminProductsTab.click();
    await page.waitForTimeout(300);
    await checkOverflow('admin-products-375');
    await page.locator('button:has-text("Edit")').first().click();
    await page.waitForTimeout(300);
    await checkOverflow('admin-edit-product-375');
  }

  // 5. Capture Screenshots: Homepage, Gemstone section, Product Detail at Mobile, Tablet, Desktop
  const SHOT_VPS = [
    ['mobile', 375, 812],
    ['tablet', 768, 1024],
    ['desktop', 1440, 900],
  ];

  for (const [tag, vw, vh] of SHOT_VPS) {
    await page.setViewportSize({ width: vw, height: vh });

    await gotoPage('/');
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SHOT_DIR}/home_${tag}.png`, fullPage: false });
    report.screenshots.push(`${SHOT_DIR}/home_${tag}.png`);

    const gemHeading = page.locator('h2:has-text("Explore by Natural Stone")');
    await gemHeading.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SHOT_DIR}/gemstones_${tag}.png`, fullPage: false });
    report.screenshots.push(`${SHOT_DIR}/gemstones_${tag}.png`);

    await gotoPage('/product/badakhshan-lapis-lazuli-bracelet');
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${SHOT_DIR}/pdp_${tag}.png`, fullPage: false });
    report.screenshots.push(`${SHOT_DIR}/pdp_${tag}.png`);
  }

  // Extra edge screenshots: 320x568 PDP and 1024x768 Desktop Header/Hero
  await page.setViewportSize({ width: 320, height: 568 });
  await gotoPage('/product/badakhshan-lapis-lazuli-bracelet');
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${SHOT_DIR}/pdp_320.png`, fullPage: false });
  report.screenshots.push(`${SHOT_DIR}/pdp_320.png`);

  await page.setViewportSize({ width: 1024, height: 768 });
  await gotoPage('/');
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${SHOT_DIR}/home_1024.png`, fullPage: false });
  report.screenshots.push(`${SHOT_DIR}/home_1024.png`);

  return JSON.stringify(report, null, 2);
}
