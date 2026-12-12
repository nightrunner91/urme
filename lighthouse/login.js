/**
 * Signs the demo user in before Lighthouse audits `/profile`.
 * LHCI reuses one browser, so the cookie survives the profile runs.
 */
module.exports = async function login(browser, context) {
  if (!context.url.includes("/profile")) {
    return;
  }

  const page = await browser.newPage();

  try {
    const loginUrl = new URL("/login", context.url).href;
    await page.goto(loginUrl);

    if (new URL(page.url()).pathname === "/profile") {
      return;
    }

    await page.type("#email", process.env.DEMO_EMAIL ?? "demo@urme.md");
    await page.type("#password", process.env.DEMO_PASSWORD ?? "urme-demo-2026");
    await page.click('button[form="login-form"]');
    await page.waitForFunction(
      () => window.location.pathname === "/profile",
      { timeout: 15_000 },
    );
  } finally {
    await page.close();
  }
};
