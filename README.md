# Dyski, Sound Maps | Duets

Two musicians, two places, one score. People sign up with a name, email and location, are paired at random (favouring people far apart), get a private link to a graphic score drawn from the real maps of both places, make one piece of music together, and once you publish it their line appears on the world map with the track playable from Bandcamp.

The site runs in **demo mode** until you finish step 3, so you can look at it straight away.

## What is in this folder

| File | What it does |
|---|---|
| `index.html` | The page: world map, track list, sign up, scores |
| `css/style.css` | The look |
| `js/config.js` | **Your settings**: the Apps Script address and the Bandcamp album link |
| `js/app.js` | Map, sign up, private score pages, player |
| `js/score.js` | Draws the scores |
| `js/placedata.js` | Fetches contours, coast, water, land cover and roads for a place |
| `data/` | World coastlines, plus map data for the eight demo places |
| `apps-script/Code.gs` | The backend that lives in the Google Sheet |
| `CNAME` | Tells GitHub Pages to answer on soundmaps.dyski.co |

## 1. Put the site on GitHub Pages

1. On github.com, click **New repository**. Name it `soundmaps`, make it **Public**, and create it.
2. On the new repository page click **uploading an existing file**, then drag in everything inside this folder (including the `css`, `js`, `data` and `apps-script` folders and the `CNAME` and `.nojekyll` files). Click **Commit changes**.
   Tip: `.nojekyll` is a hidden file. On a Mac press Cmd+Shift+. in Finder to show it.
3. Go to **Settings > Pages**. Under "Build and deployment" choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and save.
4. After a minute the site is live at `https://YOURNAME.github.io/soundmaps/`.

## 2. Point soundmaps.dyski.co at it (Cargo keeps working)

dyski.co uses Cargo's nameservers, so its DNS lives in Cargo.

1. In Cargo: **Account Settings > Domain Names**, click **···** next to dyski.co, choose **Edit DNS**.
2. Add a record: type **CNAME**, name **soundmaps**, value **YOURNAME.github.io** (your GitHub username, no `/soundmaps`).
3. Back in GitHub **Settings > Pages**, the custom domain should show `soundmaps.dyski.co` (from the CNAME file). Once the check passes, tick **Enforce HTTPS**.

This can take from a few minutes to a few hours. dyski.co and www.dyski.co are untouched.

## 3. Connect the Google Sheet

1. On the Dyski Google account, create a new Google Sheet called **Sound Maps**.
2. **Extensions > Apps Script**. Delete what is there, paste in all of `apps-script/Code.gs`, and save.
3. Check the `SETTINGS` block at the top of the script (site address, your email, the Bandcamp album link).
4. Reload the Sheet. A **Sound Maps** menu appears. Choose **Set up the sheet** and approve the permissions it asks for (Sheets, Gmail sending, Drive).
5. In Apps Script: **Deploy > New deployment**, type **Web app**, execute as **Me**, who has access **Anyone**. Deploy and copy the **Web app URL**.
6. Paste that URL into `js/config.js` as `API_URL`, and set `BANDCAMP_ALBUM_URL` to the album. Upload the changed `config.js` to GitHub.

The site is now live. If you change the script later, use **Deploy > Manage deployments > Edit > New version** so the URL stays the same.

## Running a round

Everything you might want to change lives in the Sheet, not in code:

* **Settings tab**: the dates, deadline, album link and the pairing rules. The website reads its dates from here too.
* **Emails tab**: the subject and text of every email. Words in {curly brackets} are filled in for each person, for example {name}, {partner}, {partner place}, {partner email}, {score link}, {due}, {album link}. The "send on" column sets the date for the album email.
* **Sound Maps > Send me a test of every email** sends each one to the admin email, filled with made up details, so you can read them first.

The round, step by step:

1. Sign ups until Sunday 3 January. Each gets the "signup" email. Locations are rounded to about 2 km. Before then you can pair anyone by hand (select two people on the People tab, then **Sound Maps > Pair the two selected people**); invited friends are paired as soon as they say yes.
2. Monday 4 January, the pairing day: at 8am the script proposes pairs for everyone waiting and emails you the list (or use **Sound Maps > Pair everyone waiting**). Nobody is emailed yet. Check the Pairs tab, delete or change any proposed row, then **Sound Maps > Approve proposed pairs** and both people in each pair get their score. There is no weekly pairing and there are no open calls.
3. How pairs are made: Everyone gets one partner; anyone who asked for two gets a second, different one. Pairs favour people far apart, but within the "max hours apart" setting when anyone else is free. Students are only paired with students (the "students together" setting), unless two people are put in the same group in their pair rule. Nobody is paired twice with the same person, and two alumni from the same residency are not suggested together. Anyone left with no partner gets the "standby" email when you approve; pair them yourself when you can.
4. **Sound Maps > Turn on automatic emails** (once). Every morning at 9am it sends the week one check in, proposes new partners where one person has heard nothing (you approve them, and then "new partner" and "quiet partner" go out), sends any emails whose send on date has arrived, the deadline reminder, the late note, and your daily summary.
5. When a pair sends their piece, they both get "received" and you get an alert. Add it to Bandcamp, paste the embed code into the Pairs tab, then **Sound Maps > Publish selected pair**.
6. When the album is live, put today's date in the "send on" column of the "album" email.

Script changes go live by themselves: when `apps-script/` changes on main, the **Duets script** GitHub Action runs every test, checks the live script hasn't been edited by hand since the last deploy, then pushes it and makes a new version of the same web app (the address stays the same). It needs the `CLASPRC_JSON` repository secret (a clasp login for dion@dyski.co); until that exists it runs the tests and skips the deploy. Every morning at 7am the script also checks that People, Pairs and Invites agree, and emails you only if they don't (**Sound Maps > Check the sheet now** runs it on demand).

After pasting a new version of the script by hand: run **Set up the sheet** (adds any new columns, settings or emails without touching your edits), then **Deploy > Manage deployments > edit > Version: New version > Deploy**.

## Tests

`tests/` runs the real `apps-script/Code.gs` against an in-memory sheet, and the real site in Chrome against it.

* Backend: `node --test tests/backend.test.js`
* Browser: install `d3@7.9.0 topojson-client@3.1.0 maplibre-gl@5.6.0 maplibre-contour@0.2.0` with npm into a folder, set `E2E_MODULES` to its `node_modules`, then `python3 -m pytest tests/e2e_test.py`
