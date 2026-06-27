import { DOMParser } from "domhandler";
import { parse } from "htmlparser2";
import { stripTags } from "dompurify";

export interface LinkMetadata {
  title: string;
  description: string;
  faviconUrl: string;
  ogImageUrl: string;
  domain: string;
  content: string;
  metadata: Record<string, string>;
}

export async function fetchLinkMetadata(url: string): Promise<LinkMetadata> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Braindump/1.0 (https://braindump.app)",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch URL: ${response.status}`);
  }

  const html = await response.text();
  const domain = new URL(url).hostname.replace("www.", "");

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");

  // Extract title
  let title =
    doc.querySelector("meta[property='og:title']")?.getAttribute("content") ||
    doc.querySelector("title")?.textContent ||
    url;

  // Extract description
  let description =
    doc.querySelector("meta[name='description']")?.getAttribute("content") ||
    doc.querySelector("meta[property='og:description']")?.getAttribute("content") ||
    "";

  // Extract favicon
  let faviconUrl = "";
  const linkEl = doc.querySelector("link[rel='icon'], link[rel='shortcut icon']");
  if (linkEl) {
    let href = linkEl.getAttribute("href") || "";
    if (href.startsWith("//")) {
      href = "https:" + href;
    } else if (href.startsWith("/")) {
      href = `https://${domain}${href}`;
    }
    faviconUrl = href;
  } else {
    faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
  }

  // Extract OG image
  let ogImageUrl =
    doc.querySelector("meta[property='og:image']")?.getAttribute("content") || "";

  // Extract all meta tags
  const metadata: Record<string, string> = {};
  doc.querySelectorAll("meta").forEach((meta) => {
    const property = meta.getAttribute("property") || meta.getAttribute("name");
    const content = meta.getAttribute("content");
    if (property && content) {
      metadata[property] = content;
    }
  });

  // Extract text content
  const body = doc.querySelector("body");
  let content = "";
  if (body) {
    content = body.textContent?.replace(/\s+/g, " ").trim().slice(0, 10000) || "";
  }

  return {
    title: title.trim(),
    description: description.trim(),
    faviconUrl,
    ogImageUrl,
    domain,
    content,
    metadata,
  };
}
