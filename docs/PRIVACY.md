# Privacy

For a district review. Your work is stored only on the device, and in the teacher's school Google account when Board Sync
or Board in Chrome is on. 21Board has no servers to store data and does not store accounts.

## Where it lives

- **This device.** The board, every page, and Board history live in the browser's storage for 21Board.
- **The Google Drive folder,** when Board Sync is on. 21Board writes files to a folder the teacher picks in Google
  Drive › My Drive, and ChromeOS syncs that folder.
- **Chrome Sync,** when Board in Chrome is on. The 21Board Helper keeps a copy of the board in the teacher's school
  Google account. Pictures stay on each device.
- **The other device,** with Live sync, on the labs build only. The board goes straight from one device to the other,
  encrypted. With Board Sync on, each open device also writes a small live file to the folder, with its name and a
  public key. Never the board. A video file or a big PDF in a Player, and what a teacher does in a website and its answer,
  cross the same way and aren't kept. Passwords never cross. See [Live sync](../README.md#live-sync).
- **21Board apps.** Each app, such as Picker, keeps its own work on the device, apart from the board.
- **Files a teacher exports.** A `.21board` file goes where the teacher saves it.

21Sketch and 21DocCam are the district's own apps. 21Board keeps only where their window is, never their work.

## What can hold student information

- **Names.** Picker, To Do, Notes, Calendar marks and imported dates, such as birthdays, and the names of pins and pages.
- **How the class feels.** Zones keeps a count for each zone, with no names.
- **Photos.** Pictures in a Player, a First/Then window's My cards, every picture added to the Symbol Picker, the board's
  background photo, and the Photos folder inside the Drive folder.

A *Blank template* leaves out content, pins, and the background photo. It keeps page names, settings, and every picture
added to the Symbol Picker, with its name. A picture may show a student. Share the Drive folder only with people who
should see it.

## How long it stays

- Until the teacher deletes it, uses *Erase everything*, or the browser clears 21Board's data.
- **An app's work** stays until *Reset…* in the app. *Erase everything* doesn't clear it.
- Board in Chrome's copy stays until the teacher turns Board in Chrome off. *Erase everything* doesn't clear it.
- **Board history** keeps the newest 20 versions, one an hour for 48 hours, the first and last of each day for 30
  days, and one a week for 12 weeks. Hours, days, and weeks count only when the board was used. A version the teacher
  saves stays until they delete it.
- **Deleted pages** and **Recently unpinned** stay 30 days.
- **Board history's copies in the Drive folder:** the newest 6, one an hour for 8 hours, one a day for 14 days, and
  one a week for 12 weeks, 60 at most. Saved versions stay. Each device thins its own.
- **Each device's file in the Drive folder** is a full copy of the board. An unlinked device's file goes 60 days after
  it left. A device no longer used leaves its file and its Board history copies until someone deletes them.
- **A picture in Photos** that nothing uses is deleted after 7 days.
- **Zones** clears each day when *Clear each day* is on.

## Sites 21Board contacts

Each site sees the device's Internet address, but cannot see your board.

| Site | When | What it sees |
| --- | --- | --- |
| `boardapp.ccsd21.org` | When 21Board starts, and every hour for updates | Requests for 21Board's own files. |
| `static.ccsd21.org` | A teacher taps Help or *What's new?* | It opens in a new tab. |
| `21cast.ccsd21.org`, port 8443 | Live sync is on, on the labs build only | Each device's Internet address, the first half of a code, and WebRTC set-up messages. Never the board, device names, or pictures. |
| `sketchapp.ccsd21.org` and `doccamapp.ccsd21.org` | A 21Sketch or 21DocCam window opens | The app, as if opened on its own. |
| `www.youtube.com` | A Player shows a YouTube video or its title | The video's ID, the board's address, and the signed-in Google account. YouTube's player also contacts Google's ad servers. |
| `player.vimeo.com` and `vimeo.com` | A Player shows a Vimeo video or its title | The video's ID, the board's address, and any signed-in Vimeo account. The player is asked not to track. |
| `drive.google.com` and `docs.google.com` | A Player shows a Drive file, Slides, a Doc, a Sheet, a Drawing, or a Form | The file's ID and the signed-in Google account. |
| Any website a teacher opens in Mini Browser, such as `www.google.com`, `scratch.mit.edu`, and `www.youtube-nocookie.com` | A Mini Browser window shows it, or its icon | It sees the board's address, and what it would in any browser tab. Its icon comes from the website itself. |
| `www.googleapis.com` | A Calendar window reads a public `calendar.google.com` link, every 6 hours while it shows | The calendar's ID, 21Board's key, and the board's address. |
| `calendar.google.com` | A teacher taps *Download it* when a Calendar window can't read a Google calendar | It opens in a new tab. |
| Any calendar site added | A Calendar window reads its `.ics` link, every 6 hours while it shows | The link and the board's address. |
| `api.open-meteo.com`, `air-quality-api.open-meteo.com`, `archive-api.open-meteo.com`, and `geocoding-api.open-meteo.com` | A Weather window shows, about once an hour | The board's address, and the place or the name typed to find one. |
| `api.weather.gov` | While a Weather window shows a US place, every 30 minutes for the weather now and every 5 for watches and warnings. The forecast too, when Open-Meteo can't answer | The place and the board's address. |
| `open-meteo.com` | A teacher taps *Forecast from Open-Meteo* | It opens in a new tab. |

A link a teacher taps in Notes opens in a new tab, like any link.

## Never

- No accounts, sign-in, analytics, or ads of its own.
- No online translation services are used.
- No location. Weather uses the place the teacher picks.
- No recording. The Noise Meter turns each moment of sound into one loudness number and keeps none of it. Only
  21DocCam's window gets the camera.

## For a district review

This page supports a review under FERPA, COPPA, and the Illinois Student Online Personal Protection Act (SOPPA). It
doesn't claim compliance. [Chrome policies](CHROME-POLICIES.md) lists the policies 21Board relies on.

**For IT.** `node tests/docs.js` fails when the shipped code names a site this page doesn't list.
