import { z } from "zod";

export const SERVICE_IDS = [
  "airport",
  "planning",
  "guide",
  "transport",
  "rail",
  "tickets",
  "meals",
  "stay",
] as const;
export type ServiceId = (typeof SERVICE_IDS)[number];
export const services: {
  id: ServiceId;
  label: string;
  description: string;
  zh: string;
}[] = [
  {
    id: "airport",
    label: "Airport transfers",
    description: "Arrival & departure in Chengdu",
    zh: "机场接送",
  },
  {
    id: "planning",
    label: "Personal itinerary",
    description: "A route shaped around your family",
    zh: "行程规划",
  },
  {
    id: "guide",
    label: "Private guide",
    description: "Mandarin or English, on selected days",
    zh: "跟车导游",
  },
  {
    id: "transport",
    label: "Private transport",
    description: "A vehicle for your sightseeing days",
    zh: "包车服务",
  },
  {
    id: "rail",
    label: "High-speed rail",
    description: "A return rail journey allowance",
    zh: "高铁票",
  },
  {
    id: "tickets",
    label: "Attraction tickets",
    description: "A sightseeing ticket allowance",
    zh: "景点门票",
  },
  {
    id: "meals",
    label: "Meals & food",
    description: "A daily dining budget for your group",
    zh: "餐饮",
  },
  {
    id: "stay",
    label: "Accommodation",
    description: "Hotels, guesthouses or a longer-stay home",
    zh: "住宿",
  },
];
export const accommodationTypes = [
  { id: "3star", label: "3-star hotel", rate: 45 },
  { id: "4star", label: "4-star hotel", rate: 80 },
  { id: "5star", label: "5-star hotel", rate: 150 },
  { id: "guesthouse", label: "Local guesthouse", rate: 55 },
  { id: "apartment", label: "Long-stay apartment / small home", rate: 40 },
] as const;
const int = (min: number, max: number) => z.number().int().min(min).max(max);
export const DESTINATION_IDS = [
  "Chengdu",
  "Panda Base",
  "Qingcheng & Dujiangyan",
  "Jiuzhaigou",
  "Leshan",
] as const;
export type DestinationId = (typeof DESTINATION_IDS)[number];
export type TripProfile = "family" | "multigeneration" | "longstay" | "explorer";
export const destinationOptions: {
  id: DestinationId;
  name: string;
  place: string;
  description: string;
  recommendedDays: number;
}[] = [
  {
    id: "Chengdu",
    name: "Chengdu city",
    place: "Culture, tea & city photo stops",
    description: "An easy-paced day for parks, teahouses and a few city favourites.",
    recommendedDays: 1,
  },
  {
    id: "Panda Base",
    name: "Chengdu Panda Base",
    place: "A relaxed panda visit",
    description: "Allow a day for the morning visit, walking and a slower afternoon.",
    recommendedDays: 1,
  },
  {
    id: "Qingcheng & Dujiangyan",
    name: "Qingcheng & Dujiangyan",
    place: "Heritage, waterworks & green hills",
    description: "Two days leave time for Dujiangyan and optional Qingcheng paths.",
    recommendedDays: 2,
  },
  {
    id: "Jiuzhaigou",
    name: "Jiuzhaigou Valley",
    place: "Lakes, forest & mountain scenery",
    description: "Allow travel time, a full valley visit and a return buffer.",
    recommendedDays: 5,
  },
  {
    id: "Leshan",
    name: "Leshan Giant Buddha",
    place: "A cultural day trip from Chengdu",
    description: "Allow a full day; stairs, boat operations and routing vary.",
    recommendedDays: 1,
  },
];
const ROUTE_STOP_IDS = [
  "arrival",
  ...DESTINATION_IDS,
  "recovery",
  "flexible",
  "departure",
] as const;
export const itineraryStopSchema = z.object({
  id: z.enum(ROUTE_STOP_IDS),
  title: z.string().trim().min(1).max(80),
  startDay: int(1, 45),
  days: int(1, 45),
  summary: z.string().trim().min(1).max(240),
});
export type ItineraryStop = z.infer<typeof itineraryStopSchema>;

