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
    '/about',
    '/contact',
    '/login',
    '/admin',
  ];

  const report = {
    overflowFailures: [],
    collisionFailures: [],
    imageFailures: [],
    navFailures: [],
    interactiveResults: {},
    screenshots: [],
    viewportCount: VIEWPORTS.length,
    routesChecked: ROUTES.length,
  };

  const gotoRoute = async (route) => {
    await page.goto(BASE + route, { waitUntil: 'load' });
    await page.waitForTimeout(120);
  };

  const auditDom = async (label, route, vw, vh) => {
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
              cls: (el.className || '').toString().slice(0, 80),
              left: Math.round(r.left),
              right: Math.round(r.right),
              width: Math.round(r.width),
            });
            if (offenders.length >= 6) break;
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
          const uniqueTops = new Set(tops);
          if (uniqueTops.size > 1) {
            navIssue = 'Desktop nav wrapped onto multiple rows: ' + JSON.stringify(tops);
          }
          const navRect = nav.getBoundingClientRect();
          const rightActions = nav.parentElement?.lastElementChild?.getBoundingClientRect();
          if (rightActions && navRect.right > rightActions.left + 2) {
            navIssue = `Nav overlaps action cluster (${Math.round(navRect.right)} > ${Math.round(rightActions.left)})`;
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
            fabCollision = `FAB bottom (${Math.round(fr.bottom)}) overlaps PDP sticky bar top (${Math.round(sr.top)})`;
          }
        }
      }

      let galleryIssue = null;
      if (curRoute.startsWith('/product/')) {
        const mediaFrame = document.querySelector('[data-testid="product-media-stage"]') ||
          document.querySelector('main img');
        if (mediaFrame) {
          const mr = mediaFrame.getBoundingClientRect();
          if (mr.height > ih * 0.85) {
            galleryIssue = `Media height ${Math.round(mr.height)} > 85% of viewport ${ih}`;
          }
        }
      }

      return { sw, bw, iw, ih, offenders, brokenImgs, navIssue, headerIssue, fabCollision, galleryIssue };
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
    if (res.galleryIssue) {
      report.collisionFailures.push({ label, route, vw, vh, galleryIssue: res.galleryIssue });
    }
    return res;
  };

  // Seed 1 cart item first for populated Cart & Checkout audit
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoRoute('/product/badakhshan-lapis-lazuli-bracelet');
  await page.locator('button:has-text("Add to Cart"):visible').first().click();
  await page.waitForTimeout(300);
  const closeDrawer = page.locator('button[aria-label="Close shopping bag"]');
  if (await closeDrawer.isVisible()) {
    await closeDrawer.click();
    await page.waitForTimeout(200);
  }

  // Sweep all 17 viewports across all 9 key routes
  for (const [vw, vh] of VIEWPORTS) {
    await page.setViewportSize({ width: vw, height: vh });
    for (const route of ROUTES) {
      await gotoRoute(route);
      await auditDom(`vp-${vw}x${vh}`, route, vw, vh);
    }
  }

  // Test landscape mobile (812x375)
  await page.setViewportSize({ width: 812, height: 375 });
  for (const route of ['/', '/shop', '/product/badakhshan-lapis-lazuli-bracelet', '/checkout']) {
    await gotoRoute(route);
    await auditDom('landscape-812x375', route, 812, 375);
  }

  // Test CSS zoom simulation (125% & 150%) at 375x812 and 1280x800
  for (const [vw, vh] of [[375, 812], [1280, 800]]) {
    await page.setViewportSize({ width: vw, height: vh });
    for (const z of [1.25, 1.5]) {
      await gotoRoute('/');
      await page.evaluate((zoom) => { document.documentElement.style.zoom = String(zoom); }, z);
      await page.waitForTimeout(120);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      const iw = await page.evaluate(() => window.innerWidth);
      if (sw > iw + 2) {
        report.overflowFailures.push({ label: `zoom-${z}`, route: '/', vw, vh, sw, iw });
      }
      await page.evaluate(() => { document.documentElement.style.zoom = ''; });
    }
  }

  // Interactive flows & modals/drawers on 320x568 and 1440x900
  for (const [vw, vh] of [[320, 568], [1440, 900]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await gotoRoute('/');

    // Search Modal
    await page.locator('button[aria-label="Search gemstones and jewellery"]').click();
    await page.waitForTimeout(250);
    await auditDom(`search-modal-${vw}`, '/', vw, vh);
    await page.locator('button[aria-label="Close search"]').click();
    await page.waitForTimeout(200);

    // Quick View Modal (shown >= 640px)
    await gotoRoute('/shop');
    const qvBtn = page.locator('button[aria-label^="Quick view"]').first();
    if (await qvBtn.isVisible()) {
      await qvBtn.click();
      await page.waitForTimeout(300);
      const qvAudit = await auditDom(`quickview-${vw}`, '/shop', vw, vh);
      const addBagVisible = await page.locator('[role="dialog"] button:has-text("Add to Bag")').isVisible();
      report.interactiveResults[`quickviewAddToBag_${vw}`] = addBagVisible && qvAudit.sw <= qvAudit.iw + 1;
      await page.locator('button[aria-label="Close quick view"]').click();
      await page.waitForTimeout(200);
    } else {
      report.interactiveResults[`quickviewHiddenOnMobile_${vw}`] = true;
    }

    // Cart Drawer
    await page.locator('button[aria-label^="Open shopping bag"]').first().click();
    await page.waitForTimeout(300);
    await auditDom(`cart-drawer-${vw}`, '/shop', vw, vh);
    await page.locator('button[aria-label="Close shopping bag"]').click();
    await page.waitForTimeout(200);

    // AI Assistant Launcher -> AI Chat -> Send -> Minimize -> Restore -> Close
    const fab = page.locator('button[aria-label*="chat and support menu"]');
    if (await fab.isVisible()) {
      await fab.click();
      await page.waitForTimeout(450);
      await page.locator('button[aria-label="Open Ash & Treasures AI Chat"]').click();
      await page.waitForTimeout(350);
      await auditDom(`ai-chat-open-${vw}`, '/shop', vw, vh);
      await page.locator('textarea[aria-label="Message Ash & Treasures AI Assistant"]').fill('Gift under 5000');
      await page.locator('button[aria-label="Send message"]').click();
      await page.waitForTimeout(600);
      await page.locator('button[aria-label="Minimize chat"]').click();
      await page.waitForTimeout(250);
      await auditDom(`ai-chat-min-${vw}`, '/shop', vw, vh);
      await page.locator('button:has-text("Ash & Treasures AI")').click();
      await page.waitForTimeout(250);
      await page.locator('button[aria-label="Close chat"]').click();
      await page.waitForTimeout(250);
      report.interactiveResults[`aiChatLifecycle_${vw}`] = true;
    }
  }

  // Also test QuickView modal on 768x1024 tablet
  await page.setViewportSize({ width: 768, height: 1024 });
  await gotoRoute('/shop');
  const qvTablet = page.locator('button[aria-label^="Quick view"]').first();
  if (await qvTablet.isVisible()) {
    await qvTablet.click();
    await page.waitForTimeout(300);
    const qvAudit = await auditDom('quickview-768', '/shop', 768, 1024);
    const addBagVisible = await page.locator('[role="dialog"] button:has-text("Add to Bag")').isVisible();
    report.interactiveResults.quickviewAddToBag_768 = addBagVisible && qvAudit.sw <= qvAudit.iw + 1;
    await page.locator('button[aria-label="Close quick view"]').click();
    await page.waitForTimeout(200);
  }

  // Ensure cart has an item, then test Promo Code + Checkout -> Order Confirmation
  await page.setViewportSize({ width: 375, height: 812 });
  await gotoRoute('/product/badakhshan-lapis-lazuli-bracelet');
  const pdpAdd = page.locator('button:has-text("Add to Cart"):visible').first();
  await pdpAdd.click();
  await page.waitForTimeout(300);
  const closeAfterSeed = page.locator('button[aria-label="Close shopping bag"]');
  if (await closeAfterSeed.isVisible()) {
    await closeAfterSeed.click();
    await page.waitForTimeout(200);
  }

  await gotoRoute('/checkout');
  await page.waitForSelector('#fullName', { timeout: 10000 });
  await page.locator('button:has-text("WELCOME10")').click();
  await page.waitForTimeout(300);
  await page.fill('#fullName', 'Ayesha Test');
  await page.fill('#phone', '03001234567');
  await page.fill('#address', 'House 12, Street 4, DHA');
  await page.fill('#city', 'Lahore');
  await page.locator('button[type="submit"]:has-text("Place Order")').click();
  await page.waitForTimeout(800);
  const confUrl = page.url();
  report.interactiveResults.checkoutOrderPlaced = confUrl.includes('/order-confirmation/');
  await auditDom('order-confirmation-375', '/order-confirmation', 375, 812);

  // Test Admin Login + Product Edit
  await gotoRoute('/admin');
  await page.fill('input[type="password"]', 'ash-treasures-admin-2026');
  await page.locator('button[type="submit"]:has-text("Sign In")').click();
  await page.waitForTimeout(700);
  const adminProductsTab = page.locator('button:has-text("Products & Inventory")');
  report.interactiveResults.adminLoggedIn = await adminProductsTab.isVisible();
  if (report.interactiveResults.adminLoggedIn) {
    await adminProductsTab.click();
    await page.waitForTimeout(300);
    await auditDom('admin-products-375', '/admin', 375, 812);
    await page.locator('button:has-text("Edit")').first().click();
    await page.waitForTimeout(300);
    await auditDom('admin-edit-product-375', '/admin', 375, 812);
  }

  // Capture required screenshots (Mobile 375x812, Tablet 768x1024, Desktop 1440x900)
  // Plus extra checks on 320x568 PDP and 1024x768 Home
  const SHOT_DIR = 'tmp_screenshots';
  const SHOT_VPS = [
    ['mobile', 375, 812],
    ['tablet', 768, 1024],
    ['desktop', 1440, 900],
  ];

  for (const [tag, vw, vh] of SHOT_VPS) {
    await page.setViewportSize({ width: vw, height: vh });

    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(350);
    const pHome = `${SHOT_DIR}/home_${tag}.png`;
    await page.screenshot({ path: pHome, fullPage: false });
    report.screenshots.push(pHome);

    const gemHeading = page.locator('h2:has-text("Explore by Natural Stone")');
    await gemHeading.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const pGem = `${SHOT_DIR}/gemstones_${tag}.png`;
    await page.screenshot({ path: pGem, fullPage: false });
    report.screenshots.push(pGem);

    await page.goto(BASE + '/product/badakhshan-lapis-lazuli-bracelet', { waitUntil: 'networkidle' });
    await page.waitForTimeout(350);
    const pPdp = `${SHOT_DIR}/pdp_${tag}.png`;
    await page.screenshot({ path: pPdp, fullPage: false });
    report.screenshots.push(pPdp);
  }

  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(BASE + '/product/badakhshan-lapis-lazuli-bracelet', { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOT_DIR}/pdp_320.png`, fullPage: false });
  report.screenshots.push(`${SHOT_DIR}/pdp_320.png`);

  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOT_DIR}/home_1024.png`, fullPage: false });
  report.screenshots.push(`${SHOT_DIR}/home_1024.png`);

  return JSON.stringify(report, null, 2);
}
