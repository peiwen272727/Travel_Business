import { useRef, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Info,
  Loader2,
  MapPin,
  MessageCircle,
  Plane,
  ShieldCheck,
  ShoppingCart,
  X,
} from "lucide-react";
import { Layout } from "@/components/Site";
import { trpc } from "@/lib/trpc";
import { destinations as attractionCards } from "@/lib/content";
import {
  defaultTrip,
  destinationOptions,
  DESTINATION_IDS,
  SERVICE_IDS,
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
  const profile = ["family", "multigeneration", "longstay", "explorer"].includes(
    q.get("profile") ?? ""
  )
    ? (q.get("profile") as TripConfig["profile"])
    : "family";
  const adults = Math.min(20, Math.max(1, Number(q.get("adults")) || 2));
  const selectedDestinations = Array.from(new Set(q.getAll("destination"))).filter(
    (value): value is DestinationId => DESTINATION_IDS.includes(value as DestinationId)
  );
  const selectedServices = Array.from(new Set(q.getAll("service"))).filter(
    (value): value is ServiceId => SERVICE_IDS.includes(value as ServiceId)
  );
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
    services: selectedServices,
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
  const contactRef = useRef<HTMLElement | null>(null);
  const estimate = calculateEstimate(config);
  const groupPriceReferences = calculateGroupPriceReferences(config);
  const basketCount = config.destinations.length + config.services.length;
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

  const toggleService = (service: ServiceId) =>
    setConfig(c => {
      const adding = !c.services.includes(service);
      const nextServices = adding
        ? [...c.services, service]
        : c.services.filter(value => value !== service);
      return {
        ...c,
        services: nextServices,
        ...(adding && service === "guide" && c.guideDays === 0
          ? { guideDays: Math.min(c.days, 3) }
          : {}),
        ...(adding && service === "transport" && c.transportDays === 0
          ? { transportDays: Math.min(c.days, 3) }
          : {}),
      };
    });

  const scrollToContact = () =>
    contactRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = tripSchema.safeParse(config);
    if (!parsed.success) {
      setErrors(parsed.error.issues.map(issue => issue.message));
      return;
    }
    const inquiry = inquirySchema.safeParse({
      ...contact,
      config,
      submissionId: id.current,
    });
    if (!inquiry.success) {
      setErrors(inquiry.error.issues.map(issue => issue.message));
      return;
    }
    setErrors([]);
    mutation.mutate(inquiry.data);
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
          {errors.map(message => (
            <p key={message} role="status">
              {message}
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
      <div className="wrap planner-intro shop-intro">
        <span className="eyebrow">YOUR SICHUAN STARTS HERE</span>
        <h1>Build your trip as you browse.</h1>
        <p>
          Add places and travel services to your basket in any order. Your
          Chengdu round-trip plan and sample budget update as you go.
        </p>
      </div>

      <div className="wrap planner-layout shop-layout">
        <main className="shop-main">
          <form onSubmit={submit} className="shop-form">
            <details className="shop-panel shop-trip-settings">
              <summary className="shop-trip-summary">
                <span>
                  <span className="shop-index">OPTIONAL TRIP DETAILS</span>
                  <strong>Travellers, dates & pace</strong>
                </span>
                <span className="shop-summary-note">
                  {config.adults + config.children} travellers · {config.days} days
                </span>
                <ChevronDown size={17} aria-hidden="true" />
              </summary>
              <div className="shop-trip-details">
              <div className="trip-kind-grid shop-trip-kinds">
                {[
                  ["family", "Family holiday", "Children & easy afternoons"],
                  ["multigeneration", "Multi-generation", "Comfort for every age"],
                  ["longstay", "A longer stay", "A slower Sichuan base"],
                  ["explorer", "Nature & discovery", "Big scenery, realistic days"],
                ].map(([value, title, description]) => (
                  <button
                    type="button"
                    key={value}
                    className={
                      config.profile === value
                        ? "kind-option selected"
                        : "kind-option"
                    }
                    onClick={() => changeProfile(value as TripConfig["profile"])}
                  >
                    <strong>{title}</strong>
                    <small>{description}</small>
                    {config.profile === value && <Check size={16} />}
                  </button>
                ))}
              </div>
              <div className="form-grid shop-details-grid">
                <label className="field">
                  <span>Arrival date <small>(optional)</small></span>
                  <input
                    type="date"
                    value={config.startDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={e => change("startDate", e.target.value)}
                  />
                </label>
                {numberField("Trip length · days", "days", 1, 45, "Includes arrival and departure.")}
                {numberField("Adults · age 18+", "adults", 1, 20 - config.children, "Include senior travellers here.")}
                {numberField("Children · under 18", "children", 0, 20 - config.adults)}
                {numberField("Senior travellers", "seniors", 0, config.adults, "Included in adult count.")}
                {numberField("Rooms / units", "rooms", 1, 10, "Room occupancy confirmed later.")}
              </div>
              {config.children > 0 && (
                <div className="child-ages shop-child-ages">
                  <span className="field-label">Children’s ages at travel</span>
                  <div className="form-grid">
                    {config.childAges.map((age, index) => (
                      <label className="field" key={index}>
                        <span>Child {index + 1}</span>
                        <input
                          type="number"
                          min="0"
                          max="17"
                          value={age}
                          onChange={e =>
                            change(
                              "childAges",
                              config.childAges.map((current, position) =>
                                position === index
                                  ? Math.max(0, Math.min(17, Number(e.target.value) || 0))
                                  : current
                              )
                            )
                          }
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}
              </div>
            </details>

            <section className="shop-panel shop-catalog" aria-labelledby="place-catalog-title">
              <div className="shop-section-heading">
                <div>
                  <span className="shop-index">01 · PLACES</span>
                  <h2 id="place-catalog-title">Where would you like to go?</h2>
                  <p>Add or remove destinations whenever you like; your route is rebuilt automatically.</p>
                </div>
                <span className="shop-summary-note">{config.destinations.length} selected</span>
              </div>
              <div className="shop-destination-grid" role="group" aria-label="Choose Sichuan attractions">
                {destinationOptions.map(place => {
                  const selected = config.destinations.includes(place.id);
                  const photo = attractionCards.find(card => card.id === place.id);
                  return (
                    <article className={`shop-destination-card ${selected ? "selected" : ""}`} key={place.id}>
                      <div className="shop-destination-image">
                        {photo ? <img src={photo.image} alt="" /> : <MapPin size={24} aria-hidden="true" />}
                        {selected && <span className="shop-image-check"><Check size={13} /></span>}
                      </div>
                      <div className="shop-product-copy">
                        <span className="shop-card-kicker">{place.place}</span>
                        <h3>{place.name}</h3>
                        <p>{place.description}</p>
                        <span className="shop-duration">Suggested visit · {place.recommendedDays} {place.recommendedDays === 1 ? "day" : "days"}</span>
                        <button
                          type="button"
                          aria-pressed={selected}
                          className={`shop-add-button ${selected ? "added" : ""}`}
                          onClick={() => toggleDestination(place.id)}
                        >
                          {selected ? <><Check size={15} /> Added · remove</> : <>Add place <span>+</span></>}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="shop-panel shop-catalog shop-service-catalog" aria-labelledby="service-catalog-title">
              <div className="shop-section-heading">
                <div>
                  <span className="shop-index">02 · SERVICES</span>
                  <h2 id="service-catalog-title">Choose the help you want</h2>
                  <p>Only add what suits your trip. You can change your selections at any time.</p>
                </div>
                <span className="shop-summary-note">{config.services.length} selected</span>
              </div>
              <div className="shop-service-grid">
                {services.map(service => {
                  const selected = config.services.includes(service.id);
                  const previewLine = calculateEstimate({ ...config, services: [service.id] }).lines[0];
                  return (
                    <article className={`shop-service-card ${selected ? "selected" : ""}`} key={service.id}>
                      <button
                        type="button"
                        className="shop-service-pick"
                        aria-pressed={selected}
                        onClick={() => toggleService(service.id)}
                      >
                        <span className="shop-service-copy">
                          <strong>{service.label}</strong>
                          <small>{service.description}</small>
                          <span className="shop-service-estimate">
                            {previewLine ? `${money(previewLine.rate)} / ${previewLine.unit}` : "Sample planning rate"}
                          </span>
                        </span>
                        <span className={`shop-add-button shop-service-action ${selected ? "added" : ""}`}>
                          {selected ? <><Check size={14} /> Added</> : <>Add <span>+</span></>}
                        </span>
                      </button>
                      {selected && (service.id === "guide" || service.id === "transport") && (
                        <div className="shop-service-config form-grid">
                          {service.id === "guide" && (
                            <>
                              {numberField("Guide days", "guideDays", 1, config.days)}
                              <label className="field">
                                <span>Guide language</span>
                                <select value={config.language} onChange={e => change("language", e.target.value as TripConfig["language"])}>
                                  <option>English</option>
                                  <option>Mandarin</option>
                                </select>
                              </label>
                            </>
                          )}
                          {service.id === "transport" && (
                            <>
                              {numberField("Private vehicle days", "transportDays", 1, config.days)}
                              <label className="field">
                                <span>Vehicle preference</span>
                                <select value={config.vehicle} onChange={e => change("vehicle", e.target.value as TripConfig["vehicle"])}>
                                  <option value="auto">Recommend for our group</option>
                                  <option value="5">5-seat vehicle</option>
                                  <option value="7">7-seat vehicle</option>
                                  <option value="15">15-seat vehicle</option>
                                  <option value="multiple">Multiple vehicles · up to 20</option>
                                </select>
                                <small>Seats, luggage and routing are confirmed by our team.</small>
                              </label>
                            </>
                          )}
                        </div>
                      )}
                      {selected && service.id === "stay" && (
                        <div className="shop-service-config shop-stay-config">
                          <label className="field">
                            <span>Accommodation style</span>
                            <select value={config.accommodation} onChange={e => change("accommodation", e.target.value as TripConfig["accommodation"])}>
                              {accommodationTypes.map(type => <option value={type.id} key={type.id}>{type.label}</option>)}
                            </select>
                          </label>
                          <div className="choice-chips">
                            {[
                              ["kitchen", "Kitchen"], ["lift", "Lift / step-light access"],
                              ["quiet", "Quiet location"], ["laundry", "Laundry"],
                              ["familyroom", "Family room"], ["nearshops", "Near shops"],
                            ].map(([value, label]) => (
                              <button
                                type="button"
                                key={value}
                                className={config.stayPreferences.includes(value as TripConfig["stayPreferences"][number]) ? "selected" : ""}
                                onClick={() => change(
                                  "stayPreferences",
                                  config.stayPreferences.includes(value as TripConfig["stayPreferences"][number])
                                    ? config.stayPreferences.filter(item => item !== value)
                                    : [...config.stayPreferences, value as TripConfig["stayPreferences"][number]]
                                )}
                              >
                                {config.stayPreferences.includes(value as TripConfig["stayPreferences"][number]) && <Check size={13} />} {label}
                              </button>
                            ))}
                          </div>
                          <p className="fine-print">Preferences guide our search, not a promise of availability. {config.days - 1} nights × {config.rooms} unit(s).</p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
              <div className="inline-info shop-pricing-note">
                <Info size={17} />
                <p>All prices are sample planning estimates, not supplier quotes. Seasonal prices, availability, child discounts and final vehicle or accommodation choices are confirmed after we talk. International flights are excluded.</p>
              </div>
            </section>

            <section className="shop-panel shop-contact" id="trip-contact" ref={contactRef} aria-labelledby="contact-title">
              <div className="shop-section-heading">
                <div>
                  <span className="shop-index">03 · SEND A REQUEST</span>
                  <h2 id="contact-title">Ready to talk through your basket?</h2>
                  <p>Send your selections to our team. This is an enquiry, not a booking or payment.</p>
                </div>
                <ShoppingCart size={21} aria-hidden="true" />
              </div>
              <div className="form-grid shop-contact-grid">
                <label className="field">
                  <span>Your name *</span>
                  <input autoComplete="name" value={contact.name} onChange={e => setContact(c => ({ ...c, name: e.target.value }))} placeholder="How should we call you?" maxLength={100} />
                </label>
                <label className="field">
                  <span>Where are you travelling from? *</span>
                  <select value={contact.country} onChange={e => setContact(c => ({ ...c, country: e.target.value }))}>
                    <option>Singapore</option><option>Malaysia</option><option>Indonesia</option><option>Thailand</option><option>Australia</option><option>New Zealand</option><option>United Kingdom</option><option>Other</option>
                  </select>
                </label>
                <label className="field">
                  <span>Email</span>
                  <input type="email" autoComplete="email" value={contact.email} onChange={e => setContact(c => ({ ...c, email: e.target.value }))} placeholder="you@example.com" />
                </label>
                <label className="field">
                  <span>WhatsApp · include country code</span>
                  <input type="tel" autoComplete="tel" value={contact.whatsapp} onChange={e => setContact(c => ({ ...c, whatsapp: e.target.value }))} placeholder="+65 …" maxLength={30} />
                </label>
              </div>
              <p className="fine-print">Please provide an email or WhatsApp number so we can reply.</p>
              <details className="optional-contact">
                <summary>
                  Instagram or Facebook <span>optional <ChevronDown size={14} /></span>
                </summary>
                <div className="form-grid">
                  <label className="field">
                    <span>Instagram username</span>
                    <input value={contact.instagram} onChange={e => setContact(c => ({ ...c, instagram: e.target.value }))} placeholder="@yourusername" maxLength={30} />
                  </label>
                  <label className="field">
                    <span>Facebook profile URL</span>
                    <input value={contact.facebook} onChange={e => setContact(c => ({ ...c, facebook: e.target.value }))} placeholder="https://www.facebook.com/…" maxLength={250} />
                  </label>
                </div>
              </details>
              <label className="field">
                <span>Anything else that would make this trip yours?</span>
                <textarea value={contact.notes} onChange={e => setContact(c => ({ ...c, notes: e.target.value }))} rows={4} maxLength={3000} placeholder="A slower pace, mild food, room preferences, a special occasion… Please don’t include sensitive documents or medical records." />
              </label>
              <label className="consent">
                <input type="checkbox" checked={contact.consent} onChange={e => setContact(c => ({ ...c, consent: e.target.checked }))} />
                <span>I agree that Nano Travel Planning may save my request and contact me about this trip using my provided details. I have read the <Link href="/privacy" target="_blank">privacy & contact notice</Link>.</span>
              </label>
              <div className="inline-info">
                <ShieldCheck size={18} />
                <p>No payment or reservation is made here. Our team will confirm your itinerary, availability and final quote in a conversation.</p>
              </div>
              {errors.length > 0 && (
                <div className="form-errors" role="alert">
                  {Array.from(new Set(errors)).map(message => <p key={message}>{message}</p>)}
                </div>
              )}
              <div className="shop-contact-actions">
                <span className="fine-print">Up to 20 travellers · Chengdu airport round trip</span>
                <button type="submit" className="button primary" disabled={mutation.isPending}>
                  {mutation.isPending ? <><Loader2 className="spin" size={18} /> Sending request…</> : <>Send my request <ArrowRight size={17} /></>}
                </button>
              </div>
            </section>
          </form>
        </main>

        <aside className="budget-sidebar shop-basket" id="trip-basket" aria-label="Your trip basket and estimate">
          <div className="budget-title">
            <span className="eyebrow">YOUR LIVE BASKET</span>
            <h2>Your trip, at a glance.</h2>
            <span className="sample-tag">Illustrative budget · USD</span>
          </div>
          <div className="shop-basket-count"><ShoppingCart size={16} /> {basketCount} {basketCount === 1 ? "item" : "items"} selected</div>
          {basketCount === 0 ? (
            <div className="shop-basket-empty">
              <strong>Your basket is ready.</strong>
              <p>Add a place and any services you’d like us to help arrange. Nothing is pre-selected.</p>
            </div>
          ) : (
            <div className="shop-basket-items" aria-live="polite">
              {destinationOptions.filter(place => config.destinations.includes(place.id)).map(place => (
                <div className="shop-basket-item" key={place.id}>
                  <MapPin size={15} /><span>{place.name}</span>
                  <button type="button" aria-label={`Remove ${place.name}`} onClick={() => toggleDestination(place.id)}><X size={14} /></button>
                </div>
              ))}
              {services.filter(service => config.services.includes(service.id)).map(service => (
                <div className="shop-basket-item" key={service.id}>
                  <Check size={15} /><span>{service.label}</span>
                  <button type="button" aria-label={`Remove ${service.label}`} onClick={() => toggleService(service.id)}><X size={14} /></button>
                </div>
              ))}
            </div>
          )}
          <div className="budget-trip">
            <Plane size={17} />
            <div>
              <strong>Chengdu → Sichuan → Chengdu</strong>
              <span>{config.destinations.length > 0 ? `${config.days} days · ${config.recommendedDays} suggested · ` : `${config.days} days planned · `}{config.adults + config.children} travellers · {config.rooms} room(s)</span>
            </div>
          </div>

          {config.destinations.length > 0 ? (
            <section className="shop-route-summary" aria-label="Suggested itinerary">
              <div className="shop-mini-heading"><strong>Suggested route</strong><span>{config.recommendedDays} days</span></div>
              <ol className="route-preview-list">
                {config.itinerary.map(stop => (
                  <li key={`${stop.id}-${stop.startDay}`}>
                    <span className="route-preview-days">{stop.days === 1 ? `Day ${stop.startDay}` : `Days ${stop.startDay}–${stop.startDay + stop.days - 1}`}</span>
                    <span className="route-preview-dot" />
                    <span className="route-preview-copy"><strong>{stop.title}</strong><small>{stop.summary}</small></span>
                  </li>
                ))}
              </ol>
              {config.days !== config.recommendedDays && (
                <button type="button" className="text-link shop-use-days" onClick={useRecommendedDays}>Use recommended {config.recommendedDays} days <ArrowRight size={14} /></button>
              )}
            </section>
          ) : (
            <p className="shop-route-empty">Choose a place to see your Chengdu round-trip route.</p>
          )}

          <div className="budget-lines">
            {estimate.lines.length === 0 ? (
              <p>Add a service to see a live sample estimate.</p>
            ) : estimate.lines.map(line => (
              <div key={line.id}>
                <div><strong>{line.label}</strong><small>{line.quantity} {line.unit} × {money(line.rate)}</small></div>
                <span>{money(line.amount)}</span>
              </div>
            ))}
          </div>
          {config.services.length > 0 && (
            <div className="budget-total">
              <span>Current sample total</span>
              <strong>{money(estimate.total)}</strong>
              <span>Illustrative range {money(estimate.low)}–{money(estimate.high)}</span>
            </div>
          )}
          <section className="group-price-comparison" aria-labelledby="group-price-title">
            <div className="group-price-heading">
              <ShoppingCart size={16} aria-hidden="true" />
              <div><h3 id="group-price-title">Compare group sizes</h3><p>Reference totals · {config.days} days</p></div>
            </div>
            {config.services.length > 0 ? (
              <div className="group-price-grid">
                {groupPriceReferences.map(({ travellers, estimate: groupEstimate }) => (
                  <div className={`group-price-option ${config.adults + config.children === travellers ? "current" : ""}`} key={travellers}>
                    <span>{travellers} people</span><strong>{money(groupEstimate.total)}</strong><small>~{money(Math.round(groupEstimate.total / travellers))} each</small>
                  </div>
                ))}
              </div>
            ) : (
              <p className="group-price-empty">Add a service to compare sample totals.</p>
            )}
            {config.services.length > 0 && <p className="group-price-note">Assumes adult travellers and two people per room; child discounts are not applied. Sample USD only, ±20% planning range.</p>}
          </section>
          <div className="budget-disclaimer">
            <Info size={16} /><p>Sample rates only, not live supplier prices. Final costs and availability are confirmed after we talk. International flights and insurance excluded.</p>
          </div>
          <button type="button" className="button primary shop-request-button" onClick={scrollToContact}>Continue to contact <ArrowRight size={16} /></button>
          <a href={BUSINESS_WHATSAPP} className="budget-chat" target="_blank" rel="noopener noreferrer">
            <MessageCircle size={18} /><span>Prefer a conversation first?<strong>Chat on WhatsApp <ArrowRight size={14} /></strong></span>
          </a>
        </aside>
      </div>
      <button
        type="button"
        className="shop-mobile-cart"
        onClick={() => document.getElementById("trip-basket")?.scrollIntoView({ behavior: "smooth", block: "start" })}
      >
        <ShoppingCart size={17} />
        <span>{basketCount} {basketCount === 1 ? "item" : "items"} · {config.services.length > 0 ? money(estimate.total) : "view basket"}</span>
        <ArrowRight size={16} />
      </button>
    </Layout>
  );
}
