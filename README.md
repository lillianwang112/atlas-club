[![Atlas Club — Know your world](docs/atlas-club-banner.jpg)](https://lillianwang112.github.io/atlas-club/)

# Atlas Club

**Learn 195 countries, one region at a time.** Explore the map, practice what you remember, and race a friend to fill it in.

[**Open Atlas Club**](https://lillianwang112.github.io/atlas-club/) · [Quick start](#quick-start) · [Install on your phone](#install-on-your-phone) · [Development](#development)

## Quick start

| Start here | What you can do |
| --- | --- |
| **Explore** | Pick a region, tap the map, and browse countries, flags, capitals, languages, neighbors, currencies and physical geography. Switch **Map Detail** for eight country packs covering 231 divisions. |
| **Learn** | Pick a topic and region. New material starts with multiple choice in Adaptive mode, then moves to free response. Misses return in the session and stay due. Correct answers schedule the next review at increasing intervals, from ten minutes to thirty days. |
| **Quiz** | Choose 5, 10, 20 or **All** eligible items. Pick multiple choice, typed answers, or tap-the-map for location questions. Numerical free response accepts estimates within 10%. |
| **Flashcards** | Tap for a two-sided 3D flip. Swipe left to practice again or right for Got it. Undo restores your last rating. Cards you swipe left come back later in the deck once that round. You can also type answers, star cards and hear pronunciations. |
| **Free recall** | Start with a blank map and type names in any order. Select an outline to test a particular location. For letter challenges, open **Name countries**. |
| **Atlas Stack** | Answer outline or capital questions to earn country or division pieces. Aim and rotate each piece, then build a steady tower to the beacon. |
| **Map Race** | Fill a blank map against the clock. Share a time to beat, or sign in to post your best time to the regional top 25. |
| **Passport** | Track explored countries, confidence, accuracy, XP and your streak. Sign in with Google to sync privately across devices. |

Use **Map text size** to make place names larger. **Full screen** expands just the atlas, and **Exit full screen** returns you to your session. On phones, **More** opens Atlas Stack, races, recall, naming, review and your passport.

Already studied as a guest? Sign in on the browser where you earned that progress and select **Account → Import browser progress** once. Guest progress stays available after sign-out. On the leaderboard, players see your chosen racing name and time. Study progress is private to your account.

## Install on your phone

- **iPhone or iPad** — Open Atlas Club in Safari, tap Share, then **Add to Home Screen**.
- **Android** — Open Atlas Club in Chrome, open the browser menu, then select **Add to Home screen** or **Install app** when shown.

The home-screen launch uses the Atlas Club icon and opens in a standalone window. The app shell and map datasets are cached after the first online visit. Google sign-in and live rankings require a connection.

## Development

Atlas Club is a buildless HTML, CSS and JavaScript app served from `docs/` on GitHub Pages.

```sh
python3 -m http.server 8000 --directory docs
node checks.cjs
```

Open [localhost:8000](http://localhost:8000/) for local practice. The production Google sign-in domain is `lillianwang112.github.io`.

Firebase provides Google authentication, private learning sync and public race leaderboards. Rules are versioned in [firestore.rules](firestore.rules). Deploy with `firebase deploy --only firestore:rules --project atlas-club-lillianwang112`. Guest learning and device preferences are stored in the browser. Race times are measured by the browser for friendly competition.

## Data and credits

Created by [Lillian Wang](https://github.com/lillianwang112).

- Country data is adapted from [mledoze/countries](https://github.com/mledoze/countries) and redistributed under [ODbL](docs/licenses/country-data-LICENSE.txt).
- Map geometry and physical features come from public-domain [Natural Earth](https://www.naturalearthdata.com/) data, including the world-atlas overview and detailed small-country outlines.
- Flags are from [flag-icons](https://github.com/lipis/flag-icons). D3, TopoJSON and flag notices live in [docs/licenses](docs/licenses).
- Population and land area use [World Bank World Development Indicators](https://databank.worldbank.org/source/world-development-indicators). The app shows indicator years and clarifies the treatment of territories, borders, capitals and regional groupings in **About**.

- Atlas Stack uses [Matter.js](https://brm.io/matter-js/) and [poly-decomp](https://github.com/schteppe/poly-decomp.js). Their MIT notices are bundled in [docs/licenses](docs/licenses).