export function buildSuggestedItinerary(
  selectedDestinations: readonly DestinationId[],
  profile: TripProfile,
  seniors = 0
) {
  const selected = new Set(selectedDestinations);
  const itinerary: ItineraryStop[] = [];
  let nextDay = 1;
  const add = (
    id: ItineraryStop["id"],
    title: string,
    days: number,
    summary: string
  ) => {
    itinerary.push({ id, title, startDay: nextDay, days, summary });
    nextDay += days;
  };

  add(
    "arrival",
    "Arrive in Chengdu",
    1,
    "Meet your Chengdu airport arrival plan and keep the first day light."
  );
  if (selected.has("Chengdu"))
    add(
      "Chengdu",
      "Chengdu city day",
      1,
      "Choose a few city sights, teahouses or parks at your own pace."
    );
  if (selected.has("Panda Base"))
    add(
      "Panda Base",
      "Chengdu Panda Base",
      1,
      "A morning visit with a relaxed afternoon; walking and opening times need checking."
    );
  if (selected.has("Jiuzhaigou"))
    add(
      "Jiuzhaigou",
      "Jiuzhaigou Valley",
      5,
      "Allow travel from Chengdu, time in the valley and a comfortable return buffer."
    );
  if (selected.has("Qingcheng & Dujiangyan"))
    add(
      "Qingcheng & Dujiangyan",
      "Qingcheng & Dujiangyan",
      2,
      "Plan one heritage day and one flexible day for town or optional mountain paths."
    );
  if (selected.has("Leshan"))
    add(
      "Leshan",
      "Leshan Giant Buddha",
      1,
      "Keep a full day for the visit; stairs, boat operations and transport need confirmation."
    );

  if (
    seniors > 0 &&
    ["Jiuzhaigou", "Qingcheng & Dujiangyan", "Leshan"].some(id =>
      selected.has(id as DestinationId)
    )
  )
    add(
      "recovery",
      "Flexible rest day",
      1,
      "A gentle buffer for senior travellers; the exact pace can be adjusted together."
    );

  const plannedBeforeDeparture = nextDay - 1;
  const flexibleDays =
    profile === "longstay"
      ? Math.max(0, 28 - plannedBeforeDeparture - 1)
      : 0;
  if (flexibleDays > 0)
    add(
      "flexible",
      "Slow days at your Sichuan base",
      flexibleDays,
      "Keep a stable base with open days and optional short outings, rather than daily tours."
    );
  add(
    "departure",
    "Return to Chengdu airport",
    1,
    "Finish in Chengdu and leave a buffer for your departure flight."
  );

  return {
    recommendedDays: nextDay - 1,
    itinerary,
  };
}
export const tripSchema = z
  .object({
    profile: z.enum(["family", "multigeneration", "longstay", "explorer"]),
    startDate: z
      .string()
      .max(10)
      .refine(
        v =>
          !v ||
          (/^\d{4}-\d{2}-\d{2}$/.test(v) &&
            !Number.isNaN(Date.parse(v)) &&
            new Date(v).toISOString().slice(0, 10) === v),
        "Enter a valid travel date"
      ),
    days: int(1, 45),
    adults: int(1, 20),
    children: int(0, 19),
    seniors: int(0, 20),
    childAges: z.array(int(0, 17)).max(19),
    rooms: int(1, 10),
    guideDays: int(0, 45),
    transportDays: int(0, 45),
    language: z.enum(["English", "Mandarin"]),
    vehicle: z.enum(["auto", "5", "7", "15", "multiple"]),
    accommodation: z.enum([
      "3star",
      "4star",
      "5star",
      "guesthouse",
      "apartment",
    ]),
    destinations: z
      .array(z.enum(DESTINATION_IDS))
      .max(5),
    recommendedDays: int(1, 45),
    itinerary: z.array(itineraryStopSchema).max(10),
    services: z
      .array(z.enum(SERVICE_IDS))
      .min(1, "Select at least one service")
      .max(8),
    stayPreferences: z
      .array(
        z.enum([
          "kitchen",
          "lift",
          "quiet",
          "laundry",
          "familyroom",
          "nearshops",
        ])
      )
      .max(6),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (v.adults + v.children > 20)
      issue(
        "adults",
        "We can plan for up to 20 travellers. Contact us for larger groups."
      );
    if (v.seniors > v.adults)
      issue("seniors", "Senior travellers are included in the adult count.");
    if (v.childAges.length !== v.children)
      issue("childAges", "Please enter one age for each child.");
    if (v.guideDays > v.days || v.transportDays > v.days)
      issue("guideDays", "Guide and vehicle days cannot exceed trip length.");
    if (v.services.includes("guide") && v.guideDays === 0)
      issue("guideDays", "Select at least one guide day.");
    if (v.services.includes("transport") && v.transportDays === 0)
      issue("transportDays", "Select at least one vehicle day.");
    if (new Set(v.services).size !== v.services.length)
      issue("services", "Services must not repeat.");
  });
