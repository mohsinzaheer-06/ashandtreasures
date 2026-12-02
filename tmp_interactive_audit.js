async page => {
  const BASE = 'http://localhost:3000';
  const report = {
    overflowFailures: [],
    collisionFailures: [],
    interactiveResults: {},
    edgeCases: {},
  };

  const checkOverflow = async (label) => {
    const res = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      bw: document.body.scrollWidth,
      iw: window.innerWidth,
    }));
    if (res.sw > res.iw + 1 || res.bw > res.iw + 1) {
      report.overflowFailures.push({ label, ...res });
    }
    return res;
  };

  for (const [vw, vh] of [[320, 568], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await page.goto(BASE + '/', { waitUntil: 'load' });
    await page.waitForTimeout(200);

    // Mobile Menu Drawer (<1024px)
    if (vw < 1024) {
      await page.locator('button[aria-label="Open menu"]').click();
      await page.waitForTimeout(250);
      await checkOverflow(`mobile-nav-drawer-${vw}`);
      await page.locator('button[aria-label="Close menu"]').click();
      await page.waitForTimeout(320);
    }

    // Search Modal
    await page.locator('button[aria-label="Search gemstones and jewellery"]').click();
    await page.waitForTimeout(250);
    await checkOverflow(`search-modal-${vw}`);
    await page.locator('button[aria-label="Close search"]').click();
    await page.waitForTimeout(320);

    // Shop + QuickView
    await page.goto(BASE + '/shop', { waitUntil: 'load' });
    await page.waitForSelector('h1', { timeout: 10000 });
    await page.waitForTimeout(300);
    if (vw >= 640) {
      const qvBtn = page.locator('button[aria-label^="Quick view"]').first();
      await qvBtn.click();
      await page.waitForTimeout(250);
      const qvRes = await checkOverflow(`quickview-${vw}`);
      const addBagVisible = await page.locator('[role="dialog"] button:has-text("Add to Bag")').isVisible();
      report.interactiveResults[`quickviewAddToBag_${vw}`] = addBagVisible && qvRes.sw <= qvRes.iw + 1;
      await page.locator('button[aria-label="Close quick view"]').click();
      await page.waitForTimeout(200);
    } else {
      const qvVis = await page.locator('button[aria-label^="Quick view"]').first().isVisible();
      report.interactiveResults[`quickviewHiddenOnMobile_${vw}`] = !qvVis;
    }

    // Empty Cart Drawer
    await page.locator('button[aria-label^="Open shopping bag"]').first().click();
    await page.waitForTimeout(250);
    await checkOverflow(`cart-drawer-empty-${vw}`);
    await page.locator('button[aria-label="Close shopping bag"]').click();
    await page.waitForTimeout(200);

    // AI Assistant Lifecycle
    const fab = page.locator('button[aria-label*="chat and support menu"]');
    await fab.click();
    await page.waitForTimeout(350);
    await page.locator('button[aria-label="Open Ash & Treasures AI Chat"]').click();
    await page.waitForTimeout(250);
    await checkOverflow(`ai-chat-open-${vw}`);
    await page.locator('textarea[aria-label="Message Ash & Treasures AI Assistant"]').fill('Gift under 5000');
    await page.locator('button[aria-label="Send message"]').click();
    await page.waitForTimeout(450);
    await page.locator('button[aria-label="Minimize chat"]').click();
    await page.waitForTimeout(200);
    await checkOverflow(`ai-chat-min-${vw}`);
    await page.locator('button:has-text("Ash & Treasures AI")').click();
    await page.waitForTimeout(200);
    await page.locator('button[aria-label="Close chat"]').click();
    await page.waitForTimeout(200);
    report.interactiveResults[`aiChatLifecycle_${vw}`] = true;
  }

  // Add to Cart + Populated Cart Drawer + Checkout + Order Confirmation at 375x812
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(BASE + '/product/badakhshan-lapis-lazuli-bracelet', { waitUntil: 'load' });
  await page.locator('button:has-text("Add to Cart"):visible').first().click();
  await page.waitForTimeout(300);
  await checkOverflow('cart-drawer-populated-375');
  const closeBag = page.locator('button[aria-label="Close shopping bag"]');
  if (await closeBag.isVisible()) await closeBag.click();
  await page.waitForTimeout(200);

  await page.goto(BASE + '/checkout', { waitUntil: 'load' });
  await page.locator('button:has-text("WELCOME10")').click();
  await page.fill('#fullName', 'Ayesha Test');
  await page.fill('#phone', '03001234567');
  await page.fill('#address', 'House 12, Street 4, DHA');
  await page.fill('#city', 'Lahore');
  await page.locator('button[type="submit"]:has-text("Place Order")').click();
  await page.waitForTimeout(600);
  report.interactiveResults.checkoutOrderPlaced = page.url().includes('/order-confirmation/');
  await checkOverflow('order-confirmation-375');

  // Admin Login + Create Edge-Case Product (Long Title + Empty Description + Video) + Verify on 320px & 1440px
  await page.goto(BASE + '/admin', { waitUntil: 'load' });
  await page.fill('input[type="password"]', 'ash-treasures-admin-2026');
  await page.locator('button[type="submit"]:has-text("Sign In")').click();
  await page.waitForTimeout(500);
  const adminProductsTab = page.locator('button:has-text("Products & Inventory")');
  report.interactiveResults.adminLoggedIn = await adminProductsTab.isVisible();
  if (report.interactiveResults.adminLoggedIn) {
    await adminProductsTab.click();
    await page.waitForTimeout(250);
    await checkOverflow('admin-products-375');
    await page.locator('button:has-text("Add Product")').click();
    await page.waitForTimeout(200);
    await page.fill('input[placeholder*="Royal Badakhshan"]', 'Royal Heirloom Handcrafted Badakhshan Lapis Lazuli & 24k Gold Vermeil Ceremonial Statement Cuff Bracelet');
    await page.fill('input[placeholder*="Lapis Lazuli"]', 'Hand-Faceted Badakhshan Ultramarine Lapis Lazuli & Pyrite');
    await page.fill('input[placeholder*="https://...mp4"]', 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4');
    await page.locator('button:has-text("Create Product")').click();
    await page.waitForTimeout(400);

    // Visit newly created product at 320px and 1440px
    await page.goto(BASE + '/shop', { waitUntil: 'load' });
    await page.waitForTimeout(250);
    await checkOverflow('shop-with-long-title-375');
    const newCardLink = page.locator('a:has-text("Royal Heirloom Handcrafted Badakhshan")').first();
    const href = await newCardLink.getAttribute('href');
    if (href) {
      for (const [w, h] of [[320, 568], [1440, 900]]) {
        await page.setViewportSize({ width: w, height: h });
        await page.goto(BASE + href, { waitUntil: 'load' });
        await page.waitForTimeout(250);
        const res = await checkOverflow(`edge-product-pdp-${w}`);
        const hasVideoSlide = await page.locator('button[aria-label*="video"], button:has-text("In Motion"), button:has-text("Watch")').count();
        report.edgeCases[`pdp_${w}`] = { ok: res.sw <= res.iw + 1, hasVideoCue: hasVideoSlide > 0 };
      }
    }
  }

  // Centered Gemstone Section screenshots + Shop + 1920px Desktop
  for (const [tag, vw, vh] of [['mobile', 375, 812], ['tablet', 768, 1024], ['desktop', 1440, 900]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await page.goto(BASE + '/', { waitUntil: 'load' });
    await page.evaluate(() => {
      const h = Array.from(document.querySelectorAll('h2')).find(el => el.textContent?.includes('Explore by Natural Stone'));
      if (h) {
        const y = h.getBoundingClientRect().top + window.scrollY - 84;
        window.scrollTo({ top: y, behavior: 'instant' });
      }
    });
    await page.waitForTimeout(350);
    await page.screenshot({ path: `tmp_screenshots/gemstones_${tag}.png`, fullPage: false });
  }

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(BASE + '/shop', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'tmp_screenshots/shop_mobile.png', fullPage: false });

  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'tmp_screenshots/home_1920.png', fullPage: false });

  return JSON.stringify(report, null, 2);
}
