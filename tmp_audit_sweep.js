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
    viewportCount: VIEWPORTS.length,
    routesChecked: ROUTES.length,
    totalChecks: 0,
  };

  const gotoRoute = async (route) => {
    await page.goto(BASE + route, { waitUntil: 'load' });
    await page.waitForSelector('header, main', { timeout: 10000 }).catch(() => null);
    await page.waitForTimeout(140);
  };

  const auditDom = async (label, route, vw, vh) => {
    report.totalChecks += 1;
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
  };

  // Seed cart item
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoRoute('/product/badakhshan-lapis-lazuli-bracelet');
  await page.locator('button:has-text("Add to Cart"):visible').first().click();
  await page.waitForTimeout(250);
  const closeDrawer = page.locator('button[aria-label="Close shopping bag"]');
  if (await closeDrawer.isVisible()) {
    await closeDrawer.click();
  }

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

  // CSS Zoom 125% & 150%
  for (const [vw, vh] of [[375, 812], [1280, 800]]) {
    await page.setViewportSize({ width: vw, height: vh });
    for (const z of [1.25, 1.5]) {
      await gotoRoute('/');
      await page.evaluate((zoom) => { document.documentElement.style.zoom = String(zoom); }, z);
      await page.waitForTimeout(100);
      await auditDom(`zoom-${z}`, '/', vw, vh);
      await page.evaluate(() => { document.documentElement.style.zoom = ''; });
    }
  }

  return JSON.stringify(report, null, 2);
}
