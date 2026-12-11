# Privacy

For a district review. Your work is stored only on the device, and in the teacher's school Google Drive folder when
Board Sync is on. 21Board has no servers and no accounts.

## Where it lives

- **This device.** The board, every page, and Board history live in the browser's storage for 21Board's address.
- **The Google Drive folder,** with Board Sync on. 21Board writes files to a folder the teacher picks in Google Drive ›
  My Drive. ChromeOS syncs that folder. 21Board never talks to Google itself.
- **Files a teacher exports.** A `.21board` file goes where the teacher saves it.

21Sketch and 21DocCam are the district's own apps. They keep their own work on the device. 21Board keeps only where
their window is.

## What can hold student information

- **Names.** Name Picker, To Do, Notes, Calendar marks such as birthdays, and the names of pins and pages.
- **How the class feels.** Zones Check-In keeps a count for each zone, with no names.
- **Photos.** Pictures in a Player, a First/Then Board's My cards, the board's background photo, and the Photos folder
  inside the Drive folder.

A *Blank template* leaves all of this out, so it's safe to share. Share the Drive folder only with people who should
see it.

## How long it stays

- Until the teacher deletes it, uses *Erase everything*, or the browser clears 21Board's data.
- **Board history** keeps the newest 20 versions, one an hour for 48 hours, the first and last of each day for 30
  days, and one a week for 12 weeks. Hours, days, and weeks count only when the board was used. A version the teacher
  saves stays until they delete it.
- **Deleted pages** and **Recently unpinned** stay 30 days.
- **Board history's copies in the Drive folder:** the newest 6, one an hour for 8 hours, one a day for 14 days, and
  one a week for 12 weeks, 60 at most. Saved versions stay. Each device thins its own.
- **Zones Check-In** clears each day when *Clear each day* is on.

## Sites 21Board contacts

Each site sees the device's Internet address. None gets the board.

| Site | When | What it sees |
| --- | --- | --- |
| `boardapp.ccsd21.org` | When 21Board starts, and every hour for updates | Requests for 21Board's own files. |
| `static.ccsd21.org` | A teacher taps Help or *What's new?* | It opens in a new tab. |
| `sketchapp.ccsd21.org` and `doccamapp.ccsd21.org` | A 21Sketch or 21DocCam window opens | The app, as if opened on its own. |
| `www.youtube.com` | A Player shows a YouTube video or its title | The video's ID. YouTube's player also contacts Google's ad servers. |
| `player.vimeo.com` and `vimeo.com` | A Player shows a Vimeo video or its title | The video's ID. The player is asked not to track. |
| `drive.google.com` and `docs.google.com` | A Player shows a Drive file, Slides, a Doc, a Sheet, a Drawing, or a Form | The file's ID and the signed-in Google account. |
| `www.googleapis.com` | A Calendar window reads a public `calendar.google.com` link, every 6 hours while it shows | The calendar's ID and 21Board's key. |
| Any calendar site a teacher pastes | A Calendar window reads its `.ics` link, every 6 hours while it shows | The link and the board's address. |
| `api.open-meteo.com`, `air-quality-api.open-meteo.com`, `archive-api.open-meteo.com`, and `geocoding-api.open-meteo.com` | A Weather window shows, about once an hour | The place, or the name typed to find one. |
| `api.weather.gov` | Weather, when Open-Meteo can't answer | The place. |
| `open-meteo.com` | A teacher taps *Forecast from Open-Meteo* | It opens in a new tab. |
| `tylerloch.github.io` | The test copy only | The test copy's own files. The widget dev window shows its SDK address to developers. |

A link a teacher taps in Notes or To Do opens in a new tab, like any link.

## Never

- No accounts, sign-in, analytics, or ads of its own.
- No translation services, on the device or online.
- No location. Weather uses the place the teacher picks.
- No recording. The Noise Meter turns each moment of sound into one loudness number and keeps none of it. Only
  21DocCam's window gets the camera.

## For a district review

This page supports a review under FERPA, COPPA, and the Illinois Student Online Personal Protection Act (SOPPA). It
doesn't claim compliance. [Chrome policies](CHROME-POLICIES.md) lists the policies 21Board relies on.

**For IT.** `node tests/docs.js` fails when the shipped code names a site this page doesn't list.
