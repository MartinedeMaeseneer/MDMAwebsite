"""Build the MDMA website from the content files.

    python build/build.py            -> writes the finished site into dist/

Reads   content/**.json   (edited with Pages CMS)
        media/photos/*    media/documents/*.pdf
        site/             (page template: index.html, style.css, app.js, fonts, interface graphics)
Writes  dist/             index.html ... + data.js + img/ + pdf/

Missing photos or PDFs never stop the build: they are reported and left out.
"""
import glob, hashlib, html, json, os, re, shutil, sys

from PIL import Image, ImageCms, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, "dist")
warnings = []

# sizes: (max width, max height, jpeg quality)
SIZES = {"g": (806, 560, 82),     # gallery photo
         "m": (420, 314, 82),     # project list card (shown at 210x157)
         "t": (720, 720, 82),     # news, essays, covers, portraits
         "h": (1420, 1100, 80)}   # homepage photo (shown 710 wide)


def load(collection):
    items = []
    for path in sorted(glob.glob(os.path.join(ROOT, "content", collection, "*.json"))):
        try:
            with open(path, encoding="utf8") as fh:
                d = json.load(fh)
        except Exception as e:
            warnings.append(f"could not read {os.path.relpath(path, ROOT)}: {e}")
            continue
        d["_slug"] = os.path.splitext(os.path.basename(path))[0]
        items.append(d)
    num = lambda v: float(v) if isinstance(v, (int, float)) or re.fullmatch(r"-?\d+(\.\d+)?", str(v or "")) else 1e9
    return sorted(items, key=lambda d: (num(d.get("order")), d["_slug"]))


def page(name):
    with open(os.path.join(ROOT, "content", "pages", name + ".json"), encoding="utf8") as fh:
        return json.load(fh)


def src_path(field_value):
    """'/media/photos/x.jpg' (as stored by Pages CMS) -> absolute repository path."""
    return os.path.join(ROOT, str(field_value).lstrip("/")) if field_value else None


_done = {}


def image(value, size):
    """Resize a stored photo into dist/img/<size>/; return the site-relative URL or None."""
    p = src_path(value)
    if not p:
        return None
    if not os.path.isfile(p):
        warnings.append(f"photo not found: {value}")
        return None
    key = (p, size)
    if key in _done:
        return _done[key]
    with open(p, "rb") as fh:
        digest = hashlib.sha1(fh.read()).hexdigest()[:12]
    name = f"{os.path.splitext(os.path.basename(p))[0][:60]}-{digest}.jpg"
    out = os.path.join(DIST, "img", size, name)
    if not os.path.isfile(out):
        try:
            im = Image.open(p)
            im = ImageOps.exif_transpose(im)
            icc = im.info.get("icc_profile")
            if icc:   # convert camera / Adobe RGB photos to sRGB once
                try:
                    im = ImageCms.profileToProfile(im.convert("RGB"), ImageCms.ImageCmsProfile(__import__("io").BytesIO(icc)),
                                                   ImageCms.createProfile("sRGB"), outputMode="RGB")
                except Exception:
                    pass
            if im.mode in ("RGBA", "LA", "P"):
                im = im.convert("RGBA")
                bg = Image.new("RGB", im.size, (255, 255, 255))
                bg.paste(im, mask=im.split()[-1])
                im = bg
            im = im.convert("RGB")
            w, h, q = SIZES[size]
            im.thumbnail((w, h), Image.Resampling.LANCZOS)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            im.save(out, "JPEG", quality=q, progressive=True)
        except Exception as e:
            warnings.append(f"could not process photo {value}: {e}")
            return None
    _done[key] = f"img/{size}/{name}"
    return _done[key]


def pdf(value):
    p = src_path(value)
    if not p:
        return None
    if not os.path.isfile(p):
        warnings.append(f"PDF not found: {value}")
        return None
    out = os.path.join(DIST, "pdf", os.path.basename(p))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    if not os.path.isfile(out):
        shutil.copyfile(p, out)
    return "pdf/" + os.path.basename(p)


def lines(text):
    """Plain multi-line text -> escaped HTML with <br>."""
    return "<br>".join(html.escape(l.strip()) for l in str(text or "").splitlines() if l.strip())


def s(v):
    return str(v or "").strip()


