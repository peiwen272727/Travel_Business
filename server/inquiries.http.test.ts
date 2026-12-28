import { describe, it, expect } from "vitest";
import { createTRPCProxyClient, httpBatchLink } from "@trpc/client";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import superjson from "superjson";
import type { AppRouter } from "./routers";
import { defaultTrip } from "../shared/travel";
const isolated =
  process.env.MANUS_WEBDEV_TEST_ACTIVE === "1" &&
  !!process.env.MANUS_WEBDEV_TEST_BASE_URL;
const suite = isolated ? describe : describe.skip;
function client(role?: "ADMIN" | "USER") {
  const token = role
    ? readFileSync(process.env[`MANUS_E2E_${role}_TOKEN_FILE`]!, "utf-8").trim()
    : null;
  return createTRPCProxyClient<AppRouter>({
    links: [
      httpBatchLink({
        url: `${process.env.MANUS_WEBDEV_TEST_BASE_URL}/api/trpc`,
        transformer: superjson,
        headers: () => (token ? { Authorization: `Bearer ${token}` } : {}),
      }),
    ],
  });
}
suite("isolated full-stack HTTP travel enquiries", () => {
  it("saves a public request, preserves retry identity and supports a private staff follow-up", async () => {
    const publicClient = client();
    const admin = client("ADMIN");
    const ordinary = client("USER");
    const input = {
      config: {
        ...defaultTrip,
        destinations: ["Leshan", "Jiuzhaigou"] as ("Leshan" | "Jiuzhaigou")[],
        recommendedDays: 1,
        itinerary: [
          {
            id: "Leshan" as const,
            title: "Untrusted client itinerary",
            startDay: 1,
            days: 1,
            summary: "This should be replaced by the server.",
          },
        ],
      },
      name: "Isolated HTTP Family",
      country: "Singapore",
      email: "isolated@example.test",
      whatsapp: "+65 87098891",
      instagram: "",
      facebook: "",
      notes: "Ephemeral test only.",
      consent: true as const,
      submissionId: randomUUID(),
    };
    const receipt = await publicClient.inquiries.create.mutate(input);
    expect(receipt.reference).toMatch(/^NANO-/);
    expect(Object.keys(receipt).sort()).toEqual(["id", "reference"]);
    expect(await publicClient.inquiries.create.mutate(input)).toEqual(receipt);
    await expect(publicClient.inquiries.list.query()).rejects.toMatchObject({
      data: { code: "UNAUTHORIZED" },
    });
    await expect(ordinary.inquiries.list.query()).rejects.toMatchObject({
      data: { code: "FORBIDDEN" },
    });
    const records = await admin.inquiries.list.query();
    const saved = records.find(o => o.id === receipt.id);
    expect(saved?.name).toBe(input.name);
    expect(saved?.estimate.total).toBe(640);
    expect(saved?.estimate.sample).toBe(true);
    expect(saved?.config.destinations).toEqual(["Leshan", "Jiuzhaigou"]);
    expect(saved?.config.recommendedDays).toBe(8);
    expect(saved?.config.itinerary.map(stop => stop.id)).toEqual([
      "arrival",
      "Jiuzhaigou",
      "Leshan",
      "departure",
    ]);
    expect(saved?.config.itinerary[0].title).toBe("Arrive in Chengdu");
    await admin.inquiries.update.mutate({
      id: receipt.id,
      status: "contacted",
    });
    await admin.inquiries.addNote.mutate({
      id: receipt.id,
      text: "Follow-up saved through HTTP.",
    });
    expect(
      (await admin.inquiries.list.query()).find(o => o.id === receipt.id)
        ?.status
    ).toBe("contacted");
    expect(
      (await admin.inquiries.notes.query({ id: receipt.id }))[0]?.text
    ).toBe("Follow-up saved through HTTP.");
    const home = await fetch(`${process.env.MANUS_WEBDEV_TEST_BASE_URL}/`);
    expect(home.status).toBe(200);
    expect(await home.text()).toContain("Sichuan, at your");
    const unknown = await fetch(
      `${process.env.MANUS_WEBDEV_TEST_BASE_URL}/a-missing-route`
    );
    expect(unknown.status).toBe(404);
  }, 30000);
});
