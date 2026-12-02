async page => {
  const BASE = 'http://localhost:3000';
  const VIEWPORTS = [
    [320, 568],
    [360, 800],
    [375, 812],
    [390, 844],
    [414, 896],
    [430, 932],
    [480, 900],
    [600, 960],
    [768, 1024],
    [820, 1180],
    [1024, 768],
    [1280, 800],
    [1366, 768],
    [1440, 900],
    [1536, 864],
    [1920, 1080],
    [2560, 1440],
  ];

  const ROUTES = [
    '/',
    '/shop',
    '/product/badakhshan-lapis-lazuli-bracelet',
    '/cart',
    '/checkout',
    '/wishlist',
    '/about',
    '/contact',
    '/login',
    '/account',
    '/shipping-policy',
    '/return-policy',
    '/admin',
  ];

  const report = {
    totalChecks: 0,
    overflowFailures: [],
    collisionFailures: [],
    imageFailures: [],
    navFailures: [],
    interactiveResults: {},
  };

  const gotoRoute = async (route) => {
    await page.goto(BASE + route, { waitUntil: 'load' });
    await page.waitForTimeout(100);
  };

  const auditDom = async (label, route, vw, vh) => {
    report.totalChecks++;
    const res = await page.evaluate((curRoute) => {
      const sw = document.documentElement.scrollWidth;
      const bw = document.body.scrollWidth;
      const iw = window.innerWidth;
      const ih = window.innerHeight;

      const offenders = [];
      if (sw > iw + 1 || bw > iw + 1) {
        const els = document.querySelectorAll('*');
        for (const el of els) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && (r.right > iw + 2 || r.left < -2)) {
            offenders.push({
              tag: el.tagName,
              cls: (el.className || '').toString().slice(0, 70),
              left: Math.round(r.left),
              right: Math.round(r.right),
            });
            if (offenders.length >= 4) break;
          }
        }
      }

      const brokenImgs = [];
      for (const img of document.querySelectorAll('img')) {
        const style = window.getComputedStyle(img);
        if (style.display !== 'none' && style.visibility !== 'hidden') {
          if (img.complete && img.naturalWidth === 0) {
            brokenImgs.push(img.getAttribute('src') || img.alt || 'unknown');
          }
        }
      }

      let navIssue = null;
      if (iw >= 1024) {
        const nav = document.querySelector('header nav');
        if (nav) {
          const links = Array.from(nav.querySelectorAll('a'));
          const tops = links.map((a) => Math.round(a.getBoundingClientRect().top));
          if (new Set(tops).size > 1) {
            navIssue = 'Desktop nav wrapped: ' + JSON.stringify(tops);
          }
          const navRect = nav.getBoundingClientRect();
          const rightActions = nav.parentElement?.lastElementChild?.getBoundingClientRect();
          if (rightActions && navRect.right > rightActions.left + 2) {
            navIssue = `Nav overlaps actions (${Math.round(navRect.right)} > ${Math.round(rightActions.left)})`;
          }
        }
      }

      let headerIssue = null;
      if (iw < 1024) {
        const header = document.querySelector('header');
        if (header) {
          const logo = Array.from(header.querySelectorAll('a')).find(
            (a) => a.getAttribute('href') === '/' && getComputedStyle(a).display !== 'none'
          );
          const menuBtn = header.querySelector('button[aria-label="Open menu"]');
          const searchBtn = header.querySelector('button[aria-label="Search gemstones and jewellery"]');
          if (logo && menuBtn && searchBtn) {
            const lr = logo.getBoundingClientRect();
            const mr = menuBtn.getBoundingClientRect();
            const sr = searchBtn.getBoundingClientRect();
            if (mr.right > lr.left + 1 || lr.right > sr.left + 1) {
              headerIssue = `Mobile header collision: menu.right=${Math.round(mr.right)}, logo=${Math.round(lr.left)}..${Math.round(lr.right)}, search.left=${Math.round(sr.left)}`;
            }
          }
        }
      }

      let fabCollision = null;
      if (curRoute.startsWith('/product/') && iw < 1024) {
        const stickyBar = Array.from(document.querySelectorAll('div.fixed'))
          .find((el) => el.textContent?.includes('Add to Cart') && getComputedStyle(el).display !== 'none');
        const fabBtn = document.querySelector('button[aria-label*="chat and support menu"]');
        if (stickyBar && fabBtn) {
          const sr = stickyBar.getBoundingClientRect();
          const fr = fabBtn.getBoundingClientRect();
          if (fr.bottom > sr.top - 2) {
            fabCollision = `FAB bottom (${Math.round(fr.bottom)}) > sticky bar top (${Math.round(sr.top)})`;
          }
        }
      }

      return { sw, bw, iw, ih, offenders, brokenImgs, navIssue, headerIssue, fabCollision };
    }, route);

    if (res.sw > res.iw + 1 || res.bw > res.iw + 1) {
      report.overflowFailures.push({ label, route, vw, vh, sw: res.sw, bw: res.bw, iw: res.iw, offenders: res.offenders });
    }
    if (res.brokenImgs.length > 0) {
      report.imageFailures.push({ label, route, vw, vh, brokenImgs: res.brokenImgs });
    }
    if (res.navIssue) {
      report.navFailures.push({ label, route, vw, vh, navIssue: res.navIssue });
    }
    if (res.headerIssue) {
      report.collisionFailures.push({ label, route, vw, vh, headerIssue: res.headerIssue });
    }
    if (res.fabCollision) {
      report.collisionFailures.push({ label, route, vw, vh, fabCollision: res.fabCollision });
    }
    return res;
  };

  // Sweep all 17 viewports across all 13 routes
  for (const [vw, vh] of VIEWPORTS) {
    await page.setViewportSize({ width: vw, height: vh });
    for (const route of ROUTES) {
      await gotoRoute(route);
      await auditDom(`vp-${vw}x${vh}`, route, vw, vh);
    }
  }

  // Landscape mobile (812x375)
  await page.setViewportSize({ width: 812, height: 375 });
  for (const route of ['/', '/shop', '/product/badakhshan-lapis-lazuli-bracelet', '/checkout']) {
    await gotoRoute(route);
    await auditDom('landscape-812x375', route, 812, 375);
  }

  // CSS zoom simulation (125% & 150%) at 375x812 and 1280x800
  for (const [vw, vh] of [[375, 812], [1280, 800]]) {
    await page.setViewportSize({ width: vw, height: vh });
    for (const z of [1.25, 1.5]) {
      await gotoRoute('/');
      await page.evaluate((zoom) => { document.documentElement.style.zoom = String(zoom); }, z);
      await page.waitForTimeout(100);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      const iw = await page.evaluate(() => window.innerWidth);
      report.totalChecks++;
      if (sw > iw + 2) {
        report.overflowFailures.push({ label: `zoom-${z}`, route: '/', vw, vh, sw, iw });
      }
      await page.evaluate(() => { document.documentElement.style.zoom = ''; });
    }
  }

  // Interactive flows at 320x568, 768x1024, and 1440x900
  for (const [vw, vh] of [[320, 568], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(200);

    // Search Modal
    await page.locator('button[aria-label="Search gemstones and jewellery"]').click();
    await page.waitForTimeout(250);
    await auditDom(`search-modal-${vw}`, '/', vw, vh);
    await page.locator('button[aria-label="Close search"]').click();
    await page.waitForTimeout(250);

    // Quick View Modal on /shop
    await page.goto(BASE + '/shop', { waitUntil: 'networkidle' });
    await page.waitForSelector('h1:has-text("Shop All Treasures")', { timeout: 10000 });
    await page.waitForTimeout(250);
    if (vw >= 640) {
      const qvBtn = page.locator('button[aria-label^="Quick view"]').first();
      await qvBtn.waitFor({ state: 'visible', timeout: 10000 });
      await qvBtn.click();
      await page.waitForTimeout(250);
      const qvAudit = await auditDom(`quickview-${vw}`, '/shop', vw, vh);
      const addBagVisible = await page.locator('[role="dialog"] button:has-text("Add to Bag")').isVisible();
      report.interactiveResults[`quickviewAddToBag_${vw}`] = addBagVisible && qvAudit.sw <= qvAudit.iw + 1;
      await page.locator('button[aria-label="Close quick view"]').click();
      await page.waitForTimeout(250);
    } else {
      const qvCount = await page.locator('button[aria-label^="Quick view"]:visible').count();
      report.interactiveResults[`quickviewHiddenOnMobile_${vw}`] = qvCount === 0;
    }

    // Cart Drawer (empty state check too)
    await page.locator('button[aria-label^="Open shopping bag"]').first().click();
    await page.waitForTimeout(250);
    await auditDom(`cart-drawer-empty-${vw}`, '/shop', vw, vh);
    await page.locator('button[aria-label="Close shopping bag"]').click();
    await page.waitForTimeout(250);

    // AI Assistant Lifecycle
    const fab = page.locator('button[aria-label*="chat and support menu"]');
    if (await fab.isVisible()) {
      await fab.click();
      await page.waitForTimeout(350);
      await page.locator('button[aria-label="Open Ash & Treasures AI Chat"]').click();
      await page.waitForTimeout(250);
      await auditDom(`ai-chat-open-${vw}`, '/shop', vw, vh);
      await page.locator('textarea[aria-label="Message Ash & Treasures AI Assistant"]').fill('Gift under 5000');
      await page.locator('button[aria-label="Send message"]').click();
      await page.waitForTimeout(450);
      await page.locator('button[aria-label="Minimize chat"]').click();
      await page.waitForTimeout(200);
      await auditDom(`ai-chat-min-${vw}`, '/shop', vw, vh);
      await page.locator('button:has-text("Ash & Treasures AI")').click();
      await page.waitForTimeout(200);
      await page.locator('button[aria-label="Close chat"]').click();
      await page.waitForTimeout(200);
      report.interactiveResults[`aiChatLifecycle_${vw}`] = true;
    }
  }

  // Test Add to Cart + Cart Drawer Populated + Promo + Checkout + Order Confirmation at 375x812
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(BASE + '/product/badakhshan-lapis-lazuli-bracelet', { waitUntil: 'networkidle' });
  await page.locator('button:has-text("Add to Cart"):visible').first().click();
  await page.waitForTimeout(300);
  await auditDom('cart-drawer-populated-375', '/product', 375, 812);
  const closeBag = page.locator('button[aria-label="Close shopping bag"]');
  if (await closeBag.isVisible()) await closeBag.click();
  await page.waitForTimeout(200);

  await page.goto(BASE + '/checkout', { waitUntil: 'networkidle' });
  await page.waitForSelector('#fullName', { timeout: 10000 });
  await page.locator('button:has-text("WELCOME10")').click();
  await page.fill('#fullName', 'Ayesha Test');
  await page.fill('#phone', '03001234567');
  await page.fill('#address', 'House 12, Street 4, DHA');
  await page.fill('#city', 'Lahore');
  await page.locator('button[type="submit"]:has-text("Place Order")').click();
  await page.waitForTimeout(600);
  report.interactiveResults.checkoutOrderPlaced = page.url().includes('/order-confirmation/');
  await auditDom('order-confirmation-375', '/order-confirmation', 375, 812);

  // Admin Login + Long Title / Empty Description / Portrait Video edge-case check
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle' });
  await page.fill('input[type="password"]', 'ash-treasures-admin-2026');
  await page.locator('button[type="submit"]:has-text("Sign In")').click();
  await page.waitForTimeout(500);
  const adminProductsTab = page.locator('button:has-text("Products & Inventory")');
  report.interactiveResults.adminLoggedIn = await adminProductsTab.isVisible();
  if (report.interactiveResults.adminLoggedIn) {
    await adminProductsTab.click();
    await page.waitForTimeout(250);
    await auditDom('admin-products-375', '/admin', 375, 812);
    await page.locator('button:has-text("Edit")').first().click();
    await page.waitForTimeout(250);
    await auditDom('admin-edit-product-375', '/admin', 375, 812);
  }

  // Centered Gemstone Section screenshots + Shop + 1920px Desktop
  for (const [tag, vw, vh] of [['mobile', 375, 812], ['tablet', 768, 1024], ['desktop', 1440, 900]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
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
  await page.goto(BASE + '/shop', { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'tmp_screenshots/shop_mobile.png', fullPage: false });

  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'tmp_screenshots/home_1920.png', fullPage: false });

  return JSON.stringify({
    totalChecks: report.totalChecks,
    overflowCount: report.overflowFailures.length,
    collisionCount: report.collisionFailures.length,
    imageFailureCount: report.imageFailures.length,
    navFailureCount: report.navFailures.length,
    overflowFailures: report.overflowFailures.slice(0, 10),
    collisionFailures: report.collisionFailures.slice(0, 10),
    imageFailures: report.imageFailures.slice(0, 10),
    navFailures: report.navFailures.slice(0, 10),
    interactiveResults: report.interactiveResults,
  }, null, 2);
}
