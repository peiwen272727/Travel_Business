import React from "react";
import { renderToString } from "react-dom/server";
import { Router } from "wouter";
import Home from "../client/src/pages/Home";
import {
  Destinations,
  Journeys,
  LongStays,
  About,
  Privacy,
  TravelNotes,
} from "../client/src/pages/Explore";

const pages: Record<
  string,
  { component: React.ComponentType; title: string; description: string }
> = {
  "/": {
    component: Home,
    title: "Sichuan, at your family’s pace | Nano Travel Planning",
    description:
      "Personal Sichuan travel planning for overseas families and longer stays. Discover pandas, mountain lakes and Chengdu, then build a sample budget with Nano.",
  },
  "/destinations": {
    component: Destinations,
    title: "Discover Sichuan | Nano Travel Planning",
    description:
      "Explore Chengdu pandas, Jiuzhaigou lakes, Qingcheng and Dujiangyan. Choose family-friendly travel ideas with clear pace and seasonal planning notes.",
  },
  "/journeys": {
    component: Journeys,
    title: "Personal Sichuan journeys | Nano Travel Planning",
    description:
      "Explore flexible Chengdu round trips for families, multiple generations and nature lovers, plus a 28-day slow-stay outline. No fixed packages or checkout.",
  },
  "/long-stays": {
    component: LongStays,
    title: "Long-stay living in Sichuan | Nano Travel Planning",
    description:
      "Plan a slower stay in Chengdu or Dujiangyan with a stable base, kitchen and accessibility preferences, optional outings and clear entry-permission reminders.",
  },
  "/about": {
    component: About,
    title: "About Nano | Nano Travel Planning",
    description:
      "Meet Nano Travel Planning: personal Sichuan journeys for overseas families and slower travellers, with English or Mandarin guiding and a conversation first.",
  },
  "/privacy": {
    component: Privacy,
    title: "Privacy & contact consent | Nano Travel Planning",
    description:
      "How Nano Travel Planning collects and uses travel enquiry information, protects team access and handles requests for correction or deletion.",
  },
  "/travel-notes": {
    component: TravelNotes,
    title: "Travel notes & sources | Nano Travel Planning",
    description:
      "Read the sources behind our Sichuan travel ideas, sample-budget assumptions, Chengdu airport planning and practical notes for families and longer stays.",
  },
};
const privatePages: Record<string, string> = {
  "/plan": "Plan your Sichuan trip | Nano Travel Planning",
  "/admin": "团队工作台 | Nano Travel Planning",
};
const cache = new Map<string, string>();
const escape = (v: string) =>
  v
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function decoratePage(
  pathname: string,
  template: string
): { html: string; status: number } {
  const page = pages[pathname];
  const privatePage = privatePages[pathname];
  const status = page || privatePage ? 200 : 404;
  const title =
    page?.title || privatePage || "Page not found | Nano Travel Planning";
  const description =
    page?.description ||
    "Personal Sichuan travel planning with Nano. Family holidays and slower stays, starting and ending in Chengdu.";
  const noindex = !page || pathname === "/privacy";
  let body = "";
  if (page) {
    body =
      cache.get(pathname) ??
      renderToString(
        <Router ssrPath={pathname}>
          <page.component />
        </Router>
      );
    cache.set(pathname, body);
  } else if (status === 404) {
    body =
      '<main style="padding:64px;font-family:Arial"><h1>Page not found</h1><p>This page has wandered a little too far.</p><a href="/">Return to Nano Travel Planning</a></main>';
  }
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(title)}</title>`)
    .replace(
      /<meta\s+name="description"[^>]*\/>/,
      `<meta name="description" content="${escape(description)}" />`
    );
  html = html
    .replace(
      "</head>",
      `<meta name="robots" content="${noindex ? "noindex, nofollow" : "index, follow"}" /><meta property="og:type" content="website" /><meta property="og:site_name" content="Nano Travel Planning" /><meta property="og:title" content="${escape(title)}" /><meta property="og:description" content="${escape(description)}" /><meta name="twitter:card" content="summary" /><meta name="twitter:title" content="${escape(title)}" /><meta name="twitter:description" content="${escape(description)}" /></head>`
    )
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  if (pathname === "/admin")
    html = html.replace('<html lang="en">', '<html lang="zh-CN">');
  return { html, status };
}
export const knownPagePaths = [
  ...Object.keys(pages),
  ...Object.keys(privatePages),
  "/404",
];