def main():
    # start from a clean dist/, but keep already-resized photos (dist/img) to save time
    if os.path.isdir(DIST):
        for name in os.listdir(DIST):
            if name != "img":
                path = os.path.join(DIST, name)
                shutil.rmtree(path) if os.path.isdir(path) else os.remove(path)
    shutil.copytree(os.path.join(ROOT, "site"), DIST, dirs_exist_ok=True)

    C = {}
    banner = page("banner").get("items") or []
    C["banner"] = [{"text": s(b.get("text")), "width": int(b.get("width") or 300),
                    "color": s(b.get("text_colour")) or "white", "bg": s(b.get("background")) or "#5b5b5b"} for b in banner]

    contact = page("contact")
    C["contact"] = contact.get("address", "")
    C["highlight"] = contact.get("highlight", "")
    C["startphoto"] = image(contact.get("homepage_photo"), "h")

    C["profile"] = page("profile").get("text", "")

    cat_names = ["Houses and housing", "Offices and commercial", "Public buildings"]
    C["categories"] = [{"id": i + 1, "name": n} for i, n in enumerate(cat_names)]
    region = {"Abroad": 1, "Belgium": 2}

    # publications first: projects list the ones that point at them
    C["publications"], pubs_by_project = [], {}
    for q in load("publications"):
        item = {"id": q["_slug"], "type": region.get(s(q.get("region")), 0), "project": s(q.get("project")),
                "title": s(q.get("title")), "subtitle": s(q.get("subtitle")),
                "c1": q.get("column1", ""), "c2": q.get("column2", ""), "c3": q.get("column3", ""),
                "cover": image(q.get("cover"), "t"), "pdf": pdf(q.get("pdf"))}
        C["publications"].append(item)
        if item["project"]:
            pubs_by_project.setdefault(item["project"], []).append(item["id"])

    detail_cols = [[("client", "client"), ("architectural design", "architectural_design"), ("architect", "architect"),
                    ("project architect", "project_architect")],
                   [("design team", "design_team"), ("other collaborators", "other_collaborators"),
                    ("engineers and specialists", "engineers_specialists")],
                   [("realisation", "realisation"), ("building costs", "building_costs"), ("surface area", "surface_area")]]
    C["projects"], legacy = [], {"projects": {}, "team": {}}
    for p in load("projects"):
        if p.get("draft"):
            continue
        photos = [ph for ph in (p.get("photos") or []) if isinstance(ph, dict) and ph.get("image")]
        gallery, captions = [], []
        for ph in photos:
            g = image(ph["image"], "g")
            if g:
                gallery.append(g)
                captions.append(" · ".join(x for x in (s(ph.get("caption")), s(ph.get("credit")) and "photo: " + s(ph.get("credit"))) if x))
        cover = next(filter(None, (image(ph["image"], "m") for ph in photos[:3])), None)
        cat = s(p.get("category"))
        C["projects"].append({
            "id": p["_slug"], "title": s(p.get("title")), "category": cat_names.index(cat) + 1 if cat in cat_names else 0,
            "location": s(p.get("location")), "year": s(p.get("year")), "type": s(p.get("type")),
            "subtype": s(p.get("subtype")), "realised": bool(p.get("realised")),
            "description": p.get("description", "") or "",
            "details": [[[label, lines(p.get(key))] for label, key in col if s(p.get(key))] for col in detail_cols],
            "cover": cover, "gallery": gallery, "captions": captions, "pdf": pdf(p.get("pdf")),
            "publications": pubs_by_project.get(p["_slug"], [])})
        if p.get("legacy_id"):
            legacy["projects"][str(p["legacy_id"])] = p["_slug"]

    C["essays"] = [{"id": e["_slug"], "title": s(e.get("title")), "date": s(e.get("when")),
                    "image": image(e.get("image"), "t"), "pdf": pdf(e.get("pdf"))} for e in load("essays")]
    C["news"] = [{"id": n["_slug"], "html": n.get("text", ""), "image": image(n.get("image"), "t")}
                 for n in load("news") if s(n.get("text"))]

    kinds = ["Awards/acknowledgements", "Competitions", "Open calls", "Selections"]
    C["competitiontypes"] = [{"id": i + 1, "name": k} for i, k in enumerate(kinds)]
    rows = lambda coll, key, table: [{"id": a["_slug"], "type": table.get(s(a.get(key)), 0),
                                      "c1": a.get("column1", ""), "c2": a.get("column2", ""), "c3": a.get("column3", "")}
                                     for a in load(coll)]
    C["awards"] = rows("awards", "kind", {k: i + 1 for i, k in enumerate(kinds)})
    C["lectures"] = rows("lectures", "region", region)
    C["exhibitions"] = rows("exhibitions", "region", region)

    C["team"] = []
    for t in load("team"):
        C["team"].append({"id": t["_slug"], "name": s(t.get("name")), "role": s(t.get("role")),
                          "photo": image(t.get("photo"), "t"),
                          "cv": [{"section": s(c.get("section")) or "Other", "date": s(c.get("date")), "text": s(c.get("text"))}
                                 for c in (t.get("cv") or []) if isinstance(c, dict)]})
        if t.get("legacy_id"):
            legacy["team"][str(t["legacy_id"])] = t["_slug"]
    C["legacy"] = legacy

    if not C["startphoto"]:
        first = next((p for p in C["projects"] if p["gallery"]), None)
        C["startphoto"] = first["gallery"][0] if first else None

    with open(os.path.join(DIST, "data.js"), "w", encoding="utf8") as fh:
        fh.write("window.MDMA=" + json.dumps(C, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";\n")
    shown = {p["id"] for p in C["projects"]}
    for q in C["publications"]:      # a publication of a draft project is not linked to it yet
        if q["project"] not in shown:
            q["project"] = ""
    with open(os.path.join(DIST, ".nojekyll"), "w") as fh:
        fh.write("")

    # remove resized photos that are no longer used
    used = set(_done.values())
    for size in SIZES:
        folder = os.path.join(DIST, "img", size)
        for name in os.listdir(folder) if os.path.isdir(folder) else []:
            if f"img/{size}/{name}" not in used:
                os.remove(os.path.join(folder, name))

    n_img = sum(len(f) for _, _, f in os.walk(os.path.join(DIST, "img")))
    print(f"Built: {len(C['projects'])} projects, {sum(len(p['gallery']) for p in C['projects'])} gallery photos, "
          f"{len(C['news'])} news, {len(C['publications'])} publications, {n_img} image files")
    for w in warnings:
        print("WARNING:", w)
    # GitHub Actions: show warnings in the run summary without failing the build
    if os.environ.get("GITHUB_ACTIONS"):
        for w in warnings:
            print(f"::warning::{w}")


if __name__ == "__main__":
    main()
