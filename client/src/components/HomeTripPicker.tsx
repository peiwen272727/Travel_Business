import React, { useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  Check,
  MapPin,
  Plane,
  ShoppingCart,
  X,
} from "lucide-react";
import { destinations as attractionCards } from "@/lib/content";
import {
  buildSuggestedItinerary,
  calculateEstimate,
  defaultTrip,
  destinationOptions,
  money,
  services,
  type DestinationId,
  type ServiceId,
  type TripConfig,
  type TripProfile,
} from "@shared/travel";

const profiles: { value: TripProfile; label: string }[] = [
  { value: "family", label: "Family holiday" },
  { value: "multigeneration", label: "Multi-generation" },
  { value: "longstay", label: "A longer stay" },
  { value: "explorer", label: "Nature & discovery" },
];

export default function HomeTripPicker() {
  const [profile, setProfile] = useState<TripProfile>("family");
  const [adults, setAdults] = useState(4);
  const [selectedDestinations, setSelectedDestinations] = useState<DestinationId[]>([]);
  const [selectedServices, setSelectedServices] = useState<ServiceId[]>([]);

  const suggested = useMemo(
    () => buildSuggestedItinerary(selectedDestinations, profile),
    [selectedDestinations, profile]
  );
  const days = selectedDestinations.length
    ? suggested.recommendedDays
    : profile === "longstay"
      ? 28
      : 7;
  const config: TripConfig = {
    ...defaultTrip,
    profile,
    startDate: "",
    days,
    adults,
    children: 0,
    childAges: [],
    rooms: Math.ceil(adults / 2),
    seniors: 0,
    guideDays: Math.min(days, 3),
    transportDays: Math.min(days, 3),
    destinations: selectedDestinations,
    recommendedDays: suggested.recommendedDays,
    itinerary: suggested.itinerary,
    services: selectedServices,
    accommodation: profile === "longstay" ? "apartment" : "4star",
    stayPreferences: [],
  };
  const estimate = calculateEstimate(config);
  const basketCount = selectedDestinations.length + selectedServices.length;

  const toggleDestination = (id: DestinationId) =>
    setSelectedDestinations(current =>
      current.includes(id) ? current.filter(value => value !== id) : [...current, id]
    );
  const toggleService = (id: ServiceId) =>
    setSelectedServices(current =>
      current.includes(id) ? current.filter(value => value !== id) : [...current, id]
    );
  const plannerHref = () => {
    const params = new URLSearchParams();
    params.set("profile", profile);
    params.set("adults", String(adults));
    selectedDestinations.forEach(id => params.append("destination", id));
    selectedServices.forEach(id => params.append("service", id));
    return `/plan?${params.toString()}`;
  };

  return (
    <section className="home-shop wrap" id="home-shop" aria-labelledby="home-shop-title">
      <div className="home-shop-heading">
        <div>
          <span className="eyebrow">START WITH WHAT YOU WANT</span>
          <h2 id="home-shop-title">Choose your places.<br />Add only the help you need.</h2>
        </div>
        <p>Pick a few places and services here. Your Chengdu round-trip route and sample estimate update as you go.</p>
      </div>

      <div className="home-shop-controls">
        <label>
          <span>Who is travelling?</span>
          <select value={profile} onChange={event => setProfile(event.target.value as TripProfile)}>
            {profiles.map(option => <option value={option.value} key={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label>
          <span>Group size</span>
          <select value={adults} onChange={event => setAdults(Number(event.target.value))}>
            {[2, 4, 6, 10, 20].map(count => <option value={count} key={count}>{count === 20 ? "Up to 20 travellers" : `${count} travellers`}</option>)}
          </select>
        </label>
        <span className="home-shop-controls-note">Dates, children and other details can be added next.</span>
      </div>

      <div className="home-shop-layout">
        <main className="home-shop-products">
          <section className="shop-panel shop-catalog" aria-labelledby="home-places-title">
            <div className="shop-section-heading">
              <div>
                <span className="shop-index">01 · PLACES</span>
                <h2 id="home-places-title">Where would you like to go?</h2>
                <p>Choose one or more. Nothing is pre-selected.</p>
              </div>
              <span className="shop-summary-note">{selectedDestinations.length} selected</span>
            </div>
            <div className="shop-destination-grid" role="group" aria-label="Choose Sichuan attractions">
              {destinationOptions.map(place => {
                const selected = selectedDestinations.includes(place.id);
                const photo = attractionCards.find(card => card.id === place.id);
                return (
                  <article className={`shop-destination-card ${selected ? "selected" : ""}`} key={place.id}>
                    <div className="shop-destination-image">
                      {photo ? <img src={photo.image} alt={photo.name} loading="lazy" /> : <MapPin size={24} aria-hidden="true" />}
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

          <section className="shop-panel shop-catalog shop-service-catalog" aria-labelledby="home-services-title">
            <div className="shop-section-heading">
              <div>
                <span className="shop-index">02 · SERVICES</span>
                <h2 id="home-services-title">What would make the trip easier?</h2>
                <p>Choose optional help. You can fine-tune it on the next page.</p>
              </div>
              <span className="shop-summary-note">{selectedServices.length} selected</span>
            </div>
            <div className="shop-service-grid">
              {services.map(service => {
                const selected = selectedServices.includes(service.id);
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
                        <span className="shop-service-estimate">{previewLine ? `${money(previewLine.rate)} / ${previewLine.unit}` : "Sample planning rate"}</span>
                      </span>
                      <span className={`shop-add-button shop-service-action ${selected ? "added" : ""}`}>
                        {selected ? <><Check size={14} /> Added</> : <>Add <span>+</span></>}
                      </span>
                    </button>
                  </article>
                );
              })}
            </div>
            <p className="home-shop-pricing-note">Sample USD estimates only, not supplier quotes. Availability and final prices are confirmed with the team.</p>
          </section>
        </main>

        <aside className="home-shop-basket shop-basket" id="home-shop-basket" aria-label="Your live trip basket">
          <div className="home-shop-basket-title">
            <span className="eyebrow">YOUR LIVE BASKET</span>
            <h2>Shape the trip as you browse.</h2>
          </div>
          <div className="shop-basket-count"><ShoppingCart size={16} /> {basketCount} {basketCount === 1 ? "item" : "items"} selected</div>
          {basketCount === 0 ? (
            <div className="shop-basket-empty">
              <strong>Start with a place or a service.</strong>
              <p>Your route and estimate will appear here. Nothing is selected for you.</p>
            </div>
          ) : (
            <div className="shop-basket-items" aria-live="polite">
              {destinationOptions.filter(place => selectedDestinations.includes(place.id)).map(place => (
                <div className="shop-basket-item" key={place.id}>
                  <MapPin size={15} /><span>{place.name}</span>
                  <button type="button" aria-label={`Remove ${place.name}`} onClick={() => toggleDestination(place.id)}><X size={14} /></button>
                </div>
              ))}
              {services.filter(service => selectedServices.includes(service.id)).map(service => (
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
              <span>{selectedDestinations.length ? `${days} suggested days · ` : "Round trip via Chengdu · "}{adults} travellers</span>
            </div>
          </div>
          {selectedDestinations.length ? (
            <section className="shop-route-summary home-shop-route" aria-label="Suggested route">
              <div className="shop-mini-heading"><strong>Suggested route</strong><span>{suggested.recommendedDays} days</span></div>
              <ol className="route-preview-list">
                {suggested.itinerary.map(stop => (
                  <li key={`${stop.id}-${stop.startDay}`}>
                    <span className="route-preview-days">{stop.days === 1 ? `Day ${stop.startDay}` : `Days ${stop.startDay}–${stop.startDay + stop.days - 1}`}</span>
                    <span className="route-preview-dot" />
                    <span className="route-preview-copy"><strong>{stop.title}</strong></span>
                  </li>
                ))}
              </ol>
            </section>
          ) : (
            <p className="shop-route-empty">Select a place to see the suggested itinerary.</p>
          )}

          <div className="budget-lines home-shop-budget-lines">
            {estimate.lines.length === 0 ? (
              <p>Add a service to see a live sample estimate.</p>
            ) : estimate.lines.map(line => (
              <div key={line.id}>
                <div><strong>{line.label}</strong><small>{line.quantity} {line.unit} × {money(line.rate)}</small></div>
                <span>{money(line.amount)}</span>
              </div>
            ))}
          </div>
          {selectedServices.length > 0 && (
            <div className="budget-total home-shop-budget-total">
              <span>Current sample total</span>
              <strong>{money(estimate.total)}</strong>
              <span>Illustrative range {money(estimate.low)}–{money(estimate.high)}</span>
            </div>
          )}
          <Link className="button primary home-shop-continue" href={plannerHref()}>
            {basketCount ? "Continue with this basket" : "Open the full trip planner"}<ArrowRight size={17} />
          </Link>
          <p className="home-shop-no-payment">An enquiry only · No online payment</p>
        </aside>
      </div>
      <a className="home-shop-mobile-cart" href="#home-shop-basket" aria-label={`View basket with ${basketCount} selected items`}>
        <ShoppingCart size={17} />
        <span>{basketCount} {basketCount === 1 ? "item" : "items"} in your basket</span>
        <strong>{selectedServices.length ? money(estimate.total) : "View basket"}</strong>
      </a>
    </section>
  );
}
