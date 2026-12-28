import { randomUUID } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { inquiries, inquiryNotes } from "../drizzle/schema";
import {
  buildSuggestedItinerary,
  calculateEstimate,
  inquirySchema,
  inquiryStatuses,
  isStaff,
} from "../shared/travel";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { getDb } from "./db";

type Database = NonNullable<Awaited<ReturnType<typeof getDb>>>;
const MAX_ROWS = 500;
const MAX_DATABASE_ID = 2_147_483_647;
// Non-numeric/non-finite/fractional IDs are malformed input. Integer IDs outside
// the database range, like missing rows, are deliberately reported as NOT_FOUND.
const idInput = z.object({ id: z.number().finite().int() });

const staffProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!isStaff(ctx.user)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Team access is required.",
    });
  }
  return next({ ctx });
});

function assertId(id: number) {
  if (id < 1 || id > MAX_DATABASE_ID) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Inquiry not found." });
  }
}

// Never forward driver errors or their causes: Drizzle errors can contain SQL
// parameters, including contact details and the complete inquiry snapshot.
async function databaseOperation<T>(
  operation: (db: Database) => Promise<T>
): Promise<T> {
  try {
    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "SERVICE_UNAVAILABLE",
        message: "Requests are temporarily unavailable. Please try again.",
      });
    }
    return await operation(db);
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Unable to complete this request. Please try again.",
    });
  }
}

function isDuplicateEntry(error: unknown) {
  let current = error;
  for (
    let depth = 0;
    depth < 5 && current && typeof current === "object";
    depth++
  ) {
    const candidate = current as {
      code?: unknown;
      errno?: unknown;
      cause?: unknown;
    };
    if (candidate.code === "ER_DUP_ENTRY" || candidate.errno === 1062)
      return true;
    current = candidate.cause;
  }
  return false;
}

async function findReceipt(db: Database, submissionId: string) {
  const [receipt] = await db
    .select({ id: inquiries.id, reference: inquiries.reference })
    .from(inquiries)
    .where(eq(inquiries.submissionId, submissionId))
    .limit(1);
  return receipt;
}

async function requireInquiry(db: Database, id: number) {
  const [record] = await db
    .select({ id: inquiries.id })
    .from(inquiries)
    .where(eq(inquiries.id, id))
    .limit(1);
  if (!record)
    throw new TRPCError({ code: "NOT_FOUND", message: "Inquiry not found." });
}

export const inquiriesRouter = router({
  create: publicProcedure.input(inquirySchema).mutation(({ input }) =>
    databaseOperation(async db => {
      const submissionId = input.submissionId.toLowerCase();
      const existing = await findReceipt(db, submissionId);
      if (existing) return existing;

      const config = {
        ...input.config,
        ...buildSuggestedItinerary(
          input.config.destinations,
          input.config.profile,
          input.config.seniors
        ),
      };
      const estimate = calculateEstimate(config);
      // The UNIQUE submissionId constraint settles simultaneous retries. A rare
      // reference collision is retried separately, without changing existing data.
      for (let attempt = 0; attempt < 3; attempt++) {
        const reference = `NANO-${randomUUID().replaceAll("-", "").slice(0, 20).toUpperCase()}`;
        try {
          const [inserted] = await db
            .insert(inquiries)
            .values({
              ...input,
              config,
              submissionId,
              reference,
              estimate,
              consentAt: new Date(),
            })
            .$returningId();
          if (!inserted) throw new Error("Missing insert result");
          return { reference, id: inserted.id };
        } catch (error) {
          if (!isDuplicateEntry(error)) throw error;
          const receipt = await findReceipt(db, submissionId);
          if (receipt) return receipt;
          if (attempt === 2) throw error;
        }
      }
      throw new Error("Unable to allocate reference");
    })
  ),

  list: staffProcedure.query(() =>
    databaseOperation(db =>
      db
        .select()
        .from(inquiries)
        .orderBy(desc(inquiries.createdAt), desc(inquiries.id))
        .limit(MAX_ROWS)
    )
  ),

  update: staffProcedure
    .input(idInput.extend({ status: z.enum(inquiryStatuses) }))
    .mutation(({ input }) => {
      assertId(input.id);
      return databaseOperation(async db => {
        await requireInquiry(db, input.id);
        await db
          .update(inquiries)
          .set({ status: input.status })
          .where(eq(inquiries.id, input.id));
        return { success: true } as const;
      });
    }),

  addNote: staffProcedure
    .input(idInput.extend({ text: z.string().trim().min(1).max(3000) }))
    .mutation(({ ctx, input }) => {
      assertId(input.id);
      return databaseOperation(async db => {
        await requireInquiry(db, input.id);
        const [inserted] = await db
          .insert(inquiryNotes)
          .values({
            inquiryId: input.id,
            authorId: ctx.user.id,
            authorName: ctx.user.name?.trim() || "Staff",
            text: input.text,
          })
          .$returningId();
        if (!inserted) throw new Error("Missing note insert result");
        return { id: inserted.id };
      });
    }),

  notes: staffProcedure.input(idInput).query(({ input }) => {
    assertId(input.id);
    return databaseOperation(async db => {
      await requireInquiry(db, input.id);
      return db
        .select()
        .from(inquiryNotes)
        .where(eq(inquiryNotes.inquiryId, input.id))
        .orderBy(desc(inquiryNotes.createdAt), desc(inquiryNotes.id))
        .limit(MAX_ROWS);
    });
  }),
});
