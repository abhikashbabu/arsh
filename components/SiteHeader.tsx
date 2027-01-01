"use client";

import { LanguageSwitcher, useLanguage } from "@/components/LanguageProvider";
import { localizeReactTree } from "@/lib/localize-react";
import { publicGet } from "@/public/page-scripts/localized-api.js";
import type { Language } from "@/lib/language";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ARSH_AI_URL } from "@/lib/site-links";
import { getFacilityMenuIcon, getHeaderMenuIcon } from "@/lib/header-menu-icon";
import { HEADER_MENU_CACHE_TTL, headerMenuEntries, readHeaderMenuCache, storeHeaderMenuCache, type HeaderMenuData, type HeaderMenuEntry as MenuEntry, type HeaderMenuKind, type HeaderMenuSnapshot } from "@/lib/header-menu-cache";

const logo = "https://arshhospitals.com/wp-content/uploads/2021/12/Arsh-Logo-png-2-e1639235875839.png";

function MenuEntryIcon({ entry, kind = "specialities" }: { entry: MenuEntry; kind?: "specialities" | "facilities" }) {
  const icon = kind === "facilities" ? getFacilityMenuIcon(entry) : getHeaderMenuIcon(entry);
  return icon.url ? <img className="menu-entry-image api-icon-image" src={icon.url} alt="" width="22" height="22" loading="lazy" /> : <i className={`${icon.className} api-icon-glyph`} aria-hidden="true" />;
}

function DrawerChevron() {
  return <span className="dacc-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg></span>;
}

function MenuPanel({ kind, close, specialities, facilities }: { kind: "specialities" | "facilities"; close: () => void; specialities: MenuEntry[]; facilities: MenuEntry[] }) {
  const {language} = useLanguage();
  const isSpeciality = kind === "specialities";
  const entries = isSpeciality ? specialities : facilities;
  return localizeReactTree((
    <div className="arsh-menu-panel open" onClick={(event) => { if ((event.target as HTMLElement).closest("a")) close(); }}>
      <div className="wrap arsh-menu-inner">
        <aside className="arsh-menu-summary">
          <span className="arsh-menu-count">{entries.length} {isSpeciality ? "departments" : entries.length === 1 ? "facility" : "facilities"}</span>
          <h3>{isSpeciality ? "Specialities" : "Facilities"}</h3>
          <p>{isSpeciality ? "Explore departments and find the right specialist for your care." : "Explore the hospital’s facilities, services and patient support."}</p>
          <Link className="btn btn-arsh" href={isSpeciality ? "/specialities" : "/facilities"} onClick={close}>Explore all {isSpeciality ? "specialities" : "facilities"}</Link>
          <Link className="arsh-menu-doctors" href="/doctors" onClick={close}>Find a doctor <i className="bi bi-arrow-right" /></Link>
        </aside>
        <div className="arsh-menu-grid">
          {entries.map((entry) => <Link className="arsh-menu-item" href={`/${isSpeciality ? "specialities" : "facilities"}/${encodeURIComponent(entry.slug)}`} key={`${entry.id}-${entry.slug}`} onClick={close}><span className="arsh-menu-icon"><MenuEntryIcon entry={entry} kind={kind} /></span><span><b>{entry.title || entry.name || entry.slug}</b></span></Link>)}
        </div>
      </div>
    </div>
  ), language);
}

