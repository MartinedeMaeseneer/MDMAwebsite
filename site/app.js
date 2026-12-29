/* MDMA rebuild — menu, banner, router and pages. Content comes from data.js (window.MDMA). */
(() => {
  "use strict";
  const D = window.MDMA;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const proj = Object.fromEntries(D.projects.map(p => [p.id, p]));
  const pub = Object.fromEntries(D.publications.map(p => [p.id, p]));
  const pdf = path => path ? `<div class="download"><a href="${esc(path)}" target="_blank" rel="noopener">download PDF</a></div>` : "";

  /* ------------------------------------------------------------ menu */
  const ABOUT = [
    { key: "profile", label: "Profile", href: "#profile" },
    { key: "team", label: "Team", drop: D.team.map(t => ({ href: `#team-${t.id}`, label: t.name, id: String(t.id) })) },
    { key: "awards", label: "Awards", href: "#awards", drop: D.competitiontypes.map(t => ({ href: `#awards-${t.id}`, label: t.name, id: String(t.id) })) },
    { key: "lectures", label: "Lectures & Conferences", href: "#lectures", drop: [{ href: "#lectures-1", label: "Abroad", id: "1" }, { href: "#lectures-2", label: "Belgium", id: "2" }] },
    { key: "exhibitions", label: "Exhibitions", href: "#exhibitions", drop: [{ href: "#exhibitions-1", label: "Abroad", id: "1" }, { href: "#exhibitions-2", label: "Belgium", id: "2" }] },
    { key: "publications", label: "Publications", href: "#publications", drop: [{ href: "#publications-1", label: "Abroad", id: "1" }, { href: "#publications-2", label: "Belgium", id: "2" }] },
    { key: "contact", label: "Contact", href: "#contact" },
  ];
  const PROJECTFILTERS = [{ id: "all", label: "All projects" }, { id: "realised", label: "Realisations" },
    ...D.categories.map(c => ({ id: String(c.id), label: c.name }))];

  function buildNav() {
    const nav = $("#nav");
    nav.innerHTML = `
      <a id="logo" href="#home"><img src="a/mdma_logo.gif" width="61" height="25" alt="MDMA"></a>
      <div id="menu">
        <a class="knop" data-k="news" href="#news">News</a>
        <a class="knop" data-k="about" href="#profile">About</a>
        <div class="submenu" id="aboutsub">${ABOUT.map(s => `
          <span style="position:relative">
            <a class="subknop" data-s="${s.key}" ${s.href ? `href="${s.href}"` : `href="#team-${D.team[0].id}"`}>${esc(s.label)}</a>
            ${s.drop ? `<div class="dropup" data-d="${s.key}" style="left:3px">${s.drop.map(d => `<a href="${d.href}" data-id="${d.id}">${esc(d.label)}</a>`).join("")}</div>` : ""}
          </span>`).join("")}
        </div>
        <a class="knop" data-k="essays" href="#essays">Essays</a>
        <span style="position:relative">
          <a class="knop" data-k="projects" href="#projects">Projects</a>
          <div class="dropup" data-d="projects" style="left:3px">${PROJECTFILTERS.map(f => `<a href="#projects-${f.id}" data-id="${f.id}">${esc(f.label)}</a>`).join("")}</div>
        </span>
      </div>`;
  }

  function setMenu(route) {
    const { page, arg } = route;
    const aboutPages = ABOUT.map(s => s.key);
    document.querySelectorAll(".knop").forEach(k => k.classList.toggle("actief", k.dataset.k === page && (page === "news" || page === "essays")));
    $("#aboutsub").classList.toggle("open", aboutPages.includes(page));
    document.querySelectorAll(".subknop").forEach(s => s.classList.toggle("actief", s.dataset.s === page));
    document.querySelectorAll(".dropup").forEach(d => {
      const open = d.dataset.d === page;
      d.classList.toggle("open", open);
      if (open) {
        const sel = arg || (page === "publications" ? null : d.querySelector("a")?.dataset.id);
        d.querySelectorAll("a").forEach(a => a.classList.toggle("gekozen", a.dataset.id === String(sel)));
      }
    });
    if (page === "projects") $(".knop[data-k=projects]").style.color = "";
  }

  /* ------------------------------------------------------------ banner: coloured windows sliding left, text running inside each */
  function buildBanner() {
    const track = $("#bannertrack");
    const block = () => {
      const b = document.createElement("div"); b.style.display = "flex";
      for (const it of D.banner) {
        const m = h(`<div class="marquee" style="width:${it.width || 300}px;background:${esc(it.bg)};color:${esc(it.color)}"><div class="mq"></div></div>`);
        m.firstChild.innerHTML = `<span>${esc(it.text)}</span>`;
        b.append(m);
      }
      return b;
    };
    for (let i = 0; i < 3; i++) track.append(block());
    const start = () => {
      track.querySelectorAll(".marquee").forEach(m => {
        const mq = m.firstChild, one = mq.firstChild.getBoundingClientRect().width;
        const copies = Math.ceil(m.clientWidth / one) + 1;
        mq.innerHTML = mq.firstChild.outerHTML.repeat(copies + 1);
        mq.animate([{ transform: "translateX(0)" }, { transform: `translateX(${-one}px)` }],
          { duration: one / 30 * 1000, iterations: Infinity });
      });
      const w = track.firstChild.getBoundingClientRect().width;
      track.animate([{ transform: "translateX(0)" }, { transform: `translateX(${-w}px)` }], { duration: 45000, iterations: Infinity });
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
  }

  /* ------------------------------------------------------------ pages */
  const view = $("#inhoud");
  let horizontal = false;

  function card(p) {
    const meta = [p.year, p.type, p.subtype].join(" - ");
    return `<a class="card" href="#project-${p.id}">
      <div class="foto">${p.cover ? `<img src="${p.cover}" alt="" loading="lazy">` : `<div class="leeg"></div>`}</div>
      <div class="titel">${esc(p.title)}</div>
      <div class="locatie">${esc(p.location)}</div>
      <div class="tekst">${esc(meta)}</div></a>`;
  }

  const rows3 = (items) => items.map(i => `<div class="rij rij3"><div class="k1">${i.c1}</div><div class="k2">${i.c2}</div><div class="k3">${i.c3}</div></div>`).join("");

  const pages = {
    home() {
      return `<div id="startfoto"><img src="${D.startphoto}" alt=""></div><div class="vullen"></div>`;
    },
    news() {
      horizontal = true;
      return `<div class="nieuws">${D.news.map(n => `<div class="nieuwsitem">
        ${n.image ? `<div class="foto"><img src="${n.image}" alt="" loading="lazy"></div>` : ""}
        <div class="tekst">${n.html}</div></div>`).join("")}</div>`;
    },
    profile() { return `<div class="tekstblok">${D.profile}</div>`; },
    team(arg) {
      const t = D.team.find(x => x.id === arg) || D.team[0];
      const sections = ["Education", "Position/Functions", "Position/Posts Held"];
      const col = (name, extra = []) => {
        const items = t.cv.filter(c => c.section === name).concat(extra);
        return `<div class="kolom"><div class="kolomhoofd">${esc(name)}</div>${items.map(c =>
          `<div class="item"><div class="marge">${esc(c.date)}</div><div class="tekst">${esc(c.text)}</div></div>`).join("")}</div>`;
      };
      const other = t.cv.filter(c => !sections.includes(c.section));
      return `<div class="teamhoofd">${esc(t.name)}</div><div class="teamrol">${esc(t.role)}</div>
        ${t.photo ? `<img src="${t.photo}" alt="" style="margin-bottom:20px">` : ""}
        ${t.cv.length ? `<div class="kolommen1">${col(sections[0])}${col(sections[1])}${col(sections[2], other)}</div>`
                      : `<div class="teamrol">No CV entries on file yet.</div>`}`;
    },
    awards(arg) {
      const type = Number(arg || D.competitiontypes[0].id);
      return rows3(D.awards.filter(a => a.type === type));
    },
    lectures(arg) {
      const f = Number(arg || 1);   // entries without a type are all abroad
      return rows3(D.lectures.filter(a => a.type === f || (f === 1 && a.type === 0)));
    },
    exhibitions(arg) {
      const f = Number(arg || 1);
      return rows3(D.exhibitions.filter(a => a.type === f));
    },
    publications(arg) {
      const list = arg ? D.publications.filter(p => p.type === Number(arg)) : D.publications;
      return list.map(p => `<div class="rij rij4"><div class="k1">${p.c1}</div><div class="k2">${p.c2}</div>
        <div class="k3">${p.c3}</div><div class="k4">${pdf(p.pdf)}</div></div>`).join("");
    },
    contact() {
      return `<div id="startfoto"><img src="${D.startphoto}" alt=""></div>
        <div id="adressen"><div id="adres1">${D.contact}</div>
        ${D.highlight.length > 4 ? `<div id="adres2">${D.highlight}</div>` : ""}
        <div id="startlogo"><a href="http://www.bruxelles-export.be/" target="_blank" rel="noopener">Realized with the support of Brussels Export</a></div></div>
        <div class="vullen"></div>`;
    },
    essays() {
      horizontal = true;
      return `<div class="strip">${D.essays.map(e => `<div class="card essay">
        <div class="foto">${e.image ? `<img src="${e.image}" alt="" loading="lazy">` : `<div class="leeg"></div>`}</div>
        <div class="titel">${esc(e.title)}</div><div class="locatie">${esc(e.date)}</div>${pdf(e.pdf)}</div>`).join("")}</div>`;
    },
    projects(arg) {
      horizontal = true;
      const f = arg || "all";
      const list = D.projects.filter(p => f === "all" || (f === "realised" ? p.realised : String(p.category) === f));
      return `<div class="strip">${list.map(card).join("")}</div>`;
    },
  };

  /* ------------------------------------------------------------ project overlay */
  let lastList = "#projects";

  function truncate(html, limit) {
    const full = document.createElement("div"); full.innerHTML = html;
    if (full.textContent.length <= limit) return null;
    const short = full.cloneNode(true);
    const walk = document.createTreeWalker(short, NodeFilter.SHOW_TEXT);
    let n, count = 0;
    while ((n = walk.nextNode())) {
      if (count + n.length >= limit) {
        let off = limit - count; const sp = n.data.lastIndexOf(" ", off); if (sp > 0) off = sp;
        const r = document.createRange(); r.setStart(n, off); r.setEnd(short, short.childNodes.length); r.deleteContents();
        const dots = document.createElement("span"); dots.className = "puntjes"; dots.textContent = " [...]";
        n.after(dots);
        return short.innerHTML;
      }
      count += n.length;
    }
    return short.innerHTML;
  }

  function project(id, tab) {
    const p = proj[id];
    const el = $("#detail");
    if (!p) { el.innerHTML = `<div class="project_inhoud"><div class="project_hoofd"><div class="project_titel">Project not found</div></div></div>`; return; }
    const info = tab === "info";
    el.innerHTML = `<div class="project_inhoud">
      <div class="project_hoofd">
        <div class="project_titel">${esc(p.title)}</div>
        <div class="project_toggle">
          <a href="#project-${p.id}"><img src="a/${info ? "gallery" : "gallery_pijl"}.gif" data-over="${info ? "a/gallery_over.gif" : ""}" width="70" height="16" alt="Gallery"></a>
          <a href="#info-${p.id}"><img src="a/${info ? "projectinfo_pijl" : "projectinfo"}.gif" data-over="${info ? "" : "a/projectinfo_over.gif"}" width="70" height="16" alt="Project info"></a>
        </div>
        <a class="project_close" href="${lastList}"><img src="a/close.gif" data-over="a/close_over.gif" width="66" height="27" alt="Close"></a>
      </div>
      <div id="project_detail_inhoud"></div></div>`;
    const title = $(".project_titel", el);
    if (title.scrollWidth > title.clientWidth) Object.assign(title.style, { fontSize: "24px", lineHeight: "25px", marginTop: "20px", whiteSpace: "normal", maxHeight: "52px" });
    const body = $("#project_detail_inhoud", el);
    info ? projectInfo(p, body) : gallery(p, body);
  }

  function gallery(p, body) {
    if (!p.gallery.length) { body.innerHTML = `<div class="geenfotos">No photos for this project yet.</div>`; return; }
    let i = 0, page = 0;
    const per = 6.9, step = 117;
    body.innerHTML = `
      <div id="grotefoto">
        <img class="pijl l" src="a/gallerypijlgroot_links.gif" data-over="a/gallerypijlgroot_links_over.gif" width="27" height="52" alt="Previous">
        <div id="fotokader"><img alt=""></div>
        <img class="pijl r" src="a/gallerypijlgroot_rechts.gif" data-over="a/gallerypijlgroot_rechts_over.gif" width="27" height="52" alt="Next">
      </div>
      <div id="onderschrift"></div>
      <div id="thumbnail_balk" class="${p.gallery.length > 6 ? "vol" : ""}">
        <img class="pijl l" src="a/gallerypijlklein_links.gif" data-over="a/gallerypijlklein_links_over.gif" width="10" height="21" alt="">
        <div class="thumbnails"><div class="thumbnailschuiver">${p.gallery.map((g, k) =>
          `<div class="thumbnail" data-i="${k}"><img src="${g}" alt="" loading="lazy"></div>`).join("")}</div></div>
        <img class="pijl r" src="a/gallerypijlklein_rechts.gif" data-over="a/gallerypijlklein_rechts_over.gif" width="10" height="21" alt="">
      </div>`;
    const big = $("#fotokader img", body), schuiver = $(".thumbnailschuiver", body);
    const maxPage = Math.max(0, Math.ceil((p.gallery.length - per) / 6));
    const show = k => {
      i = (k + p.gallery.length) % p.gallery.length;
      big.src = p.gallery[i];
      $("#onderschrift", body).textContent = (p.captions || [])[i] || "";
      body.querySelectorAll(".thumbnail").forEach(t => t.classList.toggle("gekozen", Number(t.dataset.i) === i));
      const want = Math.min(maxPage, Math.floor(i / 6)); if (want !== page) { page = want; slide(); }
      const nxt = new Image(); nxt.src = p.gallery[(i + 1) % p.gallery.length];
    };
    const slide = () => { schuiver.style.transform = `translateX(${-page * 6 * step}px)`; };
    $("#grotefoto .pijl.l", body).onclick = () => show(i - 1);
    $("#grotefoto .pijl.r", body).onclick = () => show(i + 1);
    big.onclick = () => show(i + 1);
    $("#thumbnail_balk .pijl.l", body).onclick = () => { page = Math.max(0, page - 1); slide(); };
    $("#thumbnail_balk .pijl.r", body).onclick = () => { page = Math.min(maxPage, page + 1); slide(); };
    schuiver.onclick = e => { const t = e.target.closest(".thumbnail"); if (t) show(Number(t.dataset.i)); };
    keyHandler = e => { if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); if (e.key === "Escape") location.hash = lastList; };
    show(0);
  }

  function projectInfo(p, body) {
    // the original cut the raw HTML at 710 characters (PHP wordwrap); reproduce that cut in visible-text terms
    const raw = p.description, sp = raw.length > 710 ? raw.lastIndexOf(" ", 710) : -1;
    const tmp = document.createElement("div"); tmp.innerHTML = sp > 0 ? raw.slice(0, sp).replace(/<[^>]*$/, "") : raw;
    const short = sp > 0 ? truncate(raw, tmp.textContent.length) : null;
    const pubs = p.publications.map(id => pub[id]).filter(Boolean);
    const cols = p.details;
    const hasDetails = cols.some(c => c.length);
    body.innerHTML = `
      <div class="blok">
        <div class="deel">Project description</div>
        <div class="tekst"><div class="omschrijving">${short || p.description || `<span class="puntjes">No description yet.</span>`}</div>
          ${short ? `<div class="meer">READ MORE</div><div class="minder" style="display:none">LESS</div>` : ""}
          ${pdf(p.pdf)}</div>
        ${p.gallery[0] ? `<div class="foto"><img src="${p.gallery[0]}" alt=""></div>` : ""}
      </div>
      ${pubs.length ? `<div class="blok"><div class="deel">Publications</div>
        <div id="publicatie_balk">
          ${pubs.length > 3 ? `<img class="pijl l" src="a/gallerypijlklein_links.gif" data-over="a/gallerypijlklein_links_over.gif" alt=""><img class="pijl r" src="a/gallerypijlklein_rechts.gif" data-over="a/gallerypijlklein_rechts_over.gif" alt="">` : ""}
          <div class="publicatie_fotos"><div class="publicatie_schuiver">${pubs.map(q => `<div class="publicatie_thumbnail">
            <div class="cover${q.cover ? "" : " leeg"}">${q.cover ? `<img src="${q.cover}" alt="" loading="lazy">` : ""}</div>
            <div class="publicatie_info">${esc(q.title)}<br>${esc(q.subtitle)}${pdf(q.pdf)}</div></div>`).join("")}</div></div>
        </div></div>` : ""}
      ${hasDetails ? `<div class="blok"><div class="deel">Technical details</div><div class="technicaldetails">${cols.map(c =>
        `<div class="kolom">${c.map(([k, v]) => `<div class="item"><strong>${esc(k)}</strong><br>${v}</div>`).join("")}</div>`).join("")}</div></div>` : ""}`;
    if (short) {
      const om = $(".omschrijving", body), meer = $(".meer", body), minder = $(".minder", body);
      meer.onclick = () => { om.innerHTML = p.description; meer.style.display = "none"; minder.style.display = "block"; };
      minder.onclick = () => { om.innerHTML = short; minder.style.display = "none"; meer.style.display = "block"; };
    }
    if (pubs.length > 3) {
      let k = 0; const s = $(".publicatie_schuiver", body), max = pubs.length - 3;
      const go = d => { k = Math.max(0, Math.min(max, k + d)); s.style.transform = `translateX(${-k * 314}px)`; };
      $("#publicatie_balk .pijl.l", body).onclick = () => go(-1);
      $("#publicatie_balk .pijl.r", body).onclick = () => go(1);
    }
    keyHandler = e => { if (e.key === "Escape") location.hash = lastList; };
  }

  /* ------------------------------------------------------------ router */
  let keyHandler = null;
  document.addEventListener("keydown", e => keyHandler && keyHandler(e));

  function parse() {
    let hash = decodeURIComponent(location.hash || "");
    // links from the old site: #/project_gallery/?id=46&t=project_detail, #/projects/?filter=0_realised&t=inhoud, ...
    const old = hash.match(/^#\/(\w+)\/\?(.*)$/);
    if (old) {
      const q = new URLSearchParams(old[2]), id = q.get("id"), filter = q.get("filter");
      const map = { project_gallery: `#project-${id}`, project_info: `#info-${id}`, nieuws: "#news" };
      hash = map[old[1]] || `#${old[1]}${filter ? "-" + filter.replace("0_realised", "realised").replace(/^0$/, "all") : (id ? "-" + id : "")}`;
      history.replaceState(null, "", hash);
    } else if (hash.startsWith("#/")) {            // earlier prototype style #/a/b
      hash = "#" + hash.slice(2).split("/").filter(Boolean).join("-");
      history.replaceState(null, "", hash);
    }
    // "#project-2002-canopy-house": the page name ends at the first dash, the rest is the item's name
    const body = hash.replace(/^#/, ""), cut = body.indexOf("-");
    let page = cut < 0 ? body : body.slice(0, cut), arg = cut < 0 ? undefined : body.slice(cut + 1), sub;
    if (page === "info") { page = "project"; sub = "info"; }
    if (page === "project" && /^\d+-info$/.test(arg || "")) { arg = arg.slice(0, -5); sub = "info"; }  // early prototype links
    const L = D.legacy || {};   // numbers used by the old site -> current names
    if (page === "project" && L.projects && L.projects[arg]) {
      arg = L.projects[arg]; history.replaceState(null, "", `#${sub ? "info" : "project"}-${arg}`);
    }
    if (page === "team" && L.team && L.team[arg]) { arg = L.team[arg]; history.replaceState(null, "", `#team-${arg}`); }
    return { page: page || "home", arg, sub };
  }

  function route() {
    const r = parse();
    keyHandler = null;
    if (r.page === "project") {
      document.body.classList.add("detail");
      project(r.arg, r.sub);
      window.scrollTo(0, 0);
      return;
    }
    document.body.classList.remove("detail");
    $("#detail").innerHTML = "";
    horizontal = false;
    const fn = pages[r.page] || pages.home;
    view.innerHTML = fn(r.arg);
    document.body.classList.toggle("horizontaal", horizontal);
    if (["projects", "essays", "news"].includes(r.page) || r.page === "home") lastList = location.hash || "#home";
    if (r.page === "projects") lastList = location.hash;
    setMenu(r);
    document.title = "Martine De Maeseneer Architects" + (r.page !== "home" ? " › " + r.page[0].toUpperCase() + r.page.slice(1) : "");
    window.scrollTo(0, 0);
  }

  // rollover images (the original swapped GIFs on hover)
  document.addEventListener("mouseover", e => { const t = e.target; if (t.dataset && t.dataset.over) { t.dataset.out = t.src; t.src = t.dataset.over; } });
  document.addEventListener("mouseout", e => { const t = e.target; if (t.dataset && t.dataset.out) { t.src = t.dataset.out; delete t.dataset.out; } });

  // on the sideways pages, a normal mouse wheel scrolls sideways
  window.addEventListener("wheel", e => {
    if (!document.body.classList.contains("horizontaal") || document.body.classList.contains("detail")) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { window.scrollBy(e.deltaY, 0); e.preventDefault(); }
  }, { passive: false });

  buildNav();
  buildBanner();
  window.addEventListener("hashchange", route);
  route();
})();
