import React, { useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  CalendarDays,
  Users,
  Check,
  Leaf,
  Plane,
  Route,
  Home as HomeIcon,
} from "lucide-react";
import { Layout, TrustStrip, CTA } from "@/components/Site";
import { destinations, faqs } from "@/lib/content";

export default function Home() {
  const [kind, setKind] = useState("family");
  const [days, setDays] = useState("7");
  const [people, setPeople] = useState("4");
  return (
    <Layout>
      <section className="hero wrap">
        <img
          className="hero-image"
          src="/images/jiuzhaigou.jpg"
          alt="Turquoise water and forest-covered mountains in Jiuzhaigou Valley, Sichuan"
          fetchPriority="high"
        />
        <div className="hero-shade" />
        <div className="hero-content">
          <span className="hero-eyebrow">
            <span /> LESS RUSH. MORE TOGETHER.
          </span>
          <h1>
            Sichuan, at your
            <br />
            family’s <em>pace.</em>
          </h1>
          <p>
            From panda-filled mornings to a month of slow living.
            <br className="desktop" /> Thoughtful journeys, made just for you.
          </p>
          <Link className="button primary" href="/plan">
            Find your kind of Sichuan <ArrowUpRight size={18} />
          </Link>
          <div className="hero-promise">
            <Check size={14} /> Personal planning <span /> No payment to enquire
          </div>
        </div>
        <div className="photo-caption">
          <MapPin size={14} /> Jiuzhaigou Valley, Sichuan
        </div>
      </section>
      <div className="quick-plan wrap">
        <div className="quick-plan-heading">
          <span className="eyebrow">LET’S MAKE IT YOURS</span>
          <strong>What brings you to Sichuan?</strong>
        </div>
        <label>
          <span>
            <Users size={15} /> Your kind of trip
          </span>
          <select value={kind} onChange={e => setKind(e.target.value)}>
            <option value="family">Family holiday</option>
            <option value="multigeneration">Multi-generation trip</option>
            <option value="longstay">A longer stay</option>
            <option value="explorer">Nature & discovery</option>
          </select>
        </label>
        <label>
          <span>
            <CalendarDays size={15} /> Time to explore
          </span>
          <select value={days} onChange={e => setDays(e.target.value)}>
            <option value="7">About a week</option>
            <option value="10">10 days</option>
            <option value="14">Two weeks</option>
            <option value="28">About a month</option>
          </select>
        </label>
        <label>
          <span>
            <Users size={15} /> Travellers
          </span>
          <select value={people} onChange={e => setPeople(e.target.value)}>
            <option value="2">2 travellers</option>
            <option value="4">4 travellers</option>
            <option value="6">6 travellers</option>
            <option value="10">10 travellers</option>
            <option value="20">Up to 20 travellers</option>
          </select>
        </label>
        <Link
          className="button green"
          href={`/plan?profile=${kind}&days=${kind === "longstay" && days === "7" ? "28" : days}&adults=${people}`}
        >
          Build my trip <ArrowRight size={17} />
        </Link>
      </div>
      <TrustStrip />
      <section className="section wrap">
        <div className="section-heading">
          <div>
            <span className="eyebrow">A PLACE FOR EVERY KIND OF WONDER</span>
            <h2>
              Big discoveries.
              <br />
              Little moments.
            </h2>
          </div>
          <div>
            <p>
              Pandas, mountain lakes and the art of slowing down.
              <br />
              There’s a Sichuan that feels right for your family.
            </p>
            <Link className="text-link" href="/destinations">
              Discover Sichuan <ArrowRight size={17} />
            </Link>
          </div>
        </div>
        <div className="destination-grid">
          {destinations.slice(0, 3).map(d => (
            <Link
              href={`/destinations#${encodeURIComponent(d.id)}`}
              key={d.id}
              className="destination-card"
            >
              <div className="destination-photo">
                <img src={d.image} alt={d.place} loading="lazy" />
                <span className="photo-tag">{d.tag}</span>
                <span className="circle-arrow">
                  <ArrowUpRight size={21} />
                </span>
              </div>
              <span className="eyebrow">{d.place}</span>
              <h3>{d.name}</h3>
              <p>{d.description}</p>
            </Link>
          ))}
        </div>
      </section>
      <section className="slow-section">
        <div className="wrap slow-inner">
          <div className="slow-photo">
            <img
              src="/images/chengdu.jpg"
              alt="Illuminated Anshun Bridge reflected in Chengdu’s river"
              loading="lazy"
            />
            <div className="slow-photo-note">
              <Leaf size={19} />
              <span>
                More than a holiday.
                <br />
                <strong>A different everyday.</strong>
              </span>
            </div>
          </div>
          <div className="slow-copy">
            <span className="eyebrow">STAY A LITTLE LONGER</span>
            <h2>
              A month away.
              <br />A place to <em>feel at home.</em>
            </h2>
            <p>
              Morning walks. Your favourite teahouse. Time to just be. Explore a
              slower stay in Chengdu or Dujiangyan, with the comforts that
              matter to you.
            </p>
            <ul className="check-list">
              <li>
                <Check /> A stable base, fewer packing days
              </li>
              <li>
                <Check /> Kitchen, laundry & accessibility preferences
              </li>
              <li>
                <Check /> Optional outings, not a daily tour schedule
              </li>
            </ul>
            <Link className="button outline" href="/long-stays">
              Explore longer stays <ArrowUpRight size={17} />
            </Link>
            <small>
              Accommodation and entry permission confirmed individually.
            </small>
          </div>
        </div>
      </section>
      <section className="section wrap services-section">
        <div>
          <span className="eyebrow">THE DETAILS, THOUGHT THROUGH</span>
          <h2>
            You choose the moments.
            <br />
            We help shape the journey.
          </h2>
          <p>
            Choose the support you want —<br />
            and leave room for the unexpected good bits.
          </p>
          <Link className="text-link" href="/plan">
            See services & build a budget <ArrowRight size={17} />
          </Link>
        </div>
        <div className="service-mini-grid">
          {[
            {
              icon: Plane,
              name: "Arrive with ease",
              text: "Chengdu airport transfers & private transport.",
            },
            {
              icon: Route,
              name: "Explore your way",
              text: "Tailored routes, guides, rail & attraction planning.",
            },
            {
              icon: HomeIcon,
              name: "Stay comfortably",
              text: "Hotels, guesthouses & longer-stay homes.",
            },
            {
              icon: Users,
              name: "Feel understood",
              text: "Family pace, dining preferences & room needs.",
            },
          ].map(s => (
            <div key={s.name}>
              <s.icon size={27} strokeWidth={1.3} />
              <h3>{s.name}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="how-section">
        <div className="wrap">
          <span className="eyebrow">SIMPLE FROM THE START</span>
          <h2>A journey in three little steps.</h2>
          <div className="steps">
            {[
              [
                "01",
                "Tell us your kind of trip",
                "Choose your dates, people and the services you’d like.",
              ],
              [
                "02",
                "See an illustrative budget",
                "Get an instant sample breakdown, then send your request.",
              ],
              [
                "03",
                "Make a plan, together",
                "We contact you, refine the details and confirm a final quote.",
              ],
            ].map(([n, t, p]) => (
              <div key={n}>
                <span>{n}</span>
                <h3>{t}</h3>
                <p>{p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section wrap faq-section">
        <div>
          <span className="eyebrow">A LITTLE CLARITY</span>
          <h2>
            Before you
            <br />
            pack your bags.
          </h2>
          <p>
            Real people. Clear answers.
            <br />
            No surprises at checkout — there isn’t one.
          </p>
        </div>
        <div className="faq-list">
          {faqs.slice(0, 4).map(([q, a]) => (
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
      <CTA />
    </Layout>
  );
}
