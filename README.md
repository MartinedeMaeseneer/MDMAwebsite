# mdma.be

Website of Martine De Maeseneer Architects.

The site is edited in **[Pages CMS](https://app.pagescms.org)** (no GitHub account or technical knowledge needed: see [EDITING-GUIDE.md](EDITING-GUIDE.md)).
Each save is stored here, and GitHub rebuilds and publishes the site in about two minutes.

```
content/      the texts, one small file per project / news item / publication / ...
media/        photos (originals) and PDFs, as uploaded
site/         the page design: index.html, style.css, app.js, fonts (f/), interface graphics (a/)
build/        build.py: turns content/ + media/ into the finished site (resizes photos)
.pages.yml    the editing forms shown in Pages CMS
.github/workflows/publish.yml   builds and publishes on every change
```

To build locally: `pip install -r build/requirements.txt && python build/build.py`, then open `dist/index.html`.

---

## One-time setup

### 1. Upload these files to the repository

The repository holds about 220 MB in roughly 950 files. The GitHub web uploader takes only 100 files at a time, so use **GitHub Desktop** (or `git`):

1. Install GitHub Desktop, sign in with the firm's GitHub account, and clone the (empty) repository.
2. Copy *everything* from this folder into the cloned folder. That includes the hidden `.github` folder and the `.pages.yml` and `.gitignore` files. On a Mac, Finder hides these: press **⌘ ⇧ .** to show them.
3. In GitHub Desktop: write a summary ("Initial website"), **Commit to main**, then **Push origin**.

Never add the old database exports (`*.sql`) or anything from the old one.com site. They contain passwords and the planted hacker files.

### 2. Turn on GitHub Pages

Repository → **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Then **Actions → Publish website → Run workflow** (or simply push again). After a green ✓, the site is live at `https://<account>.github.io/<repository>/`. Check it there before touching the domain.

### 3. Set up Pages CMS

1. Go to <https://app.pagescms.org> and **Sign in with GitHub** using the firm's account.
2. When asked, install the Pages CMS GitHub app. It only needs access to this one repository.
3. Open the repository and invite the people who will edit through **Collaborators**, by email address (Pages CMS docs: "Invite collaborators"). They sign in with a link sent to that address and don't need a GitHub account. Ask them to accept and sign in once, so you know it works.

The free plan is enough.

### 4. Point mdma.be at the new site

Do this only once step 2 works. The domain and the email stay at one.com; only the website records change.

1. **Verify the domain** (protects it from being taken over): GitHub profile picture → **Settings → Pages → Add a domain** → `mdma.be`. GitHub shows a TXT record. Add it in one.com's DNS settings, wait a few minutes, then click **Verify**.
2. In **one.com → DNS settings** for mdma.be:
   - Replace the existing **A** records of `mdma.be` (also shown as `@`) with these four:
     `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - Add **AAAA** records for `mdma.be`:
     `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   - Make `www` a **CNAME** pointing to `<account>.github.io`
   - **Leave all MX, mail, SPF/DKIM/autodiscover records exactly as they are.** They carry the email. Don't add a wildcard (`*`) record.
3. Repository → **Settings → Pages → Custom domain**: enter `mdma.be` and save. When the certificate is ready (minutes to a few hours), tick **Enforce HTTPS**.

Old links such as `mdma.be/#/project_gallery/?id=46…` keep working. Any other old address lands on the homepage.

### 5. Clean up at one.com

Once mdma.be shows the new site:

- Delete the old website files in one.com's file manager. They still contain the planted hacker scripts.
- Delete the two databases. This includes the abandoned WordPress site "A Performative Architecture". Keep the downloaded `.sql` exports somewhere offline if you want an archive.
- Change the one.com password, and the email passwords, since the old ones were exposed.
- If the one.com plan includes "web hosting" only for this site, it can be reduced to a domain + email plan.

---

## If something goes wrong

- **A save doesn't appear on the site.** Look at the **Actions** tab. A red ✗ means the build failed: open it to see why. Yellow warnings (e.g. "photo not found") don't stop publishing; the item just appears without that file.
- **Undo a change.** Every save is a commit. Open the file's **History** on GitHub to see or restore an older version.
- **The workflow stops with a "deprecated" message** after some years: raise the `@vN` numbers in `.github/workflows/publish.yml` to the current versions (see each action's page on GitHub).
- **Republish without changing anything:** Actions → Publish website → Run workflow.

## Notes

- The build makes the web-sized photos (gallery 806×560, list 420×314, others 720 px). The originals in `media/photos` are only used for that. Uploading at about 2000 px wide keeps the repository small.
- Project deletion is disabled in Pages CMS to prevent accidents. To hide a project, switch on **Draft**. To really remove one, delete its file in `content/projects/` on GitHub.
- The fonts (Solex, by Emigre) are in `site/f/` and thus downloadable from this public repository, just as from any website that uses them. Check that the firm's Emigre licence covers web use. If not, Emigre sells web licences. Making the repository private would hide the font files from the repository, but not from the website itself.
- Old numeric ids from the previous site are kept as hidden `legacy_id` fields so that old links still resolve.
