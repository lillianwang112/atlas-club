# Atlas Club

Created by [Lillian Wang](https://github.com/lillianwang112). [Play Atlas Club](https://lillianwang112.github.io/atlas-club/).

A buildless geography learning app for 195 countries. Open `docs/` with a static HTTP server. All map geometry, country profiles, flags and application scripts are bundled; Google Fonts is optional and falls back to system fonts.

## Map Race

Choose World or any study region, then start with a blank map. Type country names in any order and press Enter to place them. The timer stops when every country is placed. Each region has its own personal best in your browser.

Share an invite to play the same map, or send your finish time as a challenge. Friends can play whenever they’re ready and share their time back. Challenge links carry the region and optional time and work without accounts or a server. Times are self-reported by each browser and are intended for friendly competition.

### Shared leaderboard

Map Race shows the fastest 25 players for the current region. Visitors can browse the board and race as guests. Players can sign in with Google and choose a public racing name to post their best times automatically. Leaderboard times are timed in the browser and are intended for friendly competition.

The web app is served by GitHub Pages. Firebase Authentication and Firestore support the leaderboard in project `atlas-club-lillianwang112`. The public browser configuration lives in `docs/race-firebase-config.js`. Deploy updates to the database permissions with `firebase deploy --only firestore:rules --project atlas-club-lillianwang112`. Rules gate writes to the matching Google account, limit public queries to 25 results, and only accept improvements to a player’s best.

To run locally, use `python3 -m http.server 8000 --directory docs` and visit `http://localhost:8000/`. Run `node checks.cjs` for the geography and quiz checks.

## Account progress

Sign in with Google from the header to sync your passport, XP, streak, review deck, recall boards, flashcards and other study progress. If you already have guest progress on this browser, open **Account** and choose **Import browser progress** once to combine it with the account’s progress. Guest progress stays available when you sign out. Display and pronunciation preferences and private race bests are saved on each device.

Account progress lives in the private Firestore collection `learningProgressV1`. Firestore’s local cache queues changes when a signed-in device loses its connection. Regular updates patch the fields that changed and use atomic increments for XP and answer counts. Import runs as a transaction with a per-browser receipt to prevent duplicate imports.

## Features

- D3 / Natural Earth atlas with pan, zoom, small-country dots and an accessible country list.
- Explore country capitals, selected languages, regions, land neighbors, currencies and area.
- Mixed, map, flag, capital, border, language, region and trivia rounds; keyboard shortcuts and hints.
- Local browser progress, skill-based confidence, XP, activity streak and passport.
- Review cards scheduled immediately, then 1, 3 and 7 days after successful reviews. Fourth success clears a card.
- 17-country Middle East learning pack and continent/subregion filters.

## Validation

Run `node --check docs/app.js` and `node checks.cjs`.
The checks validate profile/flag coverage and thousands of randomized questions, including uniqueness and single-correct-neighbor distractors.

## Data and licenses

Country reference database adapted from https://github.com/mledoze/countries under ODbL; redistributed in `docs/countries.json` with its license under `docs/licenses/`. This derivative database is available under the same ODbL. Editorial notes clarify complex capitals, region definitions and selected language changes. Not every spoken language is included. Flags: https://github.com/lipis/flag-icons, MIT. Geometry: world-atlas 2 countries-50m, from public-domain Natural Earth data. D3 and topojson-client are BSD-licensed; retain their upstream notices. See the in-app About dialog for scope and boundary policy.

The country set uses 193 UN member states plus Palestine and Vatican City (representing the Holy See). Map geometry includes other territories for context. Listed land borders are restricted to the learning deck. Geographic groupings follow the source database, with an explicit broad Middle East overlay; they are not a strict UN M49 taxonomy.

Progress stays in localStorage under `atlas-club-v1`; it does not sync across devices. No API keys or backend services are needed.

## Physical geography and free recall

- `docs/geography.json` contains 84 curated feature profiles, including five oceans, waterways and landforms. Coordinates are representative label anchors. Simplified river/lake shapes are from Natural Earth 1:50m public-domain physical layers, fetched from the Natural Earth vector repository.
- `docs/geography.js` renders geographically anchored, zoom-dependent labels, selectable feature cards, layer controls, a searchable feature library, and a terminology guide. The Pacific label is repeated on both sides of the world map.
- `docs/recall.js` provides a blank map per study region. Exact normalized names give live validation and Enter commits an answer. Names/aliases ignore accents, case and punctuation; ambiguous Congo/Korea names require specificity. Incorrect guesses remain editable. A selected outline must match the typed name.
- Existing local progress is retained. Recall boards persist within the existing localStorage progress object, separately by region. Helped/revealed countries are marked separately. Untargeted country naming earns XP without granting location-skill confidence; correctly naming a selected outline grants location-skill progress.
- Geographic hints are hidden during quizzes and free recall. The atlas layer choices are saved separately under `atlas-layers`.

## Global lookup, regional packs, and numerical modes

- The Find Anywhere search is independent of the current study region. It accepts country, feature, division and regional-capital names. Selecting a water feature outlines its Natural Earth marine extent where available; other features use their existing linework or an explicitly approximate locator halo.
- Map Detail has three levels: Countries, States/Provinces, and Regional Capitals. `admin.json` contains 231 first-level divisions in eight complete study packs: US (50 states + DC), China (31 mainland units + Hong Kong/Macao), Canada (13), Australia (8), India (36), Brazil (27), Germany (16), and Japan (47). Pack notes distinguish states, districts, territories, municipalities, prefectures and multiple government seats. Natural Earth geometry is simplified for browser use. Capitals have editorial updates and reference links per pack. US geometry uses D3’s Albers USA projection with Alaska/Hawaii insets.
- Regional learning supports map questions, four-choice capital questions, and free recall of names or capitals. Local region names and accent variants are accepted. Shared capitals require a selected outline. Country and regional skills/boards remain separate in the same browser progress object. Regional misses can be revisited from that country’s practice setup.
- `statistics.json` bundles World Bank WDI population (`SP.POP.TOTL`, 2024) and land area (`AG.LND.TOTL.K2`, 2023), attributed under CC BY 4.0. These values cover 194 countries in the 195-country deck; Vatican City has no values in this source snapshot. Country-level numerical modes teach approximate scale and relative comparisons. Feedback shows unrounded source values and years; land area is distinguished from total area. Regional populations/areas are not included.
- `checks.cjs` validates source coverage, 231 regional profiles and unique capital options, shared-capital handling, global search, and thousands of country/numeric questions.

## Flashcards

A separate Flashcards page offers nine decks: flags, capitals, reverse capitals, study regions, listed languages, land neighbors, currencies, regional capitals and geography terminology. Flags are the default, with a study-region selector; regional capitals use one of the eight country packs.

The answer-style toggle keeps the current card: manual flip with self-ratings, or typed recall with answer checking. Enter submits typed answers; a miss stays editable and a correct retry stays marked for practice. Multiple listed languages/neighbors/currencies/capitals accept one valid answer, with notes preserving capital distinctions. Country matching uses the existing alias index and requires specificity for ambiguous Congo/Korea names. Reverse-capital cards exclude the existing ten complex/disputed capital cases; forward cards retain them with notes.

Saved cards, preferences and ratings persist under `progress.flashcards` in the existing browser progress record. Flashcard self-ratings remain separate from country quiz mastery. Per-round summaries distinguish known, practice and unrated cards, and can repeat the missed subset. Filters provide all cards, needs practice and saved cards. Keyboard shortcuts support flipping, self-rating and navigation; reduced-motion and responsive styles are retained.

## Small-country outline detail

- `country-outlines.json` adds Natural Earth 1:10m country geometry for all 58 countries below 30,000 km² in the learning deck. These polygons replace the coarse overview geometry, including countries previously represented only by a locator dot. The high-resolution layer remains bundled and public domain, like the existing Natural Earth map data.
- `outlines.js` fits close-ups to the actual projected country bounds and raises available zoom to 60,000× for microstates. Locator circles keep a constant screen radius and disappear when the country’s largest mapped landmass becomes visibly large, so they no longer obscure the outline. SVG path precision is increased for deep zoom.
- Small-country selections, searches, quiz feedback and recall outline selections can zoom to the shape. Country cards include an independent north-up silhouette and an explicit close-up button. A map overlay returns to the study region.
- Widely scattered island countries default to a labeled largest-mapped-island close-up and can switch to the whole country. Island omissions are stated in the preview. Existing study progress and flashcard data are unchanged.

## Full continents, appearance and canal detail

- Six prominent whole-continent packs are shared by exploration, quizzes, free recall and country flashcards: Africa (54), Europe (45), Asia (47), North America (23), South America (12) and Oceania (14). North America includes Central America and the Caribbean; the original narrow pack is labeled US, Canada & Mexico. The original Middle East and all subregions remain available. Primary source-region membership partitions all 195 study countries; transcontinental conventions are described in About. Antarctica is visible for context but has no country deck.
- `regions.js` centralizes scope membership and grouped selector options. Continents use stable overview frames; Oceania retains a broad view for distant Pacific islands.
- `appearance.js` and `theme.css` provide an accessible light/dark toggle, saved separately as `atlas-theme`, and soft green-to-white SVG land gradients with blue water. The gradient is decorative and does not represent vegetation or elevation. Quiz feedback, selected outlines and flags retain their meanings.
- Suez and Panama now use mapped Natural Earth 1:10m canal centerlines, layered with a readable halo, clickable route, close-up fitting and labeled endpoints. Display width is enlarged; it does not represent measured canal width or current navigation conditions. Source: https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_rivers_lake_centerlines.geojson (public domain).
- Checks cover all continent membership counts, flashcard pool consistency, preserved narrow packs, valid projected canal linework and overview transforms. Browser QA covers the light/dark atlas, Suez route search and close-up, and the 23-country North America flag deck.

## Currency quiz, pronunciation and naming challenges

- Dedicated `Currency quiz` appears in Play & Learn and the quick-start cards. Country questions alternate between listed currency names and ISO codes. Distractors exclude every listed currency for that country, including multi-currency cases, and review entries preserve name/code variants. Currency questions also appear in mixed rounds. Currency flashcards remain available for typed practice.
- `pronunciation.js` supplies accessible speaker buttons beside country names, individual capitals, languages and currencies, geographic features and regional division names/capitals. Quiz prompts can be spoken; answers become speakable after grading. Flashcards speak only the currently visible face, so flag answers stay hidden until flipped.
- A global Pronunciation panel offers English voice selection, three speeds, a test button, stop control and optional exploration autoplay. A selected country reads its name and listed capitals, languages and currencies; selected features/divisions read their names. New selections/navigation cancel previous speech. Autoplay never reads quiz/recall/flashcard answers. `atlas-audio` saves preferences separately from learning progress.
- Audio uses browser/OS Web Speech synthesis and installed English voices, not recorded local/native pronunciations. Device voice quality and availability vary; some voices use a browser-managed network service. No microphone is used. Empty-voice, unavailable-API, blocked playback and speech-error cases show explicit feedback. The cloud QA browser has no English voices, so audible quality could not be auditioned there; voice selection, rate, code spelling and cancellation are covered by a speech test harness.
- `naming.js` provides a separate Name Countries page and Play & Learn mode: all countries in a region, countries beginning with a letter, or the intersection. Random letter selects a nonempty category; deliberately chosen empty combinations report no matches. Live validation uses the existing country alias index, preserving ambiguity checks and Niger/Nigeria distinctions. Enter banks a correct answer; duplicates and wrong/outside names never increment the count. Completion is automatic when all targets are found. Users can reveal remaining answers when out of ideas.
- Letter membership follows atlas display names, with leading “The” ignored and accents normalized. Alternate country names still resolve to their matching country (for example UAE and Türkiye/Turkey). The convention and Ivory Coast example appear above the board. Challenge boards save separately by rule, region and letter in `progress.naming`; they do not grant map-location mastery. Found/revealed names have audio buttons; hidden answers have none.
- Validation adds 1,560 currency question checks, naming membership/alias/duplicate/ambiguity tests, and speech lifecycle/no-answer-leak checks. Browser QA verified currency feedback, Middle East aliases/outside guesses/duplicates, complete Africa+A recall, saved preferences and flashcard question/answer audio text.
