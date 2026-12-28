import React, { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowRight,
  ArrowUpRight,
  Menu,
  X,
  Mountain,
  MessageCircle,
  Globe,
  HeartHandshake,
  MapPin,
} from "lucide-react";
import { BUSINESS_WHATSAPP, BUSINESS_EMAIL } from "@shared/travel";

export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <Link
      href="/"
      className={`wordmark ${light ? "light" : ""}`}
      aria-label="Nano Travel Planning home"
    >
      <span className="brand-mark">
        <Mountain size={25} strokeWidth={1.4} />
      </span>
      <span>
        <strong>
          nano<span className="brand-dot">.</span>
        </strong>
        <small>TRAVEL PLANNING</small>
      </span>
    </Link>
  );
}
export function Header() {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [location]);
  const links = [
    ["/destinations", "Discover Sichuan"],
    ["/journeys", "Our journeys"],
    ["/long-stays", "Long stays"],
    ["/about", "About nano"],
  ];
  return (
    <>
      <div className="topline">
        Thoughtful Sichuan journeys for families & slower travellers{" "}
        <span>
          <Globe size={12} /> English & Mandarin
        </span>
      </div>
      <header className="site-header">
        <div className="wrap nav-inner">
          <Wordmark />
          <nav
            className={open ? "nav-links open" : "nav-links"}
            aria-label="Main navigation"
          >
            {links.map(([url, label]) => (
              <Link
                key={url}
                href={url}
                className={location === url ? "active" : ""}
              >
                {label}
              </Link>
            ))}
          </nav>
          <Link className="button primary nav-cta" href="/plan">
            Plan my trip <ArrowUpRight size={17} />
          </Link>
          <button
            className="menu-toggle"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
    </>
  );
}
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-top">
        <div>
          <Wordmark light />
          <p>
            A little less rush.
            <br />A little more Sichuan.
          </p>
          <span className="footer-note">
            Family travel & long-stay planning
            <br />
            Chengdu round trips · Sichuan, China
          </span>
        </div>
        <div>
          <h4>Explore</h4>
          <Link href="/destinations">Discover Sichuan</Link>
          <Link href="/journeys">Our journeys</Link>
          <Link href="/long-stays">Long stays</Link>
          <Link href="/plan">Plan your trip</Link>
        </div>
        <div>
          <h4>Good to know</h4>
          <Link href="/about">About nano</Link>
          <Link href="/travel-notes">Travel notes & sources</Link>
          <Link href="/privacy">Privacy & contact consent</Link>
          <Link href="/admin">团队工作台</Link>
        </div>
        <div>
          <h4>Let’s talk about your trip</h4>
          <a href={BUSINESS_WHATSAPP} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={16} /> +65 8709 8891 <ArrowUpRight size={14} />
          </a>
          <a href={`mailto:${BUSINESS_EMAIL}`}>{BUSINESS_EMAIL}</a>
          <p className="footer-note">
            No online payment.
            <br />A conversation comes first.
          </p>
        </div>
      </div>
      <div className="wrap footer-bottom">
        <span>© {new Date().getFullYear()} Nano Travel Planning</span>
        <span>Made for meaningful time together.</span>
      </div>
    </footer>
  );
}
export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer />
      <a
        className="whatsapp-float"
        href={BUSINESS_WHATSAPP}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Nano on WhatsApp"
      >
        <MessageCircle size={23} />
        <span>Let’s chat</span>
      </a>
    </>
  );
}
export function PageIntro({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="page-intro wrap">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  );
}
export function CTA() {
  return (
    <section className="cta-band wrap">
      <div>
        <span className="eyebrow">YOUR SICHUAN, YOUR WAY</span>
        <h2>
          Good trips start with
          <br />a little conversation.
        </h2>
        <p>Tell us who’s coming and what a happy holiday looks like.</p>
      </div>
      <Link href="/plan" className="button primary">
        Let’s plan your trip <ArrowRight size={18} />
      </Link>
    </section>
  );
}
export function TrustStrip() {
  return (
    <div className="trust-strip wrap">
      <div>
        <HeartHandshake />
        <span>
          <strong>Made around your family</strong>
          <small>Your pace. Your preferences.</small>
        </span>
      </div>
      <div>
        <Globe />
        <span>
          <strong>English & Mandarin</strong>
          <small>A familiar voice along the way.</small>
        </span>
      </div>
      <div>
        <MapPin />
        <span>
          <strong>Chengdu, there and back</strong>
          <small>One easy starting point.</small>
        </span>
      </div>
      <div>
        <MessageCircle />
        <span>
          <strong>People, not a checkout</strong>
          <small>Talk first. Confirm together.</small>
        </span>
      </div>
    </div>
  );
}
