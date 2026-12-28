import { describe, it, expect } from "vitest";
import { decoratePage } from "./seo";
const template =
  '<html lang="en"><head><title>Old</title><meta name="description" content="Old" /></head><body><div id="root"></div></body></html>';
describe("public page HTML and privacy", () => {
  it.each([
    "/",
    "/destinations",
    "/journeys",
    "/long-stays",
    "/about",
    "/travel-notes",
  ])("renders content-bearing HTML for %s", path => {
    const p = decoratePage(path, template);
    expect(p.status).toBe(200);
    expect(p.html).toContain("<h1>");
    expect(p.html).toContain("Nano Travel Planning");
    expect(p.html).toContain("og:description");
    expect(p.html).not.toContain('<div id="root"></div>');
    expect(p.html).not.toContain('rel="canonical"');
  });
  it("does not render customer data or index the team area", () => {
    const p = decoratePage("/admin", template);
    expect(p.status).toBe(200);
    expect(p.html).toContain('lang="zh-CN"');
    expect(p.html).toContain("noindex, nofollow");
    expect(p.html).toContain('<div id="root"></div>');
  });
  it("returns real 404 HTML for an unknown URL", () => {
    const p = decoratePage("/not-a-real-page", template);
    expect(p.status).toBe(404);
    expect(p.html).toContain("Page not found");
    expect(p.html).toContain("noindex, nofollow");
  });
});
