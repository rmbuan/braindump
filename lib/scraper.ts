import { DomUtils, parseDocument } from "htmlparser2";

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

  const doc = parseDocument(html);
  const byTag = (name: string) => DomUtils.getElementsByTagName(name, doc, true);

  // Extract all meta tags (the first one wins)
  const metadata: Record<string, string> = {};
  for (const meta of byTag("meta")) {
    const property = meta.attribs.property || meta.attribs.name;
    const content = meta.attribs.content;
    if (property && content && !(property in metadata)) metadata[property] = content;
  }

  const titleEl = byTag("title")[0];
  const title = metadata["og:title"] || (titleEl && DomUtils.textContent(titleEl)) || url;
  const description = metadata["description"] || metadata["og:description"] || "";
  const ogImageUrl = metadata["og:image"] || "";

  // Extract favicon
  const icon = byTag("link").find((l) => /^(shortcut )?icon$/i.test(l.attribs.rel ?? ""));
  let faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
  if (icon?.attribs.href && URL.canParse(icon.attribs.href, response.url || url)) {
    faviconUrl = new URL(icon.attribs.href, response.url || url).href;
  }

  // Extract the visible text
  const body = byTag("body")[0];
  const content = body ? DomUtils.innerText(body).replace(/\s+/g, " ").trim().slice(0, 10000) : "";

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