export type TripConfig = z.infer<typeof tripSchema>;
const defaultItinerary = buildSuggestedItinerary(
  ["Chengdu", "Panda Base", "Qingcheng & Dujiangyan"],
  "family"
);
export const defaultTrip: TripConfig = {
  profile: "family",
  startDate: "",
  days: 7,
  adults: 2,
  children: 1,
  seniors: 0,
  childAges: [8],
  rooms: 1,
  guideDays: 3,
  transportDays: 3,
  language: "English",
  vehicle: "auto",
  accommodation: "4star",
  destinations: ["Chengdu", "Panda Base", "Qingcheng & Dujiangyan"],
  recommendedDays: defaultItinerary.recommendedDays,
  itinerary: defaultItinerary.itinerary,
  services: ["airport", "planning", "stay"],
  stayPreferences: [],
};
export const inquirySchema = z
  .object({
    config: tripSchema,
    name: z.string().trim().min(2, "Please enter your name").max(100),
    country: z.string().trim().min(2).max(80),
    email: z
      .string()
      .trim()
      .max(320)
      .pipe(z.union([z.literal(""), z.email("Enter a valid email address")])),
    whatsapp: z
      .string()
      .trim()
      .max(30)
      .refine(
        v =>
          !v ||
          (/^\+?[\d\s()-]{7,30}$/.test(v) &&
            v.replace(/\D/g, "").length >= 7 &&
            v.replace(/\D/g, "").length <= 15),
        "Use a phone number with country code"
      ),
    instagram: z
      .string()
      .trim()
      .max(30)
      .refine(
        v => !v || /^@?[a-zA-Z0-9._]{1,30}$/.test(v),
        "Enter an Instagram username, not a URL"
      ),
    facebook: z
      .string()
      .trim()
      .max(250)
      .refine(v => !v || !!safeFacebook(v), "Enter a facebook.com profile URL"),
    notes: z.string().trim().max(3000),
    consent: z.literal(true, {
      error: "Please agree to be contacted about this request.",
    }),
    submissionId: z.uuid(),
  })
  .refine(v => !!(v.email || v.whatsapp), {
    message: "Please provide an email address or WhatsApp number.",
    path: ["email"],
  });
export type InquiryInput = z.infer<typeof inquirySchema>;
export type EstimateLine = {
  id: ServiceId;
  label: string;
  quantity: number;
  unit: string;
  rate: number;
  amount: number;
};
export type Estimate = {
  lines: EstimateLine[];
  total: number;
  low: number;
  high: number;
  currency: "USD";
  pricingVersion: string;
  sample: true;
};

export function calculateEstimate(config: TripConfig): Estimate {
  const people = config.adults + config.children;
  const vehicles = Math.ceil(people / 6);
  const lines: EstimateLine[] = [];
  const add = (id: ServiceId, quantity: number, unit: string, rate: number) => {
    if (config.services.includes(id))
      lines.push({
        id,
        label: services.find(s => s.id === id)!.label,
        quantity,
        unit,
        rate,
        amount: Math.round(quantity * rate),
      });
  };
  add("airport", 2 * vehicles, "vehicle transfers", 45);
  add("planning", 1, "trip", config.profile === "longstay" ? 120 : 70);
  add(
    "guide",
    config.guideDays,
    "guide days",
    config.language === "English" ? 120 : 85
  );
  add("transport", config.transportDays * vehicles, "vehicle days", 110);
  add("rail", people, "return rail allowances", 65);
  add("tickets", people, "ticket bundles", 60);
  add("meals", people * config.days, "traveller days", 22);
  const stay = accommodationTypes.find(t => t.id === config.accommodation)!;
  add(
    "stay",
    config.rooms * Math.max(0, config.days - 1),
    "room nights",
    stay.rate
  );
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  return {
    lines,
    total,
    low: Math.round(total * 0.8),
    high: Math.round(total * 1.2),
    currency: "USD",
    pricingVersion: "illustrative-usd-v1",
    sample: true,
  };
}
export const REFERENCE_GROUP_SIZES = [2, 4, 6, 10, 20] as const;
export function calculateGroupPriceReferences(config: TripConfig) {
  return REFERENCE_GROUP_SIZES.map(travellers => {
    const groupConfig: TripConfig = {
      ...config,
      adults: travellers,
      children: 0,
      childAges: [],
      seniors: Math.min(config.seniors, travellers),
      rooms: Math.max(1, Math.ceil(travellers / 2)),
    };
    return { travellers, estimate: calculateEstimate(groupConfig) };
  });
}
export function money(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}
export const inquiryStatuses = [
  "new",
  "contacted",
  "quoted",
  "won",
  "cancelled",
] as const;
export type InquiryStatus = (typeof inquiryStatuses)[number];
export const statusLabels: Record<InquiryStatus, string> = {
  new: "新需求",
  contacted: "已联系",
  quoted: "已报价",
  won: "已成交",
  cancelled: "已取消",
};
export function isStaff(
  user: { role?: string | null; teamRole?: string | null } | null | undefined
) {
  return (
    !!user &&
    (user.role === "admin" ||
      ["owner", "admin", "member"].includes(user.teamRole ?? ""))
  );
}
export function whatsappLink(phone: string, text = "") {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15
    ? `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`
    : null;
}
export function instagramLink(username: string) {
  const clean = username.replace(/^@/, "");
  return /^[a-zA-Z0-9._]{1,30}$/.test(clean)
    ? `https://www.instagram.com/${clean}/`
    : null;
}
export function safeFacebook(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" &&
      ["facebook.com", "www.facebook.com", "m.facebook.com"].includes(
        u.hostname
      ) &&
      !u.username &&
      !u.password
      ? u.href
      : null;
  } catch {
    return null;
  }
}
export const BUSINESS_WHATSAPP = "https://wa.me/6587098891";
export const BUSINESS_EMAIL = "nanozpw@gmail.com";
