import { useRef, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  CheckCircle2,
  Plane,
  Info,
  Loader2,
  MessageCircle,
  ShieldCheck,
  ChevronDown,
  MapPin,
  ShoppingCart,
} from "lucide-react";
import { Layout } from "@/components/Site";
import { trpc } from "@/lib/trpc";
import { destinations as attractionCards } from "@/lib/content";
import {
  defaultTrip,
  destinationOptions,
  DESTINATION_IDS,
  buildSuggestedItinerary,
  services,
  accommodationTypes,
  calculateEstimate,
  calculateGroupPriceReferences,
  tripSchema,
  inquirySchema,
  money,
  BUSINESS_WHATSAPP,
  BUSINESS_EMAIL,
  type TripConfig,
  type ServiceId,
  type DestinationId,
} from "@shared/travel";
function unselectedTripDays(profile: TripConfig["profile"]) {
  return profile === "longstay" ? 28 : defaultTrip.days;
}

function initialTrip(): TripConfig {
  const q = new URLSearchParams(
    typeof window !== "undefined" ? window.location.search : ""
  );
  const profile = [
    "family",
    "multigeneration",
    "longstay",
    "explorer",
  ].includes(q.get("profile") ?? "")
    ? (q.get("profile") as TripConfig["profile"])
    : "family";
  const adults = Math.min(20, Math.max(1, Number(q.get("adults")) || 2));
  const destination = q.get("destination");
  const selectedDestinations: DestinationId[] =
    destination && DESTINATION_IDS.includes(destination as DestinationId)
      ? [destination as DestinationId]
      : [];
  const suggested = buildSuggestedItinerary(selectedDestinations, profile, 0);
  const days = q.has("days")
    ? Math.min(45, Math.max(1, Number(q.get("days")) || 1))
    : selectedDestinations.length > 0
      ? suggested.recommendedDays
      : unselectedTripDays(profile);
  return {
    ...defaultTrip,
    profile,
    days,
    adults,
    children: 0,
    childAges: [],
    rooms: Math.ceil(adults / 2),
    seniors: 0,
    accommodation: profile === "longstay" ? "apartment" : "4star",
    guideDays: Math.min(days, 3),
    transportDays: Math.min(days, 3),
    destinations: selectedDestinations,
    recommendedDays: suggested.recommendedDays,
    itinerary: suggested.itinerary,
    services: [...defaultTrip.services],
    stayPreferences: [],
  };
}
export default function Plan() {
  const [config, setConfig] = useState<TripConfig>(initialTrip);
  const [daysCustomized, setDaysCustomized] = useState(() =>
    new URLSearchParams(
      typeof window !== "undefined" ? window.location.search : ""
    ).has("days")
  );
  const [step, setStep] = useState(0);
  const [contact, setContact] = useState({
    name: "",
    country: "Singapore",
    email: "",
    whatsapp: "",
    instagram: "",
    facebook: "",
    notes: "",
    consent: false,
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [reference, setReference] = useState("");
  const id = useRef(crypto.randomUUID());
  const estimate = calculateEstimate(config);
  const groupPriceReferences = calculateGroupPriceReferences(config);
  const mutation = trpc.inquiries.create.useMutation({
    onSuccess: r => {
      setReference(r.reference);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    onError: e =>
      setErrors([
        e.message ||
          "Your request could not be saved. Please retry or contact us on WhatsApp.",
      ]),
  });
  const change = <K extends keyof TripConfig>(key: K, value: TripConfig[K]) =>
    setConfig(c => ({ ...c, [key]: value }));
  const toggleDestination = (destination: DestinationId) =>
    setConfig(c => {
      const destinations = c.destinations.includes(destination)
        ? c.destinations.filter(id => id !== destination)
        : [...c.destinations, destination];
      const suggested = buildSuggestedItinerary(
        destinations,
        c.profile,
        c.seniors
      );
      const suggestedDays =
        destinations.length > 0
          ? suggested.recommendedDays
          : unselectedTripDays(c.profile);
      return {
        ...c,
        destinations,
        ...suggested,
        ...(daysCustomized
          ? {}
          : {
              days: suggestedDays,
              guideDays: Math.min(c.guideDays, suggestedDays),
              transportDays: Math.min(c.transportDays, suggestedDays),
            }),
      };
    });
  const changeProfile = (profile: TripConfig["profile"]) => {
    setDaysCustomized(false);
    setConfig(c => {
      const suggested = buildSuggestedItinerary(
        c.destinations,
        profile,
        c.seniors
      );
      const suggestedDays =
        c.destinations.length > 0
          ? suggested.recommendedDays
          : unselectedTripDays(profile);
      return {
        ...c,
        profile,
        ...suggested,
        days: suggestedDays,
        guideDays: Math.min(c.guideDays, suggestedDays),
        transportDays: Math.min(c.transportDays, suggestedDays),
        ...(profile === "longstay" ? { accommodation: "apartment" } : {}),
      };
    });
  };
  const useRecommendedDays = () => {
    setDaysCustomized(false);
    setConfig(c => ({
      ...c,
      days: c.recommendedDays,
      guideDays: Math.min(c.guideDays, c.recommendedDays),
      transportDays: Math.min(c.transportDays, c.recommendedDays),
    }));
  };
  const toggleService = (s: ServiceId) =>
    change(
      "services",
      config.services.includes(s)
        ? config.services.filter(v => v !== s)
        : [...config.services, s]
    );
  const next = () => {
    const parsed = tripSchema.safeParse(config);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map(i => i.message));
      return;
    }
    setErrors([]);
    setStep(s => Math.min(2, s + 1));
    window.scrollTo({ top: 170, behavior: "smooth" });
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = inquirySchema.safeParse({
      ...contact,
      config,
      submissionId: id.current,
    });
    if (!p.success) {
      setErrors(p.error.issues.map(i => i.message));
      return;
    }
    setErrors([]);
    mutation.mutate(p.data);
  };
  const numberField = (
    label: string,
    key:
      | "days"
      | "adults"
      | "children"
      | "seniors"
      | "rooms"
      | "guideDays"
      | "transportDays",
    min: number,
    max: number,
    help?: string
  ) => (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={config[key]}
        onChange={e => {
          const n = Math.max(min, Math.min(max, Number(e.target.value) || min));
          if (key === "days") setDaysCustomized(true);
          setConfig(c => {
            const next = {
              ...c,
              [key]: n,
              ...(key === "adults" ? { seniors: Math.min(n, c.seniors) } : {}),
              ...(key === "children"
                ? {
                    childAges: Array.from(
                      { length: n },
                      (_, i) => c.childAges[i] ?? 8
                    ),
                  }
                : {}),
              ...(key === "days"
                ? {
                    guideDays: Math.min(n, c.guideDays),
                    transportDays: Math.min(n, c.transportDays),
                  }
                : {}),
            };
            if (key !== "seniors" && key !== "adults") return next;
            const seniors = key === "seniors" ? n : next.seniors;
            const suggested = buildSuggestedItinerary(
              c.destinations,
              c.profile,
              seniors
            );
            const suggestedDays =
              c.destinations.length > 0
                ? suggested.recommendedDays
                : unselectedTripDays(c.profile);
            return {
              ...next,
              seniors,
              ...suggested,
              ...(daysCustomized
                  ? {}
                  : {
                    days: suggestedDays,
                    guideDays: Math.min(c.guideDays, suggestedDays),
                    transportDays: Math.min(c.transportDays, suggestedDays),
                  }),
            };
          });
        }}
      />
      {help && <small>{help}</small>}
    </label>
  );
  if (reference)
    return (
      <Layout>
        <section className="success-panel wrap">
          <span className="success-icon">
            <CheckCircle2 size={40} />
          </span>
          <span className="eyebrow">YOUR REQUEST IS WITH US</span>
          <h1>
            A good journey
            <br />
            starts right here.
          </h1>
          <p>
            Thank you, {contact.name}. Your travel request has been saved.
            <br />
            Our team will use your contact details to discuss the plan with you.
          </p>
          <div className="reference-box">
            <span>Your request reference</span>
            <strong>{reference}</strong>
            <button
              className="text-link"
              onClick={() =>
                navigator.clipboard
                  ?.writeText(reference)
                  .then(() => setErrors(["Reference copied."]))
                  .catch(() =>
                    setErrors(["Please select and copy the reference above."])
                  )
              }
            >
              Copy reference
            </button>
          </div>
          {errors.map(t => (
            <p key={t} role="status">
              {t}
            </p>
          ))}
          <div className="success-actions">
            <a
              className="button green"
              href={`${BUSINESS_WHATSAPP}?text=${encodeURIComponent(`Hello Nano, I'd like to discuss request ${reference}.`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={18} />
              Continue on WhatsApp
            </a>
            <a
              className="button outline"
              href={`mailto:${BUSINESS_EMAIL}?subject=${encodeURIComponent(`Travel request ${reference}`)}`}
            >
              Email the team <ArrowRight size={17} />
            </a>
          </div>
          <p className="fine-print">
            This is a planning request, not a confirmed booking. No payment has
            been taken.
            <br />
            Your budget uses illustrative rates; the final quote is agreed after
            discussion.
          </p>
          <Link className="text-link" href="/">
            Back to discovering Sichuan <ArrowRight size={17} />
          </Link>
        </section>
      </Layout>
    );
  return (
    <Layout>
      <div className="wrap planner-intro">
        <span className="eyebrow">YOUR SICHUAN STARTS HERE</span>
        <h1>Let’s make room for your kind of trip.</h1>
        <p>
          Add the places you want to visit. Once you’ve picked, see your route,
          suggested days and sample budgets for different group sizes.
        </p>
      </div>
      <div className="wrap planner-layout">
        <div>
          <div className="planner-steps">
            {[
              "Your people & pace",
              "Choose your services",
              "Send your request",
            ].map((s, i) => (
              <button
                key={s}
                className={i === step ? "current" : i < step ? "complete" : ""}
                onClick={() => {
                  if (i < step) {
                    setStep(i);
                    setErrors([]);
                  } else if (i === step + 1) next();
                }}
              >
                <span>{i < step ? <Check size={13} /> : i + 1}</span>
                {s}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="planner-form">
            <div className="form-section">
              <span className="eyebrow">STEP {step + 1} OF 3</span>
              <h2>
                {
                  [
                    "Who’s coming along?",
                    "A little help, your way.",
                    "Let’s talk about your plan.",
                  ][step]
                }
              </h2>
              <p>
                {
                  [
                    "Start with the people, the dates and the pace.",
                    "Select only the services you would like us to plan.",
                    "We’ll use these details only to follow up on this travel request.",
                  ][step]
                }
              </p>
              {step === 0 && (
                <>
                  <div className="trip-kind-grid">
                    {[
                      [
                        "family",
                        "Family holiday",
                        "Children, curiosity & easy afternoons",
                      ],
                      [
                        "multigeneration",
                        "Multi-generation",
                        "Comfort for every generation",
                      ],
                      [
                        "longstay",
                        "A longer stay",
                        "A stable base, a slower rhythm",
                      ],
                      [
                        "explorer",
                        "Nature & discovery",
                        "Big scenery with realistic travel days",
                      ],
                    ].map(([v, t, d]) => (
                      <button
                        type="button"
                        key={v}
                        className={
                          config.profile === v
                            ? "kind-option selected"
                            : "kind-option"
                        }
                        onClick={() => changeProfile(v as TripConfig["profile"])}
                      >
                        <strong>{t}</strong>
                        <small>{d}</small>
                        {config.profile === v && <Check size={17} />}
                      </button>
                    ))}
                  </div>
                  <div className="form-grid">
                    <label className="field">
                      <span>
                        Arrival date <small>(optional)</small>
                      </span>
                      <input
                        type="date"
                        value={config.startDate}
                        min={new Date().toISOString().slice(0, 10)}
                        onChange={e => change("startDate", e.target.value)}
                      />
                    </label>
                    {numberField(
                      "Trip length · days",
                      "days",
                      1,
                      45,
                      "Includes arrival and departure days."
                    )}
                    {numberField(
                      "Adults · age 18+",
                      "adults",
                      1,
                      20,
                      "Include senior travellers here."
                    )}
                    {numberField("Children · under 18", "children", 0, 19)}
                    {numberField(
                      "Of the adults, how many seniors?",
                      "seniors",
                      0,
                      config.adults,
                      "For planning pace, not ticket eligibility."
                    )}
                    {numberField(
                      "Rooms / accommodation units",
                      "rooms",
                      1,
                      10,
                      "Room occupancy is confirmed individually."
                    )}
                  </div>
                  {config.children > 0 && (
                    <div className="child-ages">
                      <span className="field-label">
                        Children’s ages at travel
                      </span>
                      <div className="form-grid">
                        {config.childAges.map((age, i) => (
                          <label className="field" key={i}>
                            <span>Child {i + 1}</span>
                            <input
                              type="number"
                              min="0"
                              max="17"
                              value={age}
                              onChange={e =>
                                change(
                                  "childAges",
                                  config.childAges.map((a, k) =>
                                    k === i
                                      ? Math.max(
                                          0,
                                          Math.min(
                                            17,
                                            Number(e.target.value) || 0
                                          )
                                        )
                                      : a
                                  )
                                )
                              }
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                  <section className="destination-planner" aria-labelledby="destination-picker-title">
                    <div className="destination-planner-heading">
                      <div>
                        <span className="field-label" id="destination-picker-title">
                          Add places to your trip
                        </span>
                        <p>Choose cards to add or remove places. We’ll connect your picks into a Chengdu round-trip.</p>
                      </div>
                      <span className="destination-count">
                        {config.destinations.length} in your trip
                      </span>
                    </div>
                    <div className="destination-picker" role="group" aria-label="Choose Sichuan attractions">
                      {destinationOptions.map(place => {
                        const selected = config.destinations.includes(place.id);
                        const photo = attractionCards.find(card => card.id === place.id);
                        return (
                          <button
                            type="button"
                            key={place.id}
                            aria-pressed={selected}
                            className={`destination-pick ${selected ? "selected" : ""}`}
                            onClick={() => toggleDestination(place.id)}
                          >
                            <span className="destination-thumb">
                              {photo ? (
                                <img src={photo.image} alt="" />
                              ) : (
                                <MapPin size={23} aria-hidden="true" />
                              )}
                              <span className="destination-check">
                                {selected && <Check size={13} />}
                              </span>
                            </span>
                            <span className="destination-pick-copy">
                              <small>{place.place}</small>
                              <strong>{place.name}</strong>
                              <span>{place.description}</span>
                              <em className="destination-card-action">
                                <span>{place.recommendedDays} {place.recommendedDays === 1 ? "day" : "days"} suggested</span>
                                <span className="destination-add-label">
                                  {selected ? "Added to trip" : "+ Add to trip"}
                                </span>
                              </em>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="trip-basket-summary" aria-live="polite">
                      <div className="trip-basket-heading">
                        <span className="eyebrow">YOUR TRIP BASKET</span>
                        <strong>{config.destinations.length} {config.destinations.length === 1 ? "place" : "places"} added</strong>
                      </div>
                      {config.destinations.length > 0 ? (
                        <div className="trip-basket-list">
                          {destinationOptions
                            .filter(place => config.destinations.includes(place.id))
                            .map(place => (
                              <span className="trip-basket-chip" key={place.id}>
                                {place.name}
                                <button
                                  type="button"
                                  aria-label={`Remove ${place.name} from your trip`}
                                  onClick={() => toggleDestination(place.id)}
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                        </div>
                      ) : (
                        <p>No places added yet. Select a photo card above to start your trip.</p>
                      )}
                    </div>
                  </section>
                  <section className="itinerary-preview" aria-live="polite" aria-label="Suggested route">
                    <div className="itinerary-preview-heading">
                      <div>
                        <span className="eyebrow">BUILT FROM YOUR PICKS</span>
                        <h3>Your suggested route</h3>
                        <p>Ordered with arrival and departure in Chengdu.</p>
                      </div>
                      {config.destinations.length > 0 ? (
                        <div className="suggested-days-badge">
                          <strong>{config.recommendedDays}</strong>
                          <span>days suggested</span>
                        </div>
                      ) : (
                        <span className="route-pending">Choose places first</span>
                      )}
                    </div>
                    {config.destinations.length > 0 ? (
                      <>
                        <ol className="route-preview-list">
                          {config.itinerary.map(stop => (
                            <li key={`${stop.id}-${stop.startDay}`}>
                              <span className="route-preview-days">
                                {stop.days === 1
                                  ? `Day ${stop.startDay}`
                                  : `Days ${stop.startDay}–${stop.startDay + stop.days - 1}`}
                              </span>
                              <span className="route-preview-dot" />
                              <span className="route-preview-copy">
                                <strong>{stop.title}</strong>
                                <small>{stop.summary}</small>
                              </span>
                            </li>
                          ))}
                        </ol>
                        <div className={`route-fit ${config.days === config.recommendedDays ? "matched" : "adjusted"}`}>
                          <div>
                            <span className="eyebrow">YOUR CURRENT TRIP</span>
                            <strong>{config.days} days</strong>
                            <p>
                              {config.days === config.recommendedDays
                                ? "Your trip length matches the suggested route."
                                : config.days < config.recommendedDays
                                  ? `This is ${config.recommendedDays - config.days} day(s) shorter than the route recommendation.`
                                  : `${config.days - config.recommendedDays} extra day(s) for rest or time at your own pace.`}
                            </p>
                          </div>
                          {config.days !== config.recommendedDays && (
                            <button type="button" className="button outline" onClick={useRecommendedDays}>
                              Use {config.recommendedDays} days
                            </button>
                          )}
                        </div>
                      </>
                    ) : (
                      <p className="route-empty-note">
                        Your route will appear here after you add one or more places. Chengdu airport arrival and departure are included automatically.
                      </p>
                    )}
                  </section>
                  {config.destinations.includes("Jiuzhaigou") && (
                    <div className="inline-info">
                      <Info size={17} />
                      <p>
                        Jiuzhaigou is a higher-altitude journey with significant
                        walking. We’ll discuss suitability and transport before
                        confirming a route.
                      </p>
                    </div>
                  )}
                  {config.profile === "longstay" && (
                    <div className="inline-info">
                      <Info size={17} />
                      <p>
                        For a stay around one month, check your passport’s entry
                        permission and exact allowed duration. A planning
                        request does not guarantee visa-free eligibility.
                      </p>
                    </div>
                  )}
                </>
              )}
              {step === 1 && (
                <>
                  <div className="service-options">
                    {services.map(s => (
                      <label
                        key={s.id}
                        className={`service-option ${config.services.includes(s.id) ? "selected" : ""}`}
                      >
                        <input
                          type="checkbox"
                          checked={config.services.includes(s.id)}
                          onChange={() => toggleService(s.id)}
                        />
                        <span className="custom-check">
                          {config.services.includes(s.id) && (
                            <Check size={13} />
                          )}
                        </span>
                        <span>
                          <strong>{s.label}</strong>
                          <small>{s.description}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                  {(config.services.includes("guide") ||
                    config.services.includes("transport")) && (
                    <div className="form-grid option-details">
                      {config.services.includes("guide") && (
                        <>
                          {numberField(
                            "Days with a guide",
                            "guideDays",
                            1,
                            config.days
                          )}
                          <label className="field">
                            <span>Guide language</span>
                            <select
                              value={config.language}
                              onChange={e =>
                                change(
                                  "language",
                                  e.target.value as TripConfig["language"]
                                )
                              }
                            >
                              <option>English</option>
                              <option>Mandarin</option>
                            </select>
                          </label>
                        </>
                      )}
                      {config.services.includes("transport") && (
                        <>
                          {numberField(
                            "Days with private transport",
                            "transportDays",
                            1,
                            config.days
                          )}
                          <label className="field">
                            <span>Vehicle preference</span>
                            <select
                              value={config.vehicle}
                              onChange={e =>
                                change(
                                  "vehicle",
                                  e.target.value as TripConfig["vehicle"]
                                )
                              }
                            >
                              <option value="auto">
                                Recommend for our group
                              </option>
                              <option value="5">5-seat vehicle</option>
                              <option value="7">7-seat vehicle</option>
                              <option value="15">15-seat vehicle</option>
                              <option value="multiple">
                                Multiple vehicles / up to 20 travellers
                              </option>
                            </select>
                            <small>
                              Seats, luggage and routing are confirmed by our
                              team.
                            </small>
                          </label>
                        </>
                      )}
                    </div>
                  )}
                  {config.services.includes("stay") && (
                    <div className="stay-options">
                      <h3>What kind of stay feels right?</h3>
                      <label className="field">
                        <span>Accommodation style</span>
                        <select
                          value={config.accommodation}
                          onChange={e =>
                            change(
                              "accommodation",
                              e.target.value as TripConfig["accommodation"]
                            )
                          }
                        >
                          {accommodationTypes.map(t => (
                            <option value={t.id} key={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="choice-chips">
                        {[
                          ["kitchen", "Kitchen"],
                          ["lift", "Lift / step-light access"],
                          ["quiet", "Quiet location"],
                          ["laundry", "Laundry"],
                          ["familyroom", "Family room"],
                          ["nearshops", "Near shops"],
                        ].map(([v, t]) => (
                          <button
                            type="button"
                            key={v}
                            className={
                              config.stayPreferences.includes(v as any)
                                ? "selected"
                                : ""
                            }
                            onClick={() =>
                              change(
                                "stayPreferences",
                                config.stayPreferences.includes(v as any)
                                  ? config.stayPreferences.filter(x => x !== v)
                                  : [...config.stayPreferences, v as any]
                              )
                            }
                          >
                            {config.stayPreferences.includes(v as any) && (
                              <Check size={13} />
                            )}{" "}
                            {t}
                          </button>
                        ))}
                      </div>
                      <p className="fine-print">
                        Preferences guide our search, not a promise of available
                        properties. {config.days - 1} nights × {config.rooms}{" "}
                        room(s) in this estimate.
                      </p>
                    </div>
                  )}
                  <div className="inline-info">
                    <Info size={17} />
                    <p>
                      All rates are sample planning figures. Rail and tickets
                      are allowances; child discounts, seasonal prices, vehicle
                      type and real accommodation rates are confirmed later.
                      International flights are excluded.
                    </p>
                  </div>
                </>
              )}
              {step === 2 && (
                <>
                  <section className="review-route-summary">
                    <div>
                      <span className="eyebrow">YOUR PLAN SO FAR</span>
                      <h3>Suggested route</h3>
                      <p>
                        {config.itinerary.map(stop => stop.title).join(" → ")}
                      </p>
                    </div>
                    <strong>
                      {config.days} days chosen · {config.recommendedDays} suggested
                    </strong>
                  </section>
                  <div className="form-grid">
                    <label className="field">
                      <span>Your name *</span>
                      <input
                        autoComplete="name"
                        value={contact.name}
                        onChange={e =>
                          setContact(c => ({ ...c, name: e.target.value }))
                        }
                        placeholder="How should we call you?"
                        maxLength={100}
                      />
                    </label>
                    <label className="field">
                      <span>Where are you travelling from? *</span>
                      <select
                        value={contact.country}
                        onChange={e =>
                          setContact(c => ({ ...c, country: e.target.value }))
                        }
                      >
                        <option>Singapore</option>
                        <option>Malaysia</option>
                        <option>Indonesia</option>
                        <option>Thailand</option>
                        <option>Australia</option>
                        <option>New Zealand</option>
                        <option>United Kingdom</option>
                        <option>Other</option>
                      </select>
                    </label>
                    <label className="field">
                      <span>Email</span>
                      <input
                        type="email"
                        autoComplete="email"
                        value={contact.email}
                        onChange={e =>
                          setContact(c => ({ ...c, email: e.target.value }))
                        }
                        placeholder="you@example.com"
                      />
                    </label>
                    <label className="field">
                      <span>WhatsApp · include country code</span>
                      <input
                        type="tel"
                        autoComplete="tel"
                        value={contact.whatsapp}
                        onChange={e =>
                          setContact(c => ({ ...c, whatsapp: e.target.value }))
                        }
                        placeholder="+65 …"
                        maxLength={30}
                      />
                    </label>
                  </div>
                  <p className="fine-print">
                    Please provide an email or WhatsApp number so we can reply.
                  </p>
                  <details className="optional-contact">
                    <summary>
                      Instagram or Facebook{" "}
                      <span>
                        optional <ChevronDown size={14} />
                      </span>
                    </summary>
                    <div className="form-grid">
                      <label className="field">
                        <span>Instagram username</span>
                        <input
                          value={contact.instagram}
                          onChange={e =>
                            setContact(c => ({
                              ...c,
                              instagram: e.target.value,
                            }))
                          }
                          placeholder="@yourusername"
                          maxLength={30}
                        />
                      </label>
                      <label className="field">
                        <span>Facebook profile URL</span>
                        <input
                          value={contact.facebook}
                          onChange={e =>
                            setContact(c => ({
                              ...c,
                              facebook: e.target.value,
                            }))
                          }
                          placeholder="https://www.facebook.com/…"
                          maxLength={250}
                        />
                      </label>
                    </div>
                  </details>
                  <label className="field">
                    <span>Anything else that would make this trip yours?</span>
                    <textarea
                      value={contact.notes}
                      onChange={e =>
                        setContact(c => ({ ...c, notes: e.target.value }))
                      }
                      rows={5}
                      maxLength={3000}
                      placeholder="A slower pace, mild food, room preferences, a special occasion… Please don’t include sensitive documents or medical records."
                    />
                  </label>
                  <label className="consent">
                    <input
                      type="checkbox"
                      checked={contact.consent}
                      onChange={e =>
                        setContact(c => ({ ...c, consent: e.target.checked }))
                      }
                    />
                    <span>
                      I agree that Nano Travel Planning may save my request and
                      contact me about this trip using my provided details. I
                      have read the{" "}
                      <Link href="/privacy" target="_blank">
                        privacy & contact notice
                      </Link>
                      .
                    </span>
                  </label>
                  <div className="inline-info">
                    <ShieldCheck size={18} />
                    <p>
                      No payment, no reservation yet. We’ll confirm your
                      itinerary, availability and final quote in a conversation.
                    </p>
                  </div>
                </>
              )}
              {errors.length > 0 && (
                <div className="form-errors" role="alert">
                  {Array.from(new Set(errors)).map(e => (
                    <p key={e}>{e}</p>
                  ))}
                </div>
              )}
              <div className="form-actions">
                {step > 0 ? (
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => {
                      setStep(s => s - 1);
                      setErrors([]);
                    }}
                  >
                    <ArrowLeft size={17} />
                    Back
                  </button>
                ) : (
                  <span className="fine-print">
                    Up to 20 travellers · Chengdu round trip
                  </span>
                )}
                {step < 2 ? (
                  <button
                    type="button"
                    className="button primary"
                    onClick={next}
                  >
                    Continue <ArrowRight size={17} />
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="button primary"
                    disabled={mutation.isPending}
                  >
                    {mutation.isPending ? (
                      <>
                        <Loader2 className="spin" size={18} />
                        Saving your request…
                      </>
                    ) : (
                      <>
                        Send my travel request <ArrowUpRightIcon />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
        <aside className="budget-sidebar">
          <div className="budget-title">
            <span className="eyebrow">A STARTING POINT, NOT A FINAL QUOTE</span>
            <h2>Your trip, at a glance.</h2>
            <span className="sample-tag">Illustrative budget · USD</span>
          </div>
          <div className="budget-trip">
            <Plane size={17} />
            <div>
              <strong>Chengdu → Sichuan → Chengdu</strong>
              <span>
                {config.destinations.length > 0
                  ? `${config.days} days · ${config.recommendedDays} suggested · `
                  : "Add places to see your route and estimates · "}
                {config.adults + config.children} travellers · {config.rooms} room(s)
              </span>
            </div>
          </div>
          <div className="budget-lines">
            {config.destinations.length === 0 ? (
              <p>Add one or more places to see your route and sample budgets.</p>
            ) : estimate.lines.length === 0 ? (
              <p>Select a service to build your budget.</p>
            ) : (
              estimate.lines.map(l => (
                <div key={l.id}>
                  <div>
                    <strong>{l.label}</strong>
                    <small>
                      {l.quantity} {l.unit} × {money(l.rate)}
                    </small>
                  </div>
                  <span>{money(l.amount)}</span>
                </div>
              ))
            )}
          </div>
          {config.destinations.length > 0 && (
            <div className="budget-total">
              <span>Sample group total</span>
              <strong>{money(estimate.total)}</strong>
              <span>
                Illustrative range {money(estimate.low)}–{money(estimate.high)}
              </span>
            </div>
          )}
          <section className="group-price-comparison" aria-labelledby="group-price-title">
            <div className="group-price-heading">
              <ShoppingCart size={16} aria-hidden="true" />
              <div>
                <h3 id="group-price-title">Compare group sizes</h3>
                <p>Reference totals · {config.days} days</p>
              </div>
            </div>
            {config.destinations.length === 0 ? (
              <p className="group-price-empty">Add at least one place to see the suggested days and compare group prices.</p>
            ) : config.services.length > 0 ? (
              <div className="group-price-grid">
                {groupPriceReferences.map(({ travellers, estimate: groupEstimate }) => (
                  <div
                    className={`group-price-option ${config.adults + config.children === travellers ? "current" : ""}`}
                    key={travellers}
                    role="group"
                    aria-label={`${travellers} travellers: ${money(groupEstimate.total)} total, about ${money(Math.round(groupEstimate.total / travellers))} per person`}
                  >
                    <span>{travellers} people</span>
                    <strong>{money(groupEstimate.total)}</strong>
                    <small>~{money(Math.round(groupEstimate.total / travellers))} each</small>
                  </div>
                ))}
              </div>
            ) : (
              <p className="group-price-empty">Choose at least one service to compare sample totals.</p>
            )}
            {config.destinations.length > 0 && (
              <p className="group-price-note">
                Uses your selected services and trip length. Assumes adult travellers and two people sharing each room; child discounts are not applied. Sample USD only, with a planning range of ±20%.
              </p>
            )}
          </section>
          <div className="budget-disclaimer">
            <Info size={16} />
            <p>
              Sample rates, not live prices. Final costs, suppliers and
              availability are confirmed after we talk. Selected services only;
              flights & insurance excluded.
            </p>
          </div>
          <a
            href={BUSINESS_WHATSAPP}
            className="budget-chat"
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={18} />
            <span>
              Prefer a conversation first?
              <strong>
                Chat with us on WhatsApp <ArrowRight size={14} />
              </strong>
            </span>
          </a>
        </aside>
      </div>
    </Layout>
  );
}
function ArrowUpRightIcon() {
  return <ArrowRight size={17} />;
}
