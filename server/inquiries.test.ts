import { beforeEach, describe, expect, it, vi } from "vitest";
import { MySqlDialect } from "drizzle-orm/mysql-core";
import { randomUUID } from "node:crypto";
import {
  defaultTrip,
  calculateEstimate,
  type InquiryInput,
} from "../shared/travel";
import { inquiries, inquiryNotes } from "../drizzle/schema";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Only the external persistence boundary is mocked. All calls run through the
// actual appRouter, its input parsers, authentication and staff middleware.
const persistence = vi.hoisted(() => ({ getDb: vi.fn() }));
vi.mock("./db", () => ({ getDb: persistence.getDb }));

function context(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}
function user(
  role = "user",
  teamRole: string | null = null
): NonNullable<TrpcContext["user"]> {
  return {
    id: 1,
    openId: "staff-test",
    name: "Team Member",
    email: "staff@example.test",
    loginMethod: "manus",
    role: role as "user" | "admin",
    teamRole,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
}
function validInput(): InquiryInput {
  return {
    config: structuredClone(defaultTrip),
    name: "Family Guest",
    country: "Singapore",
    email: "guest@example.test",
    whatsapp: "",
    instagram: "",
    facebook: "",
    notes: "A relaxed pace, please.",
    consent: true,
    submissionId: randomUUID(),
  };
}
function mockDb() {
  const limit = vi.fn().mockResolvedValue([]);
  const query: Record<string, any> = {};
  for (const method of ["from", "where", "orderBy"])
    query[method] = vi.fn(() => query);
  query.limit = limit;
  const returningId = vi.fn().mockResolvedValue([{ id: 7 }]);
  const values = vi.fn(() => ({ $returningId: returningId }));
  const updateWhere = vi.fn().mockResolvedValue([{ affectedRows: 1 }]);
  const set = vi.fn(() => ({ where: updateWhere }));
  const db = {
    select: vi.fn((_selection?: Record<string, unknown>) => query),
    insert: vi.fn((_table: unknown) => ({ values })),
    update: vi.fn((_table: unknown) => ({ set })),
  };
  persistence.getDb.mockResolvedValue(db);
  return { db, query, limit, returningId, values, updateWhere, set };
}
let store: ReturnType<typeof mockDb>;
beforeEach(() => {
  vi.clearAllMocks();
  store = mockDb();
});
const caller = (identity: TrpcContext["user"] = null) =>
  appRouter.createCaller(context(identity));

const privateCalls = [
  (c: ReturnType<typeof caller>) => c.inquiries.list(),
  (c: ReturnType<typeof caller>) =>
    c.inquiries.update({ id: 7, status: "contacted" }),
  (c: ReturnType<typeof caller>) =>
    c.inquiries.addNote({ id: 7, text: "Called guest" }),
  (c: ReturnType<typeof caller>) => c.inquiries.notes({ id: 7 }),
];

describe("inquiries: actual router permissions", () => {
  it.each(privateCalls.map((call, index) => ({ call, index })))(
    "rejects every anonymous private procedure ($index) before accessing DB",
    async ({ call }) => {
      await expect(call(caller())).rejects.toMatchObject({
        code: "UNAUTHORIZED",
      });
      expect(persistence.getDb).not.toHaveBeenCalled();
    }
  );
  it.each([null, "guest", "viewer", "OWNER"])(
    "denies non-staff team role %s on all private procedures",
    async teamRole => {
      for (const call of privateCalls)
        await expect(
          call(caller(user("user", teamRole)))
        ).rejects.toMatchObject({ code: "FORBIDDEN" });
      expect(persistence.getDb).not.toHaveBeenCalled();
    }
  );
  it.each([
    ["admin", null],
    ["user", "owner"],
    ["user", "admin"],
    ["user", "member"],
  ])(
    "allows verified site/team staff %s/%s on every private procedure",
    async (role, teamRole) => {
      const staff = caller(user(role!, teamRole));
      await expect(staff.inquiries.list()).resolves.toEqual([]);
      for (const call of privateCalls.slice(1)) {
        store.limit.mockResolvedValueOnce([{ id: 7 }]);
        await expect(call(staff)).resolves.toBeDefined();
      }
    }
  );
  it("does not grant permission for preview headers or frontend role claims", async () => {
    const ctx = context(user());
    ctx.req.headers = {
      "x-preview-role": "admin",
      "x-team-role": "owner",
      "x-forwarded-for": "127.0.0.1",
    };
    await expect(
      appRouter.createCaller(ctx).inquiries.list()
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(persistence.getDb).not.toHaveBeenCalled();
  });
});

describe("inquiries.create", () => {
  it("persists validated configuration and server-calculated estimate, returning only a receipt", async () => {
    const input = validInput();
    input.name = "  Family Guest  ";
    const result = await caller().inquiries.create({
      ...input,
      estimate: { total: 1 },
      reference: "FORGED",
    } as InquiryInput);
    expect(result).toEqual({
      id: 7,
      reference: expect.stringMatching(/^NANO-[A-F0-9]{20}$/),
    });
    expect(Object.keys(result).sort()).toEqual(["id", "reference"]);
    expect(store.db.insert).toHaveBeenCalledWith(inquiries);
    expect(store.values).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Family Guest",
        config: input.config,
        estimate: calculateEstimate(input.config),
        consent: true,
        consentAt: expect.any(Date),
        submissionId: input.submissionId,
      })
    );
  });
  it("accepts WhatsApp-only contact without requiring extra public fields", async () => {
    await expect(
      caller().inquiries.create({
        ...validInput(),
        email: "",
        whatsapp: "+65 8123 4567",
      })
    ).resolves.toHaveProperty("reference");
  });
  it("returns the original receipt for a retry without overwriting data", async () => {
    const receipt = { id: 8, reference: "NANO-EXISTING" };
    store.limit.mockResolvedValueOnce([receipt]);
    await expect(caller().inquiries.create(validInput())).resolves.toEqual(
      receipt
    );
    expect(store.db.insert).not.toHaveBeenCalled();
    expect(Object.keys(store.db.select.mock.calls[0][0]!).sort()).toEqual([
      "id",
      "reference",
    ]);
  });
  it("resolves simultaneous retry UNIQUE conflicts to the original receipt", async () => {
    const receipt = { id: 9, reference: "NANO-WINNER" };
    store.limit.mockResolvedValueOnce([]).mockResolvedValueOnce([receipt]);
    store.returningId.mockRejectedValueOnce({
      cause: { code: "ER_DUP_ENTRY", errno: 1062 },
    });
    await expect(caller().inquiries.create(validInput())).resolves.toEqual(
      receipt
    );
    expect(store.db.insert).toHaveBeenCalledTimes(1);
  });
  it("retries a reference collision without modifying an existing inquiry", async () => {
    store.returningId.mockRejectedValueOnce({ errno: 1062 });
    await expect(
      caller().inquiries.create(validInput())
    ).resolves.toHaveProperty("id", 7);
    expect(store.db.insert).toHaveBeenCalledTimes(2);
    expect(store.db.update).not.toHaveBeenCalled();
  });
  it("bounds repeated duplicate collisions and reports a generic error", async () => {
    store.returningId.mockRejectedValue({
      errno: 1062,
      message: "secret@example.test",
    });
    await expect(caller().inquiries.create(validInput())).rejects.toMatchObject(
      { code: "INTERNAL_SERVER_ERROR" }
    );
    expect(store.db.insert).toHaveBeenCalledTimes(3);
  });
  it.each([
    { consent: false },
    { submissionId: "not-a-uuid" },
    { email: "", whatsapp: "" },
    { name: "x" },
    { facebook: "https://facebook.com.evil.test/profile" },
    { instagram: "https://instagram.com/user" },
    { notes: "x".repeat(3001) },
  ])("rejects invalid public input %j before DB access", async patch => {
    await expect(
      caller().inquiries.create({ ...validInput(), ...patch } as InquiryInput)
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(persistence.getDb).not.toHaveBeenCalled();
  });
  it.each([
    { days: 46 },
    { days: Number.POSITIVE_INFINITY },
    { adults: 20, children: 1 },
    { seniors: 3 },
    { childAges: [] },
    { guideDays: 8 },
    { transportDays: 8 },
    { services: ["guide"], guideDays: 0 },
    { services: ["airport", "airport"] },
    { startDate: "2026-02-30" },
  ])("rejects invalid trip configuration %j", async patch => {
    const input = validInput();
    await expect(
      caller().inquiries.create({
        ...input,
        config: { ...input.config, ...patch },
      } as InquiryInput)
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(persistence.getDb).not.toHaveBeenCalled();
  });
});

describe("staff inquiry operations", () => {
  it("lists full records, bounded and deterministically newest first, with no input", async () => {
    const records = [
      {
        id: 7,
        reference: "NANO-1",
        ...validInput(),
        status: "new",
        estimate: calculateEstimate(defaultTrip),
        createdAt: new Date(),
      },
    ];
    store.limit.mockResolvedValueOnce(records);
    await expect(caller(user("admin")).inquiries.list()).resolves.toEqual(
      records
    );
    expect(store.limit).toHaveBeenCalledWith(500);
    const order = store.query.orderBy.mock.calls[0];
    const dialect = new MySqlDialect();
    expect(order.map((sql: any) => dialect.sqlToQuery(sql).sql)).toEqual([
      "`inquiries`.`createdAt` desc",
      "`inquiries`.`id` desc",
    ]);
  });
  it("updates status including an unchanged status after confirming existence", async () => {
    store.limit.mockResolvedValueOnce([{ id: 7 }]);
    store.updateWhere.mockResolvedValueOnce([{ affectedRows: 0 }]);
    await expect(
      caller(user("admin")).inquiries.update({ id: 7, status: "new" })
    ).resolves.toEqual({ success: true });
    expect(store.set).toHaveBeenCalledWith({ status: "new" });
  });
  it("persists a trimmed note with the authenticated author, not client-supplied identity", async () => {
    store.limit.mockResolvedValueOnce([{ id: 7 }]);
    await expect(
      caller(user("user", "member")).inquiries.addNote({
        id: 7,
        text: "  Follow up  ",
        authorName: "Forged",
      } as any)
    ).resolves.toEqual({ id: 7 });
    expect(store.db.insert).toHaveBeenCalledWith(inquiryNotes);
    expect(store.values).toHaveBeenCalledWith({
      inquiryId: 7,
      authorId: 1,
      authorName: "Team Member",
      text: "Follow up",
    });
  });
  it("returns bounded notes newest first, scoped to an existing inquiry", async () => {
    const notes = [
      {
        id: 2,
        authorName: "Team Member",
        text: "Follow up",
        createdAt: new Date(),
      },
    ];
    store.limit.mockResolvedValueOnce([{ id: 7 }]).mockResolvedValueOnce(notes);
    await expect(
      caller(user("admin")).inquiries.notes({ id: 7 })
    ).resolves.toEqual(notes);
    expect(store.limit).toHaveBeenLastCalledWith(500);
    const dialect = new MySqlDialect();
    const filter = dialect.sqlToQuery(store.query.where.mock.calls[1][0]);
    expect(filter.params).toEqual([7]);
    expect(
      store.query.orderBy.mock.calls[0].map(
        (sql: any) => dialect.sqlToQuery(sql).sql
      )
    ).toEqual(["`inquiryNotes`.`createdAt` desc", "`inquiryNotes`.`id` desc"]);
  });
  it("reports NOT_FOUND for missing inquiry IDs on all id-based procedures", async () => {
    for (const call of privateCalls.slice(1))
      await expect(call(caller(user("admin")))).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
    expect(store.db.insert).not.toHaveBeenCalled();
    expect(store.db.update).not.toHaveBeenCalled();
  });
  it.each([0, -1, 2_147_483_648, Number.MAX_SAFE_INTEGER])(
    "reports NOT_FOUND without DB access for out-of-range integer ID %s",
    async id => {
      const staff = caller(user("admin"));
      for (const operation of [
        staff.inquiries.update({ id, status: "new" }),
        staff.inquiries.addNote({ id, text: "Note" }),
        staff.inquiries.notes({ id }),
      ]) {
        await expect(operation).rejects.toMatchObject({ code: "NOT_FOUND" });
      }
      expect(persistence.getDb).not.toHaveBeenCalled();
    }
  );
  it.each([NaN, Infinity, 1.5])("rejects malformed numeric ID %s", async id => {
    await expect(
      caller(user("admin")).inquiries.notes({ id })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
  it("rejects unknown statuses and blank/oversized notes", async () => {
    const staff = caller(user("admin"));
    await expect(
      staff.inquiries.update({ id: 7, status: "invalid" as any })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    for (const text of ["   ", "x".repeat(3001)])
      await expect(
        staff.inquiries.addNote({ id: 7, text })
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(persistence.getDb).not.toHaveBeenCalled();
  });
});

describe("safe persistence failures", () => {
  it("fails explicitly when DB is unavailable, without pretending a submission succeeded", async () => {
    persistence.getDb.mockResolvedValue(null);
    await expect(caller().inquiries.create(validInput())).rejects.toMatchObject(
      { code: "SERVICE_UNAVAILABLE" }
    );
    for (const call of privateCalls)
      await expect(call(caller(user("admin")))).rejects.toMatchObject({
        code: "SERVICE_UNAVAILABLE",
      });
  });
  it.each(["getDb", "select", "insert", "update"])(
    "sanitizes %s errors and removes SQL params and raw causes",
    async stage => {
      const secret = "private-guest@example.test";
      const error = Object.assign(new Error(`SQL params: ${secret}`), {
        params: [secret],
        cause: { code: "ER_BAD_FIELD_ERROR" },
      });
      let request: Promise<unknown>;
      if (stage === "getDb") {
        persistence.getDb.mockRejectedValueOnce(error);
        request = caller().inquiries.create(validInput());
      } else if (stage === "select") {
        store.limit.mockRejectedValueOnce(error);
        request = caller(user("admin")).inquiries.list();
      } else if (stage === "insert") {
        store.returningId.mockRejectedValueOnce(error);
        request = caller().inquiries.create(validInput());
      } else {
        store.limit.mockResolvedValueOnce([{ id: 7 }]);
        store.updateWhere.mockRejectedValueOnce(error);
        request = caller(user("admin")).inquiries.update({
          id: 7,
          status: "new",
        });
      }
      const failure = (await request.catch(e => e)) as {
        code: string;
        cause?: unknown;
        message: string;
        stack?: string;
      };
      expect(failure.code).toBe("INTERNAL_SERVER_ERROR");
      expect(failure.cause).toBeUndefined();
      expect(
        `${failure.message} ${failure.stack} ${JSON.stringify(failure)}`
      ).not.toContain(secret);
    }
  );
});
