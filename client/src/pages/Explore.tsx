import React, { useEffect, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  MapPin,
  Check,
  Coffee,
  CookingPot,
  Accessibility,
  WashingMachine,
  Leaf,
  MessageCircle,
} from "lucide-react";
import { Layout, PageIntro, CTA } from "@/components/Site";
import { destinations, journeys, faqs } from "@/lib/content";
import { BUSINESS_WHATSAPP, BUSINESS_EMAIL } from "@shared/travel";

export function Destinations() {
  const [filter, setFilter] = useState("All places");
  useEffect(() => {
    if (window.location.hash)
      setTimeout(
        () =>
          document
            .getElementById(decodeURIComponent(window.location.hash.slice(1)))
            ?.scrollIntoView({ block: "center", behavior: "smooth" }),
        150
      );
  }, []);
  return (
    <Layout>
      <PageIntro
        eyebrow="DISCOVER SICHUAN"
        title="A little wonder, wherever you go."
        description="Choose the places that speak to you. We’ll connect them into a journey that works for your family — always starting and ending in Chengdu."
      />
      <div className="wrap">
        <div className="filter-tabs">
          {["All places", "Family", "Nature", "Slow travel", "Culture"].map(
            f => (
              <button
                key={f}
                className={f === filter ? "selected" : ""}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            )
          )}
        </div>
        <div className="destination-detail-grid">
          {destinations
            .filter(d => filter === "All places" || d.category === filter)
            .map(d => (
              <article id={d.id} key={d.id} className="place-detail">
                <div className="destination-photo">
                  <img src={d.image} alt={d.place} />
                  <span className="photo-tag">{d.tag}</span>
                </div>
                <div className="place-body">
                  <span className="eyebrow">{d.place}</span>
                  <h2>{d.name}</h2>
                  <p>{d.description}</p>
                  <p className="small-copy">{d.detail}</p>
                  <div className="place-meta">
                    <span>
                      <CalendarDays size={15} />
                      {d.season}
                    </span>
                    <span>
                      <MapPin size={15} />
                      {d.pace}
                    </span>
                  </div>
                  <Link
                    className="text-link"
                    href={`/plan?destination=${encodeURIComponent(d.id)}`}
                  >
                    Add to my travel ideas <ArrowRight size={17} />
                  </Link>
                </div>
              </article>
            ))}
        </div>
        <div className="info-callout">
          <Leaf />
          <div>
            <h3>More ideas, with a little care.</h3>
            <p>
              Leshan’s Giant Buddha is another cultural option from Chengdu.
              Choose a pace-aware route; stairs, river conditions and transport
              need discussion. For city photo stops, the IFS panda, Anshun
              Bridge and Kuanzhai Alley are curated from travel content — not an
              invented TikTok ranking.
            </p>
            <Link href="/travel-notes" className="text-link">
              See our travel sources <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </div>
      <CTA />
    </Layout>
  );
}
export function Journeys() {
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <Layout>
      <PageIntro
        eyebrow="OUR JOURNEYS"
        title="Not a checklist. Your kind of holiday."
        description="A few starting points, not fixed packages. Every route can be adjusted for your dates, family, comfort and curiosity."
      />
      <div className="wrap journey-list">
        {journeys.map(j => (
          <article className="journey-card" key={j.id}>
            <div className="journey-main">
              <img src={j.image} alt={j.title} />
              <div>
                <span className="eyebrow">{j.label}</span>
                <h2>{j.title}</h2>
                <div className="journey-tags">
                  <span>
                    <CalendarDays size={15} />
                    {j.days} days
                  </span>
                  <span>{j.audience}</span>
                  <span>Chengdu round trip</span>
                </div>
                <p>{j.summary}</p>
                <p className="route-line">
                  <MapPin size={17} />
                  {j.stops}
                </p>
                <div className="journey-actions">
                  <Link
                    className="button green"
                    href={`/plan?profile=${j.profile}&days=${j.days}`}
                  >
                    Make this my starting point <ArrowUpRight size={16} />
                  </Link>
                  <button
                    className="text-link"
                    aria-expanded={expanded === j.id}
                    onClick={() => setExpanded(expanded === j.id ? null : j.id)}
                  >
                    {expanded === j.id
                      ? "Hide itinerary"
                      : "View suggested itinerary"}{" "}
                    <span>{expanded === j.id ? "−" : "+"}</span>
                  </button>
                </div>
              </div>
            </div>
            {expanded === j.id && (
              <div className="itinerary">
                {j.schedule.map(([day, t, d]) => (
                  <div key={day}>
                    <span>{day}</span>
                    <div>
                      <h3>{t}</h3>
                      <p>{d}</p>
                    </div>
                  </div>
                ))}
                <p className="fine-print">
                  Suggested planning outline. Transport, opening times,
                  suppliers and suitability are confirmed after discussion. No
                  bookings are included at this stage.
                </p>
              </div>
            )}
          </article>
        ))}
      </div>
      <CTA />
    </Layout>
  );
}
export function LongStays() {
  return (
    <Layout>
      <section className="long-hero wrap">
        <div>
          <span className="eyebrow">LONG-STAY LIVING · ABOUT A MONTH</span>
          <h1>
            A little more time.
            <br />A lot more <em>Sichuan.</em>
          </h1>
          <p>
            For retirees, visiting families and anyone who would rather unpack
            once. Make space for everyday life in Chengdu or a quieter
            Dujiangyan base.
          </p>
          <Link
            className="button primary"
            href="/plan?profile=longstay&days=28&adults=2"
          >
            Plan a longer stay <ArrowUpRight size={18} />
          </Link>
          <span className="fine-print">
            A planning service, not a property marketplace.
          </span>
        </div>
        <img
          src="/images/qingcheng.jpg"
          alt="Green mountain scenery at Qingcheng near Dujiangyan"
        />
      </section>
      <section className="section wrap">
        <div className="section-heading">
          <div>
            <span className="eyebrow">COMFORT IS PERSONAL</span>
            <h2>
              Tell us what
              <br />
              feels like home.
            </h2>
          </div>
          <p>
            These are preferences we’ll use when sourcing a stay.
            <br />
            We confirm each property and its details with you.
          </p>
        </div>
        <div className="comfort-grid">
          {[
            [
              CookingPot,
              "A kitchen of your own",
              "Simple meals, familiar routines and the freedom to stay in.",
            ],
            [
              Accessibility,
              "Less climbing, more comfort",
              "Ask for a lift, step-light access and a convenient location.",
            ],
            [
              WashingMachine,
              "Everyday practicalities",
              "Laundry, nearby shops and enough space to settle in.",
            ],
            [
              Coffee,
              "Room for doing nothing",
              "Tea, park walks and a favourite corner of the neighbourhood.",
            ],
          ].map(([Icon, t, p]) => {
            const I = Icon as typeof Coffee;
            return (
              <div key={String(t)}>
                <I size={30} strokeWidth={1.4} />
                <h3>{String(t)}</h3>
                <p>{String(p)}</p>
              </div>
            );
          })}
        </div>
      </section>
      <section className="sage-band">
        <div className="wrap long-plan">
          <div>
            <span className="eyebrow">A FLEXIBLE 28-DAY STARTING POINT</span>
            <h2>
              Live here.
              <br />
              Explore a little.
            </h2>
            <p>
              Guides and cars on the days you need them —<br />
              not on every day of your stay.
            </p>
            <Link
              href="/plan?profile=longstay&days=28&adults=2"
              className="button green"
            >
              Build a long-stay budget <ArrowRight size={17} />
            </Link>
          </div>
          <div className="week-list">
            {journeys[3].schedule.map(([w, t, p]) => (
              <div key={w}>
                <span>{w}</span>
                <div>
                  <h3>{t}</h3>
                  <p>{p}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="wrap info-callout">
        <MapPin />
        <div>
          <h3>Plan the dates around your entry permission.</h3>
          <p>
            A “month” can mean different numbers of days. Check your
            nationality, exact entry and exit dates, passport requirements and
            permitted stay with official Chinese authorities. We do not
            guarantee visa-free eligibility or an extension.
          </p>
          <Link href="/travel-notes" className="text-link">
            Official information & planning notes <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
      <CTA />
    </Layout>
  );
}
export function About() {
  return (
    <Layout>
      <PageIntro
        eyebrow="HELLO, WE’RE NANO"
        title="Small details. Meaningful journeys."
        description="Nano Travel Planning helps overseas families and slower travellers shape a personal Sichuan trip, with a conversation before a commitment."
      />
      <section className="wrap about-split">
        <img
          src="/images/panda.jpg"
          alt="A giant panda resting in its Chengdu habitat"
        />
        <div>
          <span className="eyebrow">WHY WE’RE HERE</span>
          <h2>
            Because everyone
            <br />
            travels a little differently.
          </h2>
          <p>
            A happy family trip leaves room for the children’s curiosity,
            grandparents’ comfort and your own idea of a good day. We start
            there, then shape a route around it.
          </p>
          <p>
            Our focus is Sichuan, with arrival and departure in Chengdu. Choose
            English or Mandarin guiding, private transport and the support you
            actually want.
          </p>
          <ul className="check-list">
            <li>
              <Check /> Personal plans, rather than fixed group packages
            </li>
            <li>
              <Check /> Family holidays and longer-stay planning
            </li>
            <li>
              <Check /> Clear estimates and a confirmed quote before payment
            </li>
          </ul>
          <p className="small-copy">
            We are building our supplier network. Hotels, homes, guides and
            vehicles are sourced and confirmed individually. This site does not
            claim existing hotel partnerships or display invented customer
            reviews.
          </p>
        </div>
      </section>
      <section className="section wrap contact-panel">
        <div>
          <span className="eyebrow">A REAL CONVERSATION</span>
          <h2>Tell us what you have in mind.</h2>
          <p>Send a trip request or say hello directly.</p>
        </div>
        <div>
          <a
            href={BUSINESS_WHATSAPP}
            target="_blank"
            rel="noopener noreferrer"
            className="button green"
          >
            <MessageCircle size={18} />
            WhatsApp +65 8709 8891
          </a>
          <a href={`mailto:${BUSINESS_EMAIL}`} className="text-link">
            {BUSINESS_EMAIL}
            <ArrowUpRight size={16} />
          </a>
        </div>
      </section>
      <section className="section wrap faq-section">
        <div>
          <span className="eyebrow">GOOD TO KNOW</span>
          <h2>
            Clear from
            <br />
            the beginning.
          </h2>
        </div>
        <div className="faq-list">
          {faqs.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <span>+</span>
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </Layout>
  );
}
export function Privacy() {
  return (
    <Layout>
      <PageIntro
        eyebrow="PRIVACY & CONTACT CONSENT"
        title="Your travel ideas stay with our team."
        description="A plain-language notice for the planning-request version of this website."
      />
      <article className="prose-page wrap">
        <h2>What we collect</h2>
        <p>
          Your name, country, contact details, travel dates, group numbers,
          child ages, selected services, accommodation preferences and any
          optional message. Please do not send passport numbers, identity
          documents, payment information or medical records through this form.
        </p>
        <h2>How we use it</h2>
        <p>
          We save your request and its illustrative budget to help our
          authorised planning team discuss a trip with you. Your consent allows
          us to contact you about this request by the details you choose to
          provide. It is not a consent to unrelated marketing.
        </p>
        <h2>Team access and contact platforms</h2>
        <p>
          Request records are protected by team login and server-side permission
          checks. WhatsApp, Instagram, Facebook and email links open third-party
          services, which have their own privacy practices. We do not
          automatically send social-media messages when you submit a request.
        </p>
        <h2>Corrections or deletion</h2>
        <p>
          Email <a href={`mailto:${BUSINESS_EMAIL}`}>{BUSINESS_EMAIL}</a> with
          your request reference to ask about access, correction or deletion, or
          to withdraw future contact consent.
        </p>
        <h2>Before formal operation</h2>
        <p>
          The operating legal entity, final retention period, any supplier
          disclosures and jurisdiction-specific policy terms will be completed
          before formal paid bookings. This draft notice supports travel
          enquiries only; there is no online checkout or confirmed reservation.
        </p>
        <Link className="button outline" href="/plan">
          Back to planning <ArrowRight size={17} />
        </Link>
      </article>
    </Layout>
  );
}
export function TravelNotes() {
  const sources = [
    [
      "Chengdu Panda Base · ticket & reservation information",
      "https://www.panda.org.cn/en/service/ticket/",
    ],
    ["UNESCO · Jiuzhaigou Valley", "https://whc.unesco.org/en/list/637/"],
    [
      "UNESCO · Mount Qingcheng & Dujiangyan",
      "https://whc.unesco.org/en/list/1001/",
    ],
    [
      "UNESCO · Mount Emei & Leshan Giant Buddha",
      "https://whc.unesco.org/en/list/779/",
    ],
    [
      "WildChina · family travel ideas in Chengdu",
      "https://wildchina.com/2025/03/chengdu-family-adventure/",
    ],
    [
      "TikTok · @worldnomac Chengdu travel guide",
      "https://www.tiktok.com/@worldnomac/video/7705027452107574541",
    ],
    [
      "Trip.com · IFS panda, Anshun Bridge & Kuanzhai Alley",
      "https://us.trip.com/moments/detail/chengdu-104-148184038/",
    ],
  ];
  return (
    <Layout>
      <PageIntro
        eyebrow="TRAVEL NOTES & SOURCES"
        title="A good plan begins with good information."
        description="Practical planning boundaries and the sources behind our Sichuan travel ideas. Content reviewed in December 2026."
      />
      <article className="prose-page wrap">
        <h2>Start and finish in Chengdu</h2>
        <p>
          All proposed journeys are within Sichuan. Confirm whether your flights
          use Chengdu Tianfu (TFU) or Shuangliu (CTU); airport routing and
          arrival times affect transfers. International and domestic flights are
          not included in the estimator.
        </p>
        <h2>Estimates, not supplier quotations</h2>
        <p>
          Every figure on the planning form is an illustrative USD budget. The
          suggested ±20% range is a design assumption, not a guarantee. Vehicle
          counts use a conservative six-traveller allowance per vehicle,
          independent of your requested vehicle size; real seating, driver,
          luggage, route and total cost need confirmation. A 15-seat request or
          groups near 20 may require a different arrangement.
        </p>
        <p>
          Tickets use a sample bundle per traveller, rail uses a single
          return-trip allowance, and meals use a daily traveller budget. Child
          and senior discounts, real ticket prices, availability, seasonal hotel
          rates, occupancy rules and holiday surcharges are confirmed in the
          final quotation. Long-stay accommodation uses a sample nightly rate,
          not a negotiated monthly rent.
        </p>
        <h2>Comfort and longer stays</h2>
        <p>
          Town and city walks are easier to adapt than mountain routes.
          Qingcheng has steps and slopes; Jiuzhaigou involves higher altitude,
          walking and shuttle travel. Discuss comfort needs before selecting a
          route. Accommodation is not a live listing: lift access, kitchen,
          laundry and room arrangements are confirmed property by property.
        </p>
        <p>
          For a stay of around one month, verify your passport’s current entry
          permission and the exact allowed duration with{" "}
          <a
            href="https://www.nia.gov.cn/"
            target="_blank"
            rel="noopener noreferrer"
          >
            China’s National Immigration Administration
          </a>{" "}
          and the relevant{" "}
          <a
            href="https://www.mfa.gov.cn/eng/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Chinese embassy or consulate
          </a>
          . Do not assume eligibility from residence in Singapore or Malaysia.
        </p>
        <h2>How we selected travel ideas</h2>
        <p>
          We combined official attraction information, UNESCO descriptions,
          family-tour examples and a public TikTok creator’s Chengdu
          recommendations. City spots are labelled photo-worthy, not “most
          popular” or a claimed TikTok top ranking.
        </p>
        <div className="source-list">
          {sources.map(([t, u]) => (
            <a key={u} href={u} target="_blank" rel="noopener noreferrer">
              {t}
              <ArrowUpRight size={15} />
            </a>
          ))}
        </div>
        <h2>Photography</h2>
        <p>
          Preview photography was sourced through web image search from travel
          publications and community pages: Jiuzhaigou from AllTrails, panda
          imagery from “Taking a Chengdu Panda Tour”, Qingcheng from “Mount
          Qingcheng, Chengdu”, and Anshun Bridge from Tripadvisor. No ownership
          or commercial licence is claimed. Replace with owned or commercially
          licensed photographs before public promotion.
        </p>
        <h2>Before any payment</h2>
        <p>
          We will confirm suppliers, scope, final price, payment arrangements
          and cancellation/refund terms with you. Submitting an enquiry does not
          reserve travel services.
        </p>
      </article>
    </Layout>
  );
}
