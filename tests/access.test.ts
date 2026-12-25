/** @jest-environment node */
const mockCalls: string[] = [];
const mockOwned = { links: 0, collection: false };

jest.mock("@/lib/auth", () => ({ auth: async () => null }));
jest.mock("@/lib/scraper", () => ({ fetchLinkMetadata: async () => ({}) }));
jest.mock("@/lib/db", () => {
  const model = (name: string) =>
    new Proxy({}, {
      get: (_t, method) => async () => {
        mockCalls.push(`${name}.${String(method)}`);
        if (method === "count") return mockOwned.links;
        if (name === "collection" && method === "findFirst") return mockOwned.collection ? { id: A } : null;
        return { id: A };
      },
    });
  return { __esModule: true, default: new Proxy({}, { get: (_t, name) => model(String(name)) }) };
});

import { appRouter } from "@/lib/trpc";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const as = (id: string | null) =>
  appRouter.createCaller({ session: id ? { user: { id }, expires: "" } : null });

beforeEach(() => {
  mockCalls.length = 0;
  mockOwned.links = 0;
  mockOwned.collection = false;
});

describe("access rules", () => {
  it("refuses every operation without a login", async () => {
    const names = Object.keys(appRouter._def.procedures);
    expect(names.length).toBeGreaterThan(10);
    for (const name of names) {
      const [group, op] = name.split(".");
      const call = (as(null) as any)[group][op];
      await expect(call(undefined)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    }
    expect(mockCalls).toEqual([]);
  });

  it("does not attach anything to someone else's items", async () => {
    const api = as("me");
    const notFound = { code: "NOT_FOUND" };
    await expect(api.links.addTag({ linkId: A, tagName: "x" })).rejects.toMatchObject(notFound);
    mockOwned.links = 1; // only one of the two links is mine
    await expect(api.links.addBacklink({ fromLinkId: A, toLinkId: B })).rejects.toMatchObject(notFound);
    await expect(api.collections.addLink({ collectionId: A, linkId: B })).rejects.toMatchObject(notFound);
    mockOwned.collection = true;
    mockOwned.links = 0;
    await expect(api.collections.addLink({ collectionId: A, linkId: B })).rejects.toMatchObject(notFound);
    expect(mockCalls.filter((c) => /create|upsert/.test(c))).toEqual([]);
  });

  it("lets owners attach their own items", async () => {
    const api = as("me");
    mockOwned.links = 1;
    mockOwned.collection = true;
    await api.links.addTag({ linkId: A, tagName: "x" });
    await api.collections.addLink({ collectionId: A, linkId: B });
    mockOwned.links = 2;
    await api.links.addBacklink({ fromLinkId: A, toLinkId: B });
    expect(mockCalls).toEqual(expect.arrayContaining(["linkTag.create", "collectionLink.create", "backlink.create"]));
  });
});
