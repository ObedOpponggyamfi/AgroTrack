# AgroTrack 1.0.0

Farm records, crop cycles, inputs, labour, harvests, expenses, yields and profit. Works offline, as an Android app (`android/`) and as a web app (`docs/`).
Records stay on the device. The phone app and the web app keep separate records; move between them with a backup file.

## How profit is worked out
- Profit = produce sold - inputs used - labour - other costs. Work and inputs count on the day they happen, not the day they are paid for.
- Costs entered for the whole farm are shared by area among the crops open on that date, exact to the pesewa.
- Equipment bought is listed apart. Unsold produce is not counted as profit.
- Kg per bag, crate and bunch start from the unit list of Ghana's national agricultural survey (World Bank Microdata catalogue 5754-5755, FAO Microdata 2070). Days to harvest, and weights not in that list, are rough guides that each farm should change.

## Source
- `www/` the app: `core.js` (database, rules, reports), `app.js` (screens), `files.js` (PDF, Excel)
- `web/` what the browser version adds; `python3 web/build.py` writes `docs/`
- `android/` native layer. Raise `versionCode`, then run `build.sh`. Updates must be signed with `release.jks`: keep it and its password private and never commit them.
- `test/` `cd lib && npm i`, then `node test/run.mjs` and `node test/web.mjs`

Third-party: sql.js, jsPDF and jsPDF-AutoTable (MIT); Archivo and Noto Sans fonts (SIL Open Font License 1.1).
