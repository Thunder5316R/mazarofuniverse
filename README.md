# Mazar of the Universes: website

A static website (plain HTML, CSS and JavaScript) made for GitHub Pages.
There is no build step and no server code.

## Folder layout

| Path | What it is |
|---|---|
| `index.html` | Home page |
| `about.html`, `mazars.html`, `mazar.html`, `places.html`, `karamat.html`, `blog.html`, `post.html`, `contact.html` | The other pages. Each is a small shell; the content is drawn by `assets/js/site.js` |
| `admin.html` | Content manager. Saves changes to GitHub |
| `data/*.json` | **All the content**: urs dates, mazars, holy places, miracle incidents, blog posts and site settings |
| `assets/css/style.css` | The design |
| `assets/js/site.js` | Draws every public page from the data files |
| `assets/js/admin.js` | The content manager |
| `assets/img/` | Pictures that ship with the site |
| `assets/uploads/` | Pictures uploaded from the content manager |

## Run it on your computer

The pages load their content with `fetch`, so they must be opened through a web
server, not by double-clicking.

- **XAMPP:** copy this folder into `C:\xampp\htdocs\mazar` and open `http://localhost/mazar/`.
- **Python:** run `python -m http.server 8000` in this folder and open `http://localhost:8000/`.

## Put it on GitHub Pages

1. Create a repository on GitHub, for example `mazar`.
2. Upload everything in this folder to the `main` branch (keep the `.nojekyll` file).
3. In the repository go to **Settings > Pages**. Under "Build and deployment" choose
   **Deploy from a branch**, branch `main`, folder `/ (root)`, then Save.
4. After a minute the site is live at `https://YOUR-USERNAME.github.io/mazar/`.

## How content is stored

Everything shown on the site lives in the JSON files in `data/`. There are two
ways to change it. Both end as a commit in your repository.

### 1. The content manager (`admin.html`)

Open `https://YOUR-USERNAME.github.io/mazar/admin.html`.

1. Create an access token once: GitHub **Settings > Developer settings >
   Personal access tokens > Fine-grained tokens > Generate new token**.
   - Repository access: **Only select repositories**, pick this repository.
   - Repository permissions: **Contents: Read and write**. Nothing else.
2. In the content manager enter your username, the repository name, the branch
   (`main`) and paste the token, then press the connect button.
3. Pick a section (urs, mazars, holy places, miracle incidents, blog), add or edit
   an entry and save. The change is committed to `data/<section>.json`, and the
   live site shows it after GitHub Pages rebuilds, usually within a minute or two.
4. Pictures you upload are committed to `assets/uploads/`.

**Keep the token safe.**
- Anyone who has the token can change the site. Give each admin their own token
  and set an expiry date.
- The token is kept only in the browser where it was typed. It is never written
  into the code. Do not paste it into any file in the repository.
- On a shared computer leave "remember the token" unticked and press the
  "delete token" button when you finish.
- `admin.html` is a public page, but it cannot change anything without a token.

### 2. Edit the files directly

Open a file in `data/` on GitHub, press the pencil icon, change it and commit.
Keep the JSON valid: quotes around text, commas between entries.

`data/site.json` (site name, hero text and picture, district list, about text,
phone, email, Facebook links) is edited this way; the content manager does not
cover it.

## Change the hero picture

The home page hero uses `assets/img/hero.webp`, which is a drawing. To use a
real photo of Medina, add the photo to `assets/img/` and set `heroImage` in
`data/site.json` to its path, for example `"assets/img/medina.jpg"`. A wide
photo (about 2000 x 1200) with the mosque on the right works best, because the
heading sits on the left.

## Data fields

| File | Fields |
|---|---|
| `urs.json` | `id`, `date` (YYYY-MM-DD), `title`, `place`, `bangla`, `hijri`. Past dates are hidden automatically |
| `mazars.json` | `id`, `name`, `district`, `area`, `summary`, `history`, `urs`, `map` (link), `image` |
| `places.json` | `id`, `name`, `location`, `text`, `image` |
| `karamat.json` | `id`, `title`, `text`, `source`, `image` |
| `posts.json` | `id`, `title`, `date` (YYYY-MM-DD), `author`, `excerpt`, `body`, `image` |

In long text fields, leave an empty line between paragraphs.
The district filter uses the `districts` list in `data/site.json`.

## Before going live

- The urs dates, mazar list and miracle incidents are starter content. Ask the
  page owners to check every entry.
- The two blog posts are marked as samples. Delete them when real posts are added.
