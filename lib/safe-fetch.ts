import { lookup } from "node:dns";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { Agent, fetch } from "undici";

const MAX_REDIRECTS = 5;
const MAX_BYTES = 2_000_000;
const TIMEOUT_MS = 10_000;

const blockedV4 = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
] as const) blockedV4.addSubnet(net, bits);

// Public IPv6 addresses are all in 2000::/3. Inside it, skip the ranges that are for
// documentation or can carry an IPv4 address (Teredo, 6to4).
const publicV6 = new BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");
const blockedV6 = new BlockList();
for (const [net, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]] as const)
  blockedV6.addSubnet(net, bits, "ipv6");

/** True only for addresses on the public internet. */
export function isPublicAddress(ip: string): boolean {
  const family = isIP(ip);
  if (family === 4) return !blockedV4.check(ip);
  if (family === 6) return publicV6.check(ip, "ipv6") && !blockedV6.check(ip, "ipv6");
  return false;
}

export class BlockedAddressError extends Error {
  constructor() {
    super("That address is not on the public internet");
    this.name = "BlockedAddressError";
  }
}

/**
 * Fetch a web page that a user asked for, without letting them reach private networks.
 * The address is checked when connecting, so a name cannot pass the check and then resolve to
 * something else, and again for every redirect.
 */
export async function fetchPublicPage(
  input: string,
  isAllowed: (ip: string) => boolean = isPublicAddress
): Promise<{ url: string; html: string }> {
  const checkedLookup: LookupFunction = (hostname, options, callback) => {
    lookup(hostname, { ...options, all: true }, (err, addresses) => {
      if (err) return callback(err, "", 0);
      if (!addresses.length || !addresses.every((a) => isAllowed(a.address)))
        return callback(new BlockedAddressError(), "", 0);
      if (options.all) return callback(null, addresses);
      callback(null, addresses[0].address, addresses[0].family);
    });
  };
  const dispatcher = new Agent({ connect: { lookup: checkedLookup } });
  const signal = AbortSignal.timeout(TIMEOUT_MS);

  try {
    let url = new URL(input);
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new BlockedAddressError();
      // Plain IP addresses are never looked up, so check them here.
      const host = url.hostname.replace(/^\[|\]$/g, "");
      if (isIP(host) && !isAllowed(host)) throw new BlockedAddressError();

      const response = await fetch(url, {
        dispatcher,
        signal,
        redirect: "manual",
        headers: {
          "User-Agent": "Braindump/1.0 (https://braindump.app)",
          Accept: "text/html,application/xhtml+xml",
        },
      });

      const location = response.headers.get("location");
      if (response.status >= 300 && response.status < 400 && location) {
        await response.body?.cancel();
        url = new URL(location, url);
        continue;
      }
      if (!response.ok) throw new Error(`Failed to fetch URL: ${response.status}`);

      const chunks: Uint8Array[] = [];
      let size = 0;
      for await (const chunk of response.body ?? []) {
        chunks.push(chunk);
        size += chunk.byteLength;
        if (size >= MAX_BYTES) break;
      }
      return { url: url.href, html: Buffer.concat(chunks).subarray(0, MAX_BYTES).toString("utf8") };
    }
    throw new Error("Too many redirects");
  } finally {
    await dispatcher.destroy();
  }
}