export function SiteHeader({ initialMenu, initialLanguage = "en" }: { initialMenu: HeaderMenuData; initialLanguage?: Language }) {
  const {language} = useLanguage();
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<"specialities" | "facilities" | null>(null);
  const [openDrawer, setOpenDrawer] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<"specialities" | "facilities" | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [specialities, setSpecialities] = useState<MenuEntry[]>(initialMenu.specialities ?? []);
  const [facilities, setFacilities] = useState<MenuEntry[]>(initialMenu.facilities ?? []);

  useEffect(() => {
    let active = true, refreshing = false;
    const controller = new AbortController();
    let storage: Storage | null = null;
    try { storage = window.sessionStorage; } catch { /* Cache is optional. */ }
    const kinds: HeaderMenuKind[] = ["specialities", "facilities"];
    const snapshots: Record<HeaderMenuKind, HeaderMenuSnapshot | null> = { specialities: null, facilities: null };
    const update = (kind: HeaderMenuKind, items: MenuEntry[]) => kind === "specialities" ? setSpecialities(items) : setFacilities(items);
    for (const kind of kinds) {
      const seed = initialLanguage === language ? initialMenu[kind] : null;
      snapshots[kind] = seed !== null ? { items: seed, savedAt: Date.now() } : storage ? readHeaderMenuCache(storage, kind, language) : null;
      const snapshot = snapshots[kind];
      if (!snapshot) update(kind, initialMenu[kind] || []); // Available English items stay usable while the new language loads.
      if (snapshot) {
        update(kind, snapshot.items);
        if (storage) storeHeaderMenuCache(storage, kind, snapshot, language);
      }
    }
    const refresh = async () => {
      if (refreshing || !active) return;
      refreshing = true;
      await Promise.all(kinds.map(async kind => {
        const snapshot = snapshots[kind];
        if (snapshot && Date.now() - snapshot.savedAt < HEADER_MENU_CACHE_TTL) return;
        try {
          const payload = await publicGet(`/api/ci4/${kind}`, {}, {signal:controller.signal});
          if (!active || !Array.isArray(payload?.data)) return;
          const next = { items: headerMenuEntries(payload.data, kind), savedAt: Date.now() };
          snapshots[kind] = next;
          update(kind, next.items);
          if (storage) storeHeaderMenuCache(storage, kind, next, language);
        } catch { /* Keep the last successful menu during an API/network failure. */ }
      }));
      refreshing = false;
    };
    void refresh();
    const timer = window.setInterval(refresh, HEADER_MENU_CACHE_TTL);
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { active = false; controller.abort(); window.clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [initialMenu, initialLanguage, language]);

  useEffect(() => {
    document.body.classList.toggle("drawer-open", openDrawer);
    return () => document.body.classList.remove("drawer-open");
  }, [openDrawer]);

  useEffect(() => {
    document.body.style.overflow = searchOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [searchOpen]);

  useEffect(() => {
    setOpenMenu(null);
    setOpenDrawer(false);
    setOpenAccordion(null);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpenMenu(null); setOpenDrawer(false); setSearchOpen(false); }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, []);

  const isSpecialities = pathname.startsWith("/specialities") || pathname.startsWith("/orthopedic-doctor");
  const isFacilities = pathname.startsWith("/facilities") || pathname.startsWith("/angiography");
  const closeMenus = () => setOpenMenu(null);
  const closeDrawer = () => setOpenDrawer(false);
  const toggleAccordion = (kind: "specialities" | "facilities") => setOpenAccordion((value) => value === kind ? null : kind);

  return localizeReactTree((
    <>
      <a id="arsh-ai-strip" href={ARSH_AI_URL} target="_blank" rel="noopener noreferrer" aria-label="Visit www.arshhospitals.ai (opens in a new tab)">
        <span className="ai-strip-track" aria-hidden="true">
          {[0, 1].map(group => <span className="ai-strip-group" key={group}>
            {[0, 1, 2, 3].map(item => <span key={item}>www.arshhospitals.ai <span className="ai-strip-arrow">↗</span></span>)}
          </span>)}
        </span>
      </a>
      <header id="arsh-site-header" className="site-header" onMouseLeave={closeMenus}>
        <div className="wrap">
          <Link className="logo" href="/"><img src={logo} alt="ARSH Super Speciality Hospital" /></Link>
          <nav className="main-nav" aria-label="Main navigation">
            <Link className={pathname === "/" ? "active" : ""} href="/">Home</Link>
            <Link className={pathname === "/about" ? "active" : ""} href="/about">About</Link>
            <button className={`mega-trigger${isSpecialities ? " active" : ""}`} type="button" aria-expanded={openMenu === "specialities"} onMouseEnter={() => setOpenMenu("specialities")} onClick={() => setOpenMenu("specialities")}>Specialities <i className="bi bi-chevron-down" /></button>
            <Link className={pathname.startsWith("/doctors") ? "active" : ""} href="/doctors">Doctors</Link>
            <button className={`mega-trigger${isFacilities ? " active" : ""}`} type="button" aria-expanded={openMenu === "facilities"} onMouseEnter={() => setOpenMenu("facilities")} onClick={() => setOpenMenu("facilities")}>Facilities <i className="bi bi-chevron-down" /></button>
            <Link className={pathname === "/patient-stories" ? "active" : ""} href="/patient-stories">Patient Stories</Link>
            <Link className={pathname.startsWith("/news-media") ? "active" : ""} href="/news-media">News &amp; Events</Link>
            <Link className={pathname === "/contact" ? "active" : ""} href="/contact">Contact</Link>
          </nav>
          <button className="search-btn" id="searchBtn" type="button" aria-label="Search" aria-expanded={searchOpen} aria-controls="searchModal" onClick={() => setSearchOpen(true)}><i className="bi bi-search" /></button>
          <a className="header-emergency" href="tel:+917321831111" aria-label="Call 24x7 emergency at +91 73218 31111"><i className="bi bi-telephone-fill" /><span><small>24x7 Emergency</small>+91 73218 31111</span></a>
          <Link className="btn btn-arsh header-cta" href="/book-appointment"><i className="bi bi-calendar2-check me-1" />Book Appointment</Link>
          <button className="menu-btn" id="menuBtn" type="button" aria-label="Open menu" aria-expanded={openDrawer} aria-controls="drawer" onClick={() => setOpenDrawer(true)}><i className="bi bi-list" /></button>
        </div>
        {!openDrawer && <LanguageSwitcher />}
        {(openMenu === "specialities" || openMenu === "facilities") && <MenuPanel kind={openMenu} close={closeMenus} specialities={specialities} facilities={facilities} />}
      </header>

      <div className={`sm${searchOpen ? " open" : ""}`} id="searchModal" role="dialog" aria-modal="true" aria-label="Search ARSH" onClick={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
        <div className="sm-box">
          <div className="sm-head"><h2>Search ARSH</h2><button className="sm-close" id="searchClose" type="button" aria-label="Close search" onClick={() => setSearchOpen(false)}><i className="bi bi-x-lg" /></button></div>
          <form role="search" action="/search" method="get"><div className="input-group"><span className="input-group-text"><i className="bi bi-search" /></span><input className="form-control" id="searchInput" type="search" name="q" placeholder="Search doctors, specialities or services" autoComplete="off" /><button className="btn btn-arsh" type="submit">Search</button></div></form>
          <div className="sm-chips">{["Cardiology", "Orthopaedics", "Neurology", "Emergency", "Book appointment"].map((term) => <button type="button" key={term} onClick={() => { const input = document.getElementById("searchInput") as HTMLInputElement | null; if (input) { input.value = term; input.focus(); } }}>{term}</button>)}</div>
        </div>
      </div>

      <div className="scrim" id="scrim" onClick={closeDrawer} />
      <aside className="drawer" id="drawer" aria-label="Mobile menu" aria-hidden={!openDrawer}>
        <div className="drawer-top"><img src={logo} alt="ARSH" /><button className="drawer-close" id="drawerClose" type="button" aria-label="Close menu" onClick={closeDrawer}><i className="bi bi-x-lg" /></button></div>
        {openDrawer && <div className="drawer-language"><div className="drawer-language-label"><i className="bi bi-translate" aria-hidden="true" /><span>Language / भाषा</span></div><LanguageSwitcher /></div>}
        <nav className="drawer-links">
          <Link href="/" onClick={closeDrawer}><i className="bi bi-house-door" />Home</Link>
          <Link href="/about" onClick={closeDrawer}><i className="bi bi-info-circle" />About</Link>
          <div className="ditem"><button className="dacc" type="button" aria-expanded={openAccordion === "specialities"} aria-controls="drawer-specialities" onClick={() => toggleAccordion("specialities")}><i className="bi bi-heart-pulse" /><span className="dacc-label">Specialities ({specialities.length})</span><DrawerChevron /></button><div id="drawer-specialities" className={`dsub${openAccordion === "specialities" ? " open" : ""}`}><div><Link className="dall" href="/specialities" onClick={closeDrawer}>Explore all specialities</Link>{specialities.map((item) => <Link href={`/specialities/${encodeURIComponent(item.slug)}`} key={item.slug} onClick={closeDrawer}><span className="drawer-entry-icon"><MenuEntryIcon entry={item} /></span><span className="drawer-entry-label">{item.title || item.name || item.slug}</span></Link>)}</div></div></div>
          <Link href="/doctors" onClick={closeDrawer}><i className="bi bi-person-badge" />Doctors</Link>
          <div className="ditem"><button className="dacc" type="button" aria-expanded={openAccordion === "facilities"} aria-controls="drawer-facilities" onClick={() => toggleAccordion("facilities")}><i className="bi bi-hospital" /><span className="dacc-label">Facilities ({facilities.length})</span><DrawerChevron /></button><div id="drawer-facilities" className={`dsub${openAccordion === "facilities" ? " open" : ""}`}><div><Link className="dall" href="/facilities" onClick={closeDrawer}>Explore all facilities</Link>{facilities.map((item) => <Link href={`/facilities/${encodeURIComponent(item.slug)}`} key={item.slug} onClick={closeDrawer}><span className="drawer-entry-icon"><MenuEntryIcon entry={item} kind="facilities" /></span><span className="drawer-entry-label">{item.title || item.name || item.slug}</span></Link>)}</div></div></div>
          <Link href="/patient-stories" onClick={closeDrawer}><i className="bi bi-chat-heart" />Patient Stories</Link>
          <Link href="/news-media" onClick={closeDrawer}><i className="bi bi-newspaper" />News &amp; Events</Link>
          <Link href="/contact" onClick={closeDrawer}><i className="bi bi-telephone" />Contact</Link>
        </nav>
        <div className="drawer-foot"><a className="drawer-emerg" href="tel:+917321831111"><i className="bi bi-telephone-fill" /><span><small>24x7 Emergency</small>+91 73218 31111</span></a><Link className="btn btn-arsh w-100" href="/book-appointment" onClick={closeDrawer}><i className="bi bi-calendar2-check me-1" />Book Appointment</Link></div>
      </aside>
    </>
  ), language);
}
