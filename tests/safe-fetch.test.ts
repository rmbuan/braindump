/** @jest-environment node */
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fetchPublicPage, isPublicAddress } from "@/lib/safe-fetch";

let server: Server;
let port = 0;
let hits: string[] = [];

beforeAll(async () => {
  server = createServer((req, res) => {
    hits.push(req.url!);
    if (req.url === "/to-private") return res.writeHead(302, { location: `http://127.0.0.2:${port}/secret` }).end();
    if (req.url === "/to-name") return res.writeHead(302, { location: `http://localhost:${port}/secret` }).end();
    if (req.url === "/to-file") return res.writeHead(302, { location: "file:///etc/passwd" }).end();
    if (req.url === "/loop") return res.writeHead(302, { location: "/loop" }).end();
    if (req.url === "/big") return res.end("x".repeat(3_000_000));
    res.end("<title>Hi</title>");
  });
  await new Promise<void>((r) => server.listen(0, "0.0.0.0", r));
  port = (server.address() as AddressInfo).port;
});
afterAll(() => new Promise((r) => server.close(r)));
beforeEach(() => { hits = []; });

const blocked = { name: "BlockedAddressError" };

it("tells public addresses from private ones", () => {
  for (const ip of ["8.8.8.8", "1.1.1.1", "172.32.0.1", "2606:4700:4700::1111"]) expect([ip, isPublicAddress(ip)]).toEqual([ip, true]);
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255",
    "::1", "::", "fe80::1", "fd00::1", "ff02::1", "::ffff:127.0.0.1", "::ffff:8.8.8.8", "64:ff9b::7f00:1", "2002:7f00:1::", "2001:db8::1", "localhost", ""])
    expect([ip, isPublicAddress(ip)]).toEqual([ip, false]);
});

it("never connects to a private address, however it is written", async () => {
  for (const host of ["127.0.0.1", "localhost", "2130706433", "0x7f.1", "[::1]", "[::ffff:127.0.0.1]", "0.0.0.0"]) {
    const error: any = await fetchPublicPage(`http://${host}:${port}/`).catch((e) => e);
    expect([host, (error.cause ?? error).name]).toEqual([host, "BlockedAddressError"]);
  }
  await expect(fetchPublicPage("file:///etc/passwd")).rejects.toMatchObject(blocked);
  expect(hits).toEqual([]);
});

// These treat 127.0.0.1 as the public site and everything else as private.
const onlyFirst = (ip: string) => ip === "127.0.0.1";

it("checks every redirect", async () => {
  await expect(fetchPublicPage(`http://127.0.0.1:${port}/to-private`, onlyFirst)).rejects.toMatchObject(blocked);
  await expect(fetchPublicPage(`http://127.0.0.1:${port}/to-file`, onlyFirst)).rejects.toMatchObject(blocked);
  let checks = 0;
  const error: any = await fetchPublicPage(`http://127.0.0.1:${port}/to-name`, () => ++checks === 1).catch((e) => e);
  expect((error.cause ?? error).name).toBe("BlockedAddressError");
  expect(hits).not.toContain("/secret");
  await expect(fetchPublicPage(`http://127.0.0.1:${port}/loop`, onlyFirst)).rejects.toThrow("Too many redirects");
});

it("reads allowed pages, up to a size limit", async () => {
  expect((await fetchPublicPage(`http://127.0.0.1:${port}/`, onlyFirst)).html).toBe("<title>Hi</title>");
  expect((await fetchPublicPage(`http://127.0.0.1:${port}/big`, onlyFirst)).html).toHaveLength(2_000_000);
});
