import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { users, inquiries, inquiryNotes } from "../drizzle/schema";
import {
  calculateEstimate,
  defaultTrip,
  type InquiryInput,
} from "../shared/travel";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";

// Default pnpm test never writes to the managed DB. This suite is intentionally
// opt-in through manus-webdev-test, and independently requires a loopback DSN.
const isolated = process.env.MANUS_WEBDEV_TEST_ACTIVE === "1";
describe.skipIf(!isolated)("inquiries: isolated MySQL integration", () => {
  let db: NonNullable<Awaited<ReturnType<typeof getDb>>>;
  let staff: ReturnType<typeof appRouter.createCaller>;
  let guest: ReturnType<typeof appRouter.createCaller>;
  let receipt: { id: number; reference: string };
  const input: InquiryInput = {
    config: structuredClone(defaultTrip),
    name: "Isolated Family",
    country: "Singapore",
    email: "isolated-family@example.test",
    whatsapp: "+65 8123 4567",
    instagram: "guest.name",
    facebook: "https://www.facebook.com/guest.name",
    notes: "Tests only, never managed data.",
    consent: true,
    submissionId: randomUUID(),
  };
  const context = (user: TrpcContext["user"] = null): TrpcContext => ({
    user,
    req: { headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  });

  beforeAll(async () => {
    if (
      !isolated ||
      !process.env.MANUS_WEBDEV_TEST_META ||
      !process.env.DATABASE_URL
    ) {
      throw new Error(
        "Integration writes require manus-webdev-test isolation."
      );
    }
    const hostname = new URL(process.env.DATABASE_URL).hostname;
    if (!["127.0.0.1", "localhost", "[::1]"].includes(hostname)) {
      throw new Error(
        "Refusing integration writes outside a loopback database."
      );
    }
    const available = await getDb();
    if (!available) throw new Error("Isolated database unavailable.");
    db = available;
    const [{ id }] = await db
      .insert(users)
      .values({
        openId: `isolated-staff-${randomUUID()}`,
        name: "Isolated Staff",
        teamRole: "member",
      })
      .$returningId();
    const [identity] = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    staff = appRouter.createCaller(context(identity));
    guest = appRouter.createCaller(context());
  });
  afterAll(async () => {
    if (db) await db.$client.end();
  });

  it("replays the complete migration chain and persists an actual public inquiry", async () => {
    receipt = await guest.inquiries.create({
      ...input,
      estimate: { total: -100 },
    } as InquiryInput);
    expect(receipt).toEqual({
      id: expect.any(Number),
      reference: expect.stringMatching(/^NANO-[A-F0-9]{20}$/),
    });
    expect(Object.keys(receipt).sort()).toEqual(["id", "reference"]);
    const [record] = await db
      .select()
      .from(inquiries)
      .where(eq(inquiries.id, receipt.id))
      .limit(1);
    expect(record).toMatchObject({
      ...input,
      status: "new",
      reference: receipt.reference,
      estimate: calculateEstimate(input.config),
      consent: true,
      consentAt: expect.any(Date),
      createdAt: expect.any(Date),
      updatedAt: expect.any(Date),
    });
  });

  it("deduplicates simultaneous submissions and preserves the original snapshot on later retries", async () => {
    const concurrentInput = { ...input, submissionId: randomUUID() };
    const receipts = await Promise.all(
      Array.from({ length: 6 }, () => guest.inquiries.create(concurrentInput))
    );
    for (const result of receipts) expect(result).toEqual(receipts[0]);
    const persisted = await db
      .select()
      .from(inquiries)
      .where(eq(inquiries.submissionId, concurrentInput.submissionId));
    expect(persisted).toHaveLength(1);
    const retry = await guest.inquiries.create({
      ...concurrentInput,
      name: "Changed Guest",
      config: { ...input.config, days: 12 },
    });
    expect(retry).toEqual(receipts[0]);
    const [unchanged] = await db
      .select()
      .from(inquiries)
      .where(eq(inquiries.id, retry.id));
    expect(unchanged.name).toBe(input.name);
    expect(unchanged.config.days).toBe(input.config.days);
    expect(unchanged.estimate).toEqual(calculateEstimate(input.config));
  });

  it("returns complete staff records newest first and denies guests", async () => {
    const records = await staff.inquiries.list();
    expect(records.length).toBeGreaterThanOrEqual(2);
    expect(records[0].id).toBeGreaterThan(receipt.id);
    expect(records.find(record => record.id === receipt.id)).toMatchObject({
      name: input.name,
      country: input.country,
      email: input.email,
      whatsapp: input.whatsapp,
      instagram: input.instagram,
      facebook: input.facebook,
      notes: input.notes,
      config: input.config,
      estimate: calculateEstimate(input.config),
    });
    await expect(guest.inquiries.list()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it("persists staff status changes including repeated unchanged updates", async () => {
    await expect(
      staff.inquiries.update({ id: receipt.id, status: "quoted" })
    ).resolves.toEqual({ success: true });
    await expect(
      staff.inquiries.update({ id: receipt.id, status: "quoted" })
    ).resolves.toEqual({ success: true });
    const [record] = await db
      .select()
      .from(inquiries)
      .where(eq(inquiries.id, receipt.id));
    expect(record.status).toBe("quoted");
  });

  it("persists authenticated staff notes and returns them newest first", async () => {
    const first = await staff.inquiries.addNote({
      id: receipt.id,
      text: "  Contacted family  ",
    });
    const second = await staff.inquiries.addNote({
      id: receipt.id,
      text: "Awaiting travel dates",
    });
    const notes = await staff.inquiries.notes({ id: receipt.id });
    expect(notes.map(note => note.id)).toEqual([second.id, first.id]);
    expect(notes[0]).toMatchObject({
      authorName: "Isolated Staff",
      text: "Awaiting travel dates",
      createdAt: expect.any(Date),
    });
    expect(notes[1].text).toBe("Contacted family");
    const persisted = await db
      .select()
      .from(inquiryNotes)
      .where(eq(inquiryNotes.inquiryId, receipt.id));
    expect(persisted).toHaveLength(2);
  });

  it("rejects missing IDs and invalid public submissions without producing records or orphan notes", async () => {
    await expect(
      staff.inquiries.notes({ id: 2_147_483_647 })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      staff.inquiries.update({ id: 2_147_483_647, status: "new" })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      staff.inquiries.addNote({ id: 2_147_483_647, text: "Cannot be saved" })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    const rejectedId = randomUUID();
    await expect(
      guest.inquiries.create({
        ...input,
        consent: false,
        submissionId: rejectedId,
      } as unknown as InquiryInput)
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(
      await db
        .select()
        .from(inquiries)
        .where(eq(inquiries.submissionId, rejectedId))
    ).toHaveLength(0);
  });
});
