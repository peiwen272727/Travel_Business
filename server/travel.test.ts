import { describe, it, expect } from "vitest";
import {
  calculateEstimate,
  buildSuggestedItinerary,
  defaultTrip,
  SERVICE_IDS,
  calculateGroupPriceReferences,
  tripSchema,
  inquirySchema,
  isStaff,
  whatsappLink,
  instagramLink,
  safeFacebook,
} from "../shared/travel";
const contact = {
  name: "A Family",
  country: "Singapore",
  email: "hello@example.com",
  whatsapp: "",
  instagram: "",
  facebook: "",
  notes: "",
  consent: true,
  submissionId: "c7b122c5-0d22-41a5-ae36-cd222a97a2d1",
  config: defaultTrip,
};
describe("illustrative trip budgeting", () => {
  it("prices only selected services, with a clearly sample snapshot", () => {
    const e = calculateEstimate(defaultTrip);
    expect(e.total).toBe(640);
    expect(e.lines.map(l => l.id)).toEqual(["airport", "planning", "stay"]);
    expect(e.sample).toBe(true);
    expect(e.currency).toBe("USD");
    expect(e.low).toBe(512);
    expect(e.high).toBe(768);
  });
  it("all services use people, actual guide/transport days and room nights", () => {
    const e = calculateEstimate({ ...defaultTrip, services: [...SERVICE_IDS] });
    expect(e.total).toBe(2167);
    expect(e.lines.find(l => l.id === "meals")?.quantity).toBe(21);
    expect(e.lines.find(l => l.id === "guide")?.quantity).toBe(3);
    expect(e.lines.find(l => l.id === "stay")?.quantity).toBe(6);
  });
  it("a long stay does not charge daily guides or vehicles unless selected", () => {
    const e = calculateEstimate({
      ...defaultTrip,
      profile: "longstay",
      days: 28,
      adults: 2,
      children: 0,
      childAges: [],
      accommodation: "apartment",
    });
    expect(e.total).toBe(1290);
    expect(e.lines.some(l => l.id === "guide" || l.id === "transport")).toBe(
      false
    );
  });
  it("a one-day itinerary has no overnight room charge", () => {
    const e = calculateEstimate({
      ...defaultTrip,
      days: 1,
      guideDays: 1,
      transportDays: 1,
    });
    expect(e.lines.find(l => l.id === "stay")?.amount).toBe(0);
  });
  it("larger groups use multiple conservative vehicle allowances", () => {
    const e = calculateEstimate({
      ...defaultTrip,
      adults: 20,
      children: 0,
      childAges: [],
      services: ["airport", "transport"],
    });
    expect(e.lines.find(l => l.id === "airport")?.quantity).toBe(8);
    expect(e.lines.find(l => l.id === "transport")?.quantity).toBe(12);
  });
});
describe("party-size reference pricing", () => {
  it("compares common group sizes with room and service assumptions", () => {
    const prices = calculateGroupPriceReferences(defaultTrip);
    expect(prices.map(option => option.travellers)).toEqual([2, 4, 6, 10, 20]);
    expect(prices.map(option => option.estimate.total)).toEqual([
      640,
      1120,
      1600,
      2650,
      5230,
    ]);
    expect(
      prices.map(option =>
        option.estimate.lines.find(line => line.id === "stay")?.quantity
      )
    ).toEqual([6, 12, 18, 30, 60]);
    const planningOnly = calculateGroupPriceReferences({
      ...defaultTrip,
      services: ["planning"],
    });
    expect(planningOnly.every(option => option.estimate.total === 70)).toBe(true);
  });
});
describe("attraction-driven itinerary suggestions", () => {
  it("connects selected stops in a stable Chengdu round-trip order", () => {
    const plan = buildSuggestedItinerary(
      ["Leshan", "Jiuzhaigou", "Chengdu"],
      "family"
    );
    expect(plan.itinerary.map(stop => stop.id)).toEqual([
      "arrival",
      "Chengdu",
      "Jiuzhaigou",
      "Leshan",
      "departure",
    ]);
    expect(plan.recommendedDays).toBe(9);
    expect(plan.itinerary.reduce((days, stop) => days + stop.days, 0)).toBe(
      plan.recommendedDays
    );
    expect(plan.itinerary[0].startDay).toBe(1);
    expect(plan.itinerary.at(-1)?.title).toContain("Chengdu airport");
  });
  it("recommends the default family selections with realistic individual durations", () => {
    const plan = buildSuggestedItinerary(
      defaultTrip.destinations,
      "family"
    );
    expect(plan.recommendedDays).toBe(6);
    expect(
      plan.itinerary.map(stop => [stop.id, stop.days])
    ).toEqual([
      ["arrival", 1],
      ["Chengdu", 1],
      ["Panda Base", 1],
      ["Qingcheng & Dujiangyan", 2],
      ["departure", 1],
    ]);
  });
  it("includes arrival and departure even before a visitor picks a place", () => {
    const plan = buildSuggestedItinerary([], "family");
    expect(plan.recommendedDays).toBe(2);
    expect(plan.itinerary.map(stop => stop.id)).toEqual([
      "arrival",
      "departure",
    ]);
  });
  it("adds a recovery day for a senior traveller on an active scenic route", () => {
    const plan = buildSuggestedItinerary(
      ["Qingcheng & Dujiangyan"],
      "multigeneration",
      1
    );
    expect(plan.recommendedDays).toBe(5);
    expect(plan.itinerary.map(stop => stop.id)).toContain("recovery");
  });
  it("pads a long-stay plan with flexible base days up to 28 days", () => {
    const plan = buildSuggestedItinerary(["Panda Base"], "longstay");
    expect(plan.recommendedDays).toBe(28);
    expect(plan.itinerary.find(stop => stop.id === "flexible")?.days).toBe(25);
    expect(plan.itinerary.reduce((days, stop) => days + stop.days, 0)).toBe(28);
  });
});
describe("planning input and contact boundaries", () => {
  it("requires an actual service and respects group limits", () => {
    expect(tripSchema.safeParse({ ...defaultTrip, services: [] }).success).toBe(
      false
    );
    expect(tripSchema.safeParse({ ...defaultTrip, adults: 20 }).success).toBe(
      false
    );
  });
  it("treats seniors as a subset of adults and validates child ages", () => {
    expect(tripSchema.safeParse({ ...defaultTrip, seniors: 3 }).success).toBe(
      false
    );
    expect(
      tripSchema.safeParse({ ...defaultTrip, childAges: [] }).success
    ).toBe(false);
    expect(
      tripSchema.safeParse({ ...defaultTrip, childAges: [18] }).success
    ).toBe(false);
  });
  it("rejects impossible dates and guide days", () => {
    expect(
      tripSchema.safeParse({ ...defaultTrip, startDate: "2027-02-30" }).success
    ).toBe(false);
    expect(tripSchema.safeParse({ ...defaultTrip, guideDays: 8 }).success).toBe(
      false
    );
  });
  it("requires contact permission and at least one reply channel", () => {
    expect(inquirySchema.safeParse(contact).success).toBe(true);
    expect(inquirySchema.safeParse({ ...contact, email: "" }).success).toBe(
      false
    );
    expect(
      inquirySchema.safeParse({ ...contact, consent: false }).success
    ).toBe(false);
    expect(
      inquirySchema.safeParse({
        ...contact,
        email: "",
        whatsapp: "+65 8709 8891",
      }).success
    ).toBe(true);
  });
});
describe("safe contact links and private access", () => {
  it("does not grant public or ordinary signed-in visitors staff access", () => {
    expect(isStaff(null)).toBe(false);
    expect(isStaff({ role: "user", teamRole: null })).toBe(false);
    expect(isStaff({ role: "user", teamRole: "unknown" })).toBe(false);
    expect(isStaff({ role: "admin" })).toBe(true);
    expect(isStaff({ role: "user", teamRole: "member" })).toBe(true);
  });
  it("creates WhatsApp and Instagram links only from valid inputs", () => {
    expect(whatsappLink("+65 8709 8891", "Hello & thanks")).toBe(
      "https://wa.me/6587098891?text=Hello%20%26%20thanks"
    );
    expect(whatsappLink("xx")).toBe(null);
    expect(instagramLink("@nano.travel")).toBe(
      "https://www.instagram.com/nano.travel/"
    );
    expect(instagramLink("https://evil.com")).toBe(null);
  });
  it("only permits HTTPS facebook domains without embedded credentials", () => {
    expect(safeFacebook("https://www.facebook.com/example")).toBe(
      "https://www.facebook.com/example"
    );
    for (const u of [
      "javascript:alert(1)",
      "https://facebook.com.evil.example/x",
      "http://facebook.com/x",
      "https://user:pass@facebook.com/x",
    ])
      expect(safeFacebook(u)).toBe(null);
  });
});
