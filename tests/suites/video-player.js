// The Player (its suites from before Google Slides keep the name Video Player): YouTube, Google Drive, Vimeo, and
// Google Slides links, its History, and Board Sync.
'use strict';
module.exports = T => {
  const {
    http, fs, path, ROOT, OUT, ok, openSettings, lockBoard, unlockBoard, setCornerClock, deliver, linkFolder,
    syncNow, addNote, noteOf, addWin, winList, ikOf, saveData, syncDev, exchange, eventually, release, boardUp, VID,
    VID2, YT_TITLES, YT_LABEL, OEMBED, EMBED, EMBED_CODE, PLAYLIST_EMBED, D1, D2, RK, V1, V2, VH, VIMEO_TITLES,
    DRIVE_EMBED, VIMEO_EMBED, VIMEO_OEMBED, DRIVE_OPEN, VIMEO_OPEN, DRIVE_LABEL, VMSG, vidFrames, DRIVE_CODE,
    VIMEO_CODE, stubVideos, ytWin, ytLook, ytFrames, ytMenu, ytData, ytChoose, ytShow, ytBox, ytHistory, ytPick, drawPic,
    copyText, copyPic, contrast, wordsOf, setLanguage, S1, S2, SE, SP, SLIDES_EMBED, SLIDES_BAR, SLIDES_OPEN, SLIDES_LABEL, SLIDES_CODE, BASE,
    picData, picLook, picMenu, picConf, picWins, picFile, sendFiles, contentOf, FIXTURE, vfLook, vfData, PICKER, putFile, dropFile, ownProfile
  } = T;
  // The link box with Cancel, as a teacher meets it: another tab picks a video while a link is typed here.
  const linkBoxWithCancel = async (p, other) => {
    if (!(await ytLook(p)).ask) await ytChoose(p, 'Remove video');
    await ytBox(p);
    await ytWin(p).locator('#link').fill('https://youtu.be/');
    await ytShow(other, `https://youtu.be/${VID}`);
    return eventually(async () => (await ytLook(p)).cancel);
  };
  // Remove video, or Remove file with a Drive file showing, as the menu has it.
  const removeShown = async (p, ik = 'youtube-player:1') => ytChoose(p, (await ytMenu(p, ik) || '').split(' | ').includes('Remove file') ? 'Remove file' : 'Remove video', ik);
  return [
  ['Video Player: the Widget Picker, YouTube links, the frame YouTube gets, the window menu, kiosk, Open in YouTube, the docs and Settings › About', async (browser) => {
    const src = fs.readFileSync(path.join(ROOT, 'widgets', 'youtube-player', 'index.html'), 'utf8');
    ok(!/--b21-[\w-]+\s*:/.test(src), 'the widget never sets a --b21-* value of its own: the board’s theme colors reach it');
    ok(!/touchstart/.test(src), 'no touchstart handler (and no toolbar over the player: checked below)');
    ok(/const EMBED_HOST = 'https:\/\/www\.youtube\.com';/.test(src), 'the embed host is one named constant, www.youtube.com');
    // The docs: 21Board's value (work stored only on the device, and in the teacher's Drive with Board Sync; online when
    // needed), what the video sites see, kiosk mode's menu and Drive there, and what IT needs to know.
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').replace(/\s+/g, ' '), registrySrc = fs.readFileSync(path.join(ROOT, 'widgets', 'registry.js'), 'utf8');
    ok(!/sends nothing|nothing anywhere|All data stays/.test(readme), 'and no longer says 21Board sends nothing anywhere');
    const row = readme.slice(readme.indexOf('| **Player**'), readme.indexOf('| **21Sketch**'));
    ok(/^\| \*\*Player\*\* \|.*History/.test(row) && row.includes('oEmbed without cookies') && !/YouTube Player/.test(readme), 'its row in Included widgets names the History and asks for titles without cookies, and the README calls it the Player');
    ok(!/widget that goes online/.test(readme + registrySrc), 'the README and registry don’t call it the one built-in widget that goes online (the district apps’ windows do too)');
    const kioskDoc = readme.slice(readme.indexOf('## Kiosk mode'), readme.indexOf('## District apps'));
    ok(/Player/.test(kioskDoc) && /\*Open in …\*/.test(kioskDoc) && /Anyone with the link/.test(kioskDoc), 'the README’s Kiosk mode section says the Player’s menu has no Open in … there, and that a Drive video plays there only if it’s shared with Anyone with the link');
    const it = readme.slice(readme.lastIndexOf('**For IT**'));
    ok(it.includes('A CSP for its page, `widgets/youtube-player/index.html`, needs `frame-src https://www.youtube.com https://drive.google.com https://player.vimeo.com https://docs.google.com`') && it.includes('connect-src https://www.youtube.com https://vimeo.com'),
      'the README’s note for IT names the Player’s page (its folder keeps the old name) and the CSP it needs: frame-src for the three players and Google Slides, connect-src for the titles');
    ok(it.includes('YouTube\'s player also contacts Google\'s ad servers.') && it.includes('Drive plays what the signed-in account can open. In a kiosk, or with third-party cookies blocked, only files shared with *Anyone with the link* play.'),
      'and the ad servers, and plainly which Drive videos play in a kiosk or with third-party cookies blocked');
    // The data format guide opens with the same value.
    const dataDoc = fs.readFileSync(path.join(ROOT, 'docs', 'DATA-FORMAT.md'), 'utf8').replace(/\s+/g, ' ');
    ok(!/never sees any data/.test(dataDoc), 'the data format guide no longer says 21Board never sees any data');
    const sdkDoc = fs.readFileSync(path.join(ROOT, 'docs', 'WIDGET-SDK.md'), 'utf8').replace(/\s+/g, ' '), prompt = fs.readFileSync(path.join(ROOT, 'docs', 'AI-PROMPT.md'), 'utf8');
    ok(/1\. \*\*No Internet\.\*\*/.test(sdkDoc), 'the SDK guide’s rule 1 is No Internet');
    ok(/\*\*No network at all\*\*/.test(prompt) && /Make NO network requests/.test(prompt), 'the AI prompt keeps its rules: no network at all');
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const yt = await stubVideos(ctx);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const reg = await page.evaluate(() => { const a = window.__board21.catalog().find(w => w.id === 'youtube-player'); return a && { name: a.name, version: a.version, entry: a.entry, files: a.files, languages: a.languages, clash: a.clash, permissions: a.permissions, win: a.win, color: a.color, icon: a.icon, external: a.external, description: a.description }; });
    ok(reg && reg.name === 'Player' && reg.version === '1.0.0' && reg.entry === 'widgets/youtube-player/index.html' && JSON.stringify(reg.files) === '["widgets/youtube-player/index.html","widgets/youtube-player/video-links.js","widgets/youtube-player/live.js","widgets/site-live.js","widgets/youtube-player/words.js"]' &&
      reg.clash === 'later' && reg.permissions.length === 0 && !reg.external && reg.win.width === 480 && reg.win.height === 270 && reg.win.minWidth === 160 && reg.win.minHeight === 120 && !reg.win.aspectRatio && reg.description,
      `it is in the registry as the Player (its id still youtube-player): version 1.0.0, five files (the page, video-links.js, live.js, site-live.js, and words.js), clash 'later', no extra permissions, 480 × 270, at least 160 × 120 (a picture’s; the widget raises it for a video), no shape lock (${JSON.stringify(reg && reg.win)})`);
    ok(reg && reg.description === 'Show a video, a Google file, a picture, or a PDF.' && /<title>Player<\/title>/.test(src), `its description and page title (${reg && reg.description})`);
    const manifest = JSON.parse(/<script type="application\/json" id="board21-widget">([\s\S]*?)<\/script>/.exec(src)[1]);
    ok(manifest.id === 'youtube-player' && manifest.name === reg.name && manifest.version === reg.version && ['width', 'height', 'minWidth', 'minHeight'].every(k => manifest.window[k] === reg.win[k]) &&
      JSON.stringify(manifest.languages) === JSON.stringify(reg.languages), 'its manifest block matches the registry entry');
    ok(/^<svg viewBox="0 0 24 24">/.test(reg.icon) && contrast('rgb(255, 255, 255)', `rgb(${[1, 3, 5].map(i => parseInt(reg.color.slice(i, i + 2), 16)).join(', ')})`) >= 4.5 && reg.color.toLowerCase() !== '#ef4444',
      `its tile is a red of its own (${reg.color}, not the Timer’s #ef4444) with the white icon readable on it`);
    // In the Widget Picker; opening it shows the link box and asks YouTube for nothing.
    await page.click('.picker-btn.left'); await page.waitForTimeout(250);
    const tile = page.locator('[data-widget="youtube-player"]');
    ok(await tile.count() === 1 && (await tile.innerText()).trim() === 'Player', `the Widget Picker’s tile reads “Player” (${await tile.count() && (await tile.innerText()).trim()})`);
    await tile.click(); await page.waitForTimeout(1200);
    ok(await eventually(() => page.evaluate(() => { const w = window.__board21.state.wins.get('youtube-player:1'); return !!w && w.connected; })), 'tapping it opens a window, which connects');
    ok((await page.locator('.win[data-ikey="youtube-player:1"] .win-label').innerText()).trim() === 'Player', 'its window’s title is “Player”');
    let a = await ytLook(page);
    ok(a.ask && !a.player && !a.offline && a.frames === 0 && yt.hits.length === 0, 'a new window shows the link box, and nothing is asked of YouTube yet');
    ok(await ytMenu(page) === '', `the link box has no window menu items of its own (${await ytMenu(page)})`);
    const box = await ytWin(page).locator('html').evaluate(() => ({ help: document.getElementById('help').textContent, go: document.getElementById('go').textContent.trim(),
      label: document.getElementById('link').getAttribute('aria-label'), focused: document.activeElement !== document.body }));
    ok(box.help === 'From YouTube, Vimeo, Google Drive, Docs, Sheets, Slides, or Forms.' && box.go === 'Show' && box.label === 'Link' && !box.focused,
      `the link box, where it shows: a field named Link, the sources as its description, and Show; nothing takes the focus by itself (no keyboard popping up): ${JSON.stringify(box)}`);

    // Links: every form it reads, and what it turns away.
    const forms = [
      [`https://www.youtube.com/watch?v=${VID}`, VID, 0], [`https://www.youtube.com/watch?feature=share&v=${VID}`, VID, 0], [`https://youtu.be/${VID}?si=Ab12Cd34`, VID, 0],
      [`https://www.youtube.com/embed/${VID}`, VID, 0], [`https://www.youtube.com/v/${VID}`, VID, 0], [`https://www.youtube.com/shorts/${VID}?feature=share`, VID, 0],
      [`https://www.youtube.com/live/${VID}?feature=shared`, VID, 0], [`https://www.youtube-nocookie.com/embed/${VID}`, VID, 0], [VID, VID, 0], [`  ${VID2}  `, VID2, 0],
      [`https://m.youtube.com/watch?v=${VID}`, VID, 0], [`https://music.youtube.com/watch?v=${VID}&list=RDAMVM${VID}`, VID, 0], [`youtube.com/watch?v=${VID}`, VID, 0],
      [`www.youtube.com/watch?v=${VID}`, VID, 0], [`http://youtube.com/watch?v=${VID}`, VID, 0], [`https://WWW.YouTube.com/watch?v=${VID}`, VID, 0], [`Watch this: https://youtu.be/${VID2} please`, VID2, 0],
      [`https://youtu.be/${VID}?t=90`, VID, 90], [`https://www.youtube.com/watch?v=${VID}&t=1m30s`, VID, 90], [`https://www.youtube.com/embed/${VID}?start=45`, VID, 45],
      [`https://www.youtube.com/watch?v=${VID}#t=2m`, VID, 120], [`https://youtu.be/${VID}?t=1h2m3s`, VID, 3723], [`https://youtu.be/${VID}?t=0`, VID, 0], [`https://youtu.be/${VID}?t=soon`, VID, 0],
      // (as teachers paste them: YouTube's Share › Embed code, and a link with punctuation or quotes around it)
      [EMBED_CODE, VID, 0], [`Watch this: https://youtu.be/${VID}.`, VID, 0], [`(https://youtu.be/${VID})`, VID, 0], [`https://youtu.be/${VID2}, then answer the questions`, VID2, 0],
      [`"https://youtu.be/${VID}?t=90"`, VID, 90], [`'https://www.youtube.com/watch?v=${VID2}'`, VID2, 0], [`<https://www.youtube.com/watch?v=${VID}>`, VID, 0], [`See https://youtu.be/${VID}?t=45!`, VID, 45],
      [`[https://youtu.be/${VID}];`, VID, 0], [`\u200bhttps://youtu.be/${VID}\u200b`, VID, 0],
      // (Share \u203a Embed with Start at, whose start comes after &amp;; a link in the curly quotes Docs, Slides and Word write)
      [EMBED_CODE.replace('?si=AbCdEf123', '?si=AbCdEf123&amp;start=90'), VID, 90], [`\u201chttps://youtu.be/${VID}?t=90\u201d`, VID, 90], [`\u2018https://www.youtube.com/watch?v=${VID2}\u2019`, VID2, 0]
    ];
    const bad = ['', 'hello there', 'https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG', 'https://www.youtube.com/@ccsd21', 'https://www.dailymotion.com/video/x8abc12',
      `https://example.com/watch?v=${VID}`, `https://www.youtube.com.example.org/watch?v=${VID}`, `https://notyoutube.com/watch?v=${VID}`, 'javascript:alert(1)', VID.slice(0, 10),
      `https://www.youtube.com/watch?v=${VID}%22%3E%3Cimg`, `https://www.youtube.com/watch?v=${VID}<script>`, `https://www.youtube.com/results?search_query=${VID}`,
      PLAYLIST_EMBED, 'videoseries', `(https://www.youtube.com/watch?v=${VID}<script>)`];
    const parsed = await ytWin(page).locator('html').evaluate((html, [forms, bad]) => ({
      good: forms.map(([t]) => parseLink(t)), bad: bad.map(t => parseLink(t)) }), [forms, bad]);
    const wrong = forms.filter(([t, id, start], i) => !parsed.good[i] || parsed.good[i].source !== 'youtube' || parsed.good[i].id !== id || parsed.good[i].start !== start).map(([t], i) => t + ' → ' + JSON.stringify(parsed.good[forms.findIndex(f => f[0] === t)]));
    ok(!wrong.length, `every form of link is read, with its start time (${forms.length} forms${wrong.length ? '; wrong: ' + wrong.join('; ') : ''})`);
    const let_ = bad.filter((t, i) => parsed.bad[i] !== null);
    ok(!let_.length, `text that isn't a link to a YouTube video is turned away (${bad.length} kinds${let_.length ? '; let through: ' + let_.join(', ') : ''})`);
    ok(await ytBox(page), 'Paste link refused: the link box shows');
    await ytWin(page).locator('#go').click(); await page.waitForTimeout(200);
    a = await ytLook(page);
    ok(a.ask && a.err === VMSG.empty && a.frames === 0, `Show with nothing typed says what to do (${a.err})`);
    await ytShow(page, 'https://www.dailymotion.com/video/x8abc12');
    a = await ytLook(page);
    ok(a.ask && a.err === VMSG.none && a.frames === 0 && await ytData(page) === null && yt.hits.length === 0, `a link to a video on another site gets a clear message, and nothing is saved or loaded (${a.err})`);
    await ytShow(page, PLAYLIST_EMBED);
    a = await ytLook(page);
    ok(a.ask && a.err === VMSG.list && a.frames === 0 && await ytData(page) === null && yt.hits.length === 0, `a playlist’s embed link (embed/videoseries) says it’s a list, not YouTube’s error in the window (${a.err})`);
    await ytWin(page).locator('#link').press('x');
    ok((await ytLook(page)).err === '', 'typing again takes the message away');

    // A video: YouTube's frame fills the window, with the address, rules and Referer it should have.
    await ytShow(page, `https://www.youtube.com/watch?v=${VID}`);
    a = await ytLook(page);
    ok(a.player && !a.ask && a.frames === 1 && a.src === EMBED(VID), `Show video puts YouTube’s player in the window: ${a.src}`);
    const saved1 = { source: 'youtube', videoId: VID, videoUrl: `https://www.youtube.com/watch?v=${VID}`, history: [{ source: 'youtube', videoId: VID, videoUrl: `https://www.youtube.com/watch?v=${VID}` }] };
    ok(await eventually(async () => JSON.stringify(await ytData(page)) === JSON.stringify(saved1), 3000), `it is saved as { source, videoId, videoUrl, history } (the title YouTube gives goes into the History with the window’s next change) (${JSON.stringify(await ytData(page))})`);
    const fr = await ytWin(page).locator('#player iframe').evaluate(f => ({ host: new URL(f.src).host, allow: f.getAttribute('allow'), fs: f.hasAttribute('allowfullscreen'), ref: f.getAttribute('referrerpolicy'), title: f.title, sandbox: f.hasAttribute('sandbox') }));
    ok(fr.host === 'www.youtube.com' && !/autoplay=/.test(a.src), `the frame comes from www.youtube.com, with no autoplay parameter (${fr.host})`);
    ok(fr.allow.split(/;\s*/).sort().join() === 'autoplay,clipboard-write,encrypted-media,fullscreen,picture-in-picture' && fr.fs && fr.ref === 'strict-origin-when-cross-origin' && !fr.sandbox,
      `allow="${fr.allow}" (no web-share), allowfullscreen, referrerpolicy="${fr.ref}"`);
    ok(await eventually(async () => ytFrames(page).length === 1), 'the stand-in for YouTube loads in it');
    const ref = await ytFrames(page)[0].evaluate(() => window.__ref);
    ok(ref === BASE, `YouTube is told where the board is (Referer ${ref}), as its embeds require`);
    const cover = await ytWin(page).locator('html').evaluate(() => { const f = document.querySelector('#player iframe'), out = [];
      for (const fx of [0.02, 0.25, 0.5, 0.75, 0.98]) for (const fy of [0.02, 0.25, 0.5, 0.75, 0.98]) out.push(document.elementFromPoint(innerWidth * fx, innerHeight * fy) === f);
      const r = f.getBoundingClientRect(); return { all: out.every(Boolean), fills: r.left === 0 && r.top === 0 && Math.abs(r.width - innerWidth) < 1 && Math.abs(r.height - innerHeight) < 1, bg: getComputedStyle(document.getElementById('player')).backgroundColor }; });
    ok(cover.all && cover.fills && cover.bg === 'rgb(0, 0, 0)', 'the frame fills the window on black, and nothing of the widget’s is drawn over any part of it');
    ok(await ytMenu(page) === `Show captions | — | Open in YouTube | — | Remove video | — | History | ${YT_LABEL[VID]}`, `with a video, the window menu has the controls, then the History (${await ytMenu(page)})`);
    // Open in YouTube: the watch page in a new tab.
    const [tab] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null), ytChoose(page, 'Open in YouTube')]);
    ok(!!tab && tab.url() === `https://www.youtube.com/watch?v=${VID}`, `Open in YouTube opens the video’s watch page in a new tab (${tab && tab.url()})`);
    if (tab) { ok(await tab.evaluate(() => window.opener === null), 'the new tab can’t reach the board (noopener)'); await tab.close(); }
    ok((await ytLook(page)).player, 'and the video stays in its window');
    // A start time from the link goes into the saved content and the player's address (and the watch page's).
    await ytChoose(page, 'Remove video'); await ytShow(page, `https://youtu.be/${VID2}?t=1m30s`);
    a = await ytLook(page);
    ok(a.src === EMBED(VID2, '&start=90') && (await ytData(page)).start === 90, `a start time in the link (t=1m30s) is kept and passed to the player (${a.src})`);
    const [tab2] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null), ytChoose(page, 'Open in YouTube')]);
    ok(!!tab2 && tab2.url() === `https://www.youtube.com/watch?v=${VID2}&t=90s`, `Open in YouTube starts there too (${tab2 && tab2.url()})`);
    if (tab2) await tab2.close();
    // YouTube's embed code, pasted whole: the video shows, and only its link is kept.
    await ytChoose(page, 'Remove video'); await ytShow(page, EMBED_CODE);
    a = await ytLook(page);
    ok(a.player && a.src === EMBED(VID) && (await ytData(page)).videoUrl === `https://www.youtube.com/embed/${VID}?si=AbCdEf123`, `YouTube’s Share › Embed code, pasted whole, shows the video and keeps just its link (${a.src}; ${(await ytData(page)).videoUrl})`);

    // Kiosk mode: no Open in YouTube (a kiosk can't open new windows).
    const k = await ctx.newPage(); k.on('pageerror', e => errors.push('[kiosk] ' + e.message));
    await k.goto(BASE + '?kiosk=yes'); await boardUp(k);
    ok(await eventually(async () => (await ytLook(k)).player), 'kiosk mode shows the video too');
    ok(await ytMenu(k) === `Show captions | — | Remove video | — | History | ${YT_LABEL[VID]} | Big Buck Bunny 60fps 4K - Official… (from 1:30)`, `in kiosk mode the menu leaves out Open in YouTube, and keeps the History (${await ytMenu(k)})`);
    await k.close();
    // Settings → About says where the work is stored.
    await openSettings(page, ['about']);
    const about = (await page.locator('#settings .about').innerText()).replace(/\s+/g, ' ');
    ok(about.endsWith(' Your work is stored only on this device.') && !/sends nothing|YouTube/.test(about), `Settings → About says the work is stored only on this device (${about.slice(about.indexOf('·') + 1).trim()})`);
    await page.keyboard.press('Escape');
    // In Русский the player's frame is named in Russian, and the window menu, its History included, stays English.
    const enMenu = await ytMenu(page);
    ok(enMenu === `Show captions | — | Open in YouTube | — | Remove video | — | History | ${YT_LABEL[VID]} | Big Buck Bunny 60fps 4K - Official… (from 1:30)`, `the window menu with a video and a History (${enMenu})`);
    ok(await setLanguage(page, 'youtube-player:1', 'ru'), 'the Video Player switches to Русский from its menu');
    const player = wordsOf('youtube-player', 'ru').t('player', { site: 'YouTube' });
    ok(await eventually(async () => await ytWin(page).locator('html').evaluate(() => { const f = document.querySelector('#player iframe'); return f && f.title; }) === player) && await eventually(async () => await ytMenu(page) === enMenu),
      `Русский: the player is named “${player}”, and the window menu stays English (${await ytMenu(page)})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Video Player: nothing plays behind the link box (Remove video here and in another tab, Cancel, Reset, another page), reload, saved data checked, offline', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const yt = await stubVideos(ctx);
    const errors = [];
    const A = await ctx.newPage(); A.on('pageerror', e => errors.push('[A] ' + e.message));
    await A.goto(BASE); await boardUp(A);
    await addWin(A, 'youtube-player');
    await ytShow(A, `https://youtu.be/${VID}`);
    ok(await eventually(async () => (await ytLook(A)).player && ytFrames(A).length === 1), 'a video shows');
    await A.reload(); await boardUp(A);
    ok(await eventually(async () => (await ytLook(A)).src === EMBED(VID) && ytFrames(A).length === 1), 'after a reload the same video shows');
    const B = await ctx.newPage(); B.on('pageerror', e => errors.push('[B] ' + e.message));
    await B.goto(BASE); await boardUp(B);
    ok(await eventually(async () => (await ytLook(B)).player && ytFrames(B).length === 1), 'a second tab shows it too');

    // Another video, from the link box: both tabs show it.
    let loads, a;
    await ytChoose(A, 'Remove video'); await ytShow(A, `https://www.youtube.com/watch?v=${VID2}`);
    ok(await eventually(async () => (await ytLook(A)).src === EMBED(VID2) && (await ytLook(B)).src === EMBED(VID2) && ytFrames(A).length === 1 && ytFrames(B).length === 1), 'a new video shows in both tabs, one frame in each');
    // Remove video, here: both tabs drop the frame.
    await ytChoose(A, 'Remove video');
    a = await ytLook(A);
    const removed = { videoId: null, videoUrl: '', history: [{ source: 'youtube', videoId: VID2, videoUrl: `https://www.youtube.com/watch?v=${VID2}`, title: YT_TITLES[VID2] }, { source: 'youtube', videoId: VID, videoUrl: `https://youtu.be/${VID}`, title: YT_TITLES[VID] }] };
    ok(a.ask && a.frames === 0 && ytFrames(A).length === 0 && a.link === '' && !a.cancel && JSON.stringify(await ytData(A)) === JSON.stringify(removed),
      `Remove video: the frame is removed, an empty link box shows, and the content says there is no video, as a change of its own (Board Sync: a later Remove video wins), its History kept (${JSON.stringify(await ytData(A))})`);
    ok(await eventually(async () => { const b = await ytLook(B); return b.ask && b.frames === 0 && ytFrames(B).length === 0; }), 'the other tab removes its frame too (no sound left playing there)');
    // Remove video in the other tab.
    await ytShow(A, VID);
    ok(await eventually(async () => (await ytLook(B)).player), 'a video again (typed as its id)');
    await ytChoose(B, 'Remove video');
    ok(await eventually(async () => { const x = await ytLook(A); return x.ask && x.frames === 0 && ytFrames(A).length === 0 && x.link === ''; }), 'Remove video in the other tab removes the frame here');
    // Typing in the box here while the other tab picks a video: what's typed stays, Cancel then shows that video.
    await ytBox(A);
    await ytWin(A).locator('#link').fill('https://youtu.be/');
    await ytShow(B, `https://youtu.be/${VID2}`);
    await A.waitForTimeout(600);
    a = await ytLook(A);
    ok(a.ask && a.link === 'https://youtu.be/' && a.cancel && a.frames === 0, 'a video chosen in another tab while a link is being typed here leaves the box and its text alone, and offers Cancel');
    await ytWin(A).locator('#cancel').click(); await A.waitForTimeout(500);
    ok((await ytLook(A)).src === EMBED(VID2), 'Cancel then shows the other tab’s video');
    // Reset (window menu).
    await A.click('.win[data-ikey="youtube-player:1"] .win-label'); await A.click('#menu [data-act="reset"]'); await A.click('#menu [data-act="reset-yes"]');
    ok(await eventually(async () => { const x = await ytLook(A), y = await ytLook(B); return x.ask && y.ask && x.frames + y.frames === 0 && ytFrames(A).length + ytFrames(B).length === 0; }), 'Reset: the link box in both tabs, and no YouTube frame left anywhere');
    ok(await ytData(A) === null, 'and the video is no longer saved');
    // Another page: its windows stop (every tab goes there).
    await ytShow(A, VID);
    ok(await eventually(async () => ytFrames(A).length === 1 && ytFrames(B).length === 1), 'a video in both tabs again');
    await A.evaluate(() => window.__board21.pages.create({ end: true, name: 'Two' }));
    ok(await eventually(async () => ytFrames(A).length === 0 && ytFrames(B).length === 0), 'going to another page removes the frame (in every tab): nothing plays out of sight');
    const went = await A.evaluate(() => window.__board21.pages.go(window.__board21.pages.ids()[0]));
    const shown = async () => `page ${await A.evaluate(() => window.__board21.state.boardId)}, ${await A.locator('.win[data-ikey="youtube-player:1"]').count() ? 'its window' : 'no Video Player window'}, ${ytFrames(A).map(f => f.url().split('?')[0]).join(', ') || 'no video'}`;
    ok(await eventually(async () => (await ytLook(A)).src === EMBED(VID) && ytFrames(A).length === 1), `coming back shows the video again (${went ? 'went back' : 'didn’t go back'}: ${await shown()})`);
    // Closing the window removes it too.
    await A.evaluate(() => window.__board21.closeWin('youtube-player:1', { quiet: true }));
    ok(await eventually(async () => ytFrames(A).length === 0 && ytFrames(B).length === 0), 'closing the window removes the frame');
    await A.evaluate(() => window.__board21.openWidget('youtube-player'));
    ok(await eventually(async () => (await ytLook(A)).player), `opening it again shows the saved video (${await shown()})`);
    await B.close();

    // Offline: a calm message instead of the browser's error page; the video comes back online.
    await ctx.setOffline(true); await A.waitForTimeout(500);
    a = await ytLook(A);
    ok(a.offline && !a.player && !a.ask && a.frames === 0 && ytFrames(A).length === 0, 'offline, the frame goes and a message shows in its place');
    ok(a.text === 'You’re offline. The video comes back when you’re online.', `the message: “${a.text}”`);
    const kept = await ytData(A);
    ok(kept && kept.videoId === VID, `the saved video is kept (${kept ? kept.videoId : 'nothing saved'})`);
    ok(await ytMenu(A) === `Show captions | — | Open in YouTube | — | Remove video | — | History | ${YT_LABEL[VID]}`, `the menu still has the controls and the History (${await ytMenu(A)})`);
    loads = yt.embeds();
    await ytChoose(A, 'Remove video'); await ytShow(A, `https://youtu.be/${VID2}`);
    a = await ytLook(A);
    ok(a.offline && a.frames === 0 && (await ytData(A)).videoId === VID2 && yt.embeds() === loads, 'a video chosen while offline is saved, and shows the message instead of loading');
    await ctx.setOffline(false); await A.waitForTimeout(600);
    ok(await eventually(async () => { const x = await ytLook(A); return x.player && x.src === EMBED(VID2) && ytFrames(A).length === 1; }), 'back online, the video comes back by itself');

    // Saved content is checked before it is used: anything else shows the link box, loads nothing, makes no markup.
    const send = d => A.evaluate(d => window.__board21.state.wins.get('youtube-player:1').post('data', { data: d, reason: 'remote' }), d);
    const evil = '"><img src=x onerror="top.document.title=\'PWNED\'">';
    const crafted = [{ videoId: 'short' }, { videoId: VID + evil, videoUrl: evil }, { videoId: 12345678901, videoUrl: '' }, { videoId: VID, videoUrl: 42 }, { videoId: VID, videoUrl: 'x'.repeat(5000) },
      { videoId: VID }, { videoId: '../../evi/l' }, 'dQw4w9WgXcQ', [VID], { videoId: ['dQw4w9WgXcQ'], videoUrl: '' }, { videoId: 'javascript:a', videoUrl: '' }, 7, true];
    const wrongly = [];
    for (const d of crafted) {
      await send({ videoId: VID, videoUrl: `https://youtu.be/${VID}` }); await A.waitForTimeout(250);
      loads = yt.embeds();
      await send(d); await A.waitForTimeout(250);
      const x = await ytLook(A);
      if (!(x.ask && x.frames === 0 && x.link === '' && yt.embeds() === loads)) wrongly.push(JSON.stringify(d).slice(0, 60));
    }
    ok(!wrongly.length, `damaged content from another tab or device shows the link box (${crafted.length} kinds${wrongly.length ? '; not: ' + wrongly.join(', ') : ''})`);
    await send({ videoId: VID2, videoUrl: evil, start: 'soon' }); await A.waitForTimeout(300);
    ok((await ytLook(A)).src === EMBED(VID2), 'a start time that isn’t a number of seconds is left out (the video starts at the beginning)');
    await send({ videoId: VID2, videoUrl: '', start: 1e9 }); await A.waitForTimeout(300);
    ok((await ytLook(A)).src === EMBED(VID2), 'and so is one longer than a day');
    await send({ videoId: VID, videoUrl: evil, start: 75 }); await A.waitForTimeout(300);
    ok((await ytLook(A)).src === EMBED(VID, '&start=75') && await ytWin(A).locator('html').evaluate(() => document.querySelectorAll('img:not(#img), [onerror]').length === 0), 'a saved start time is used, and a saved link makes no markup');
    // The same from a file: it opens with the link box.
    const file = { format: '21board', formatVersion: 1, kind: 'full', board: { name: 'Crafted' }, instances: [
      { widgetId: 'youtube-player', instance: 1, open: true, z: 1, rect: { x: 40, y: 40, w: 480, h: 310 }, config: null, data: { videoId: VID + '"><script>top.document.title="PWNED"</script>', videoUrl: evil } },
      { widgetId: 'youtube-player', instance: 2, open: true, z: 2, rect: { x: 600, y: 40, w: 480, h: 310 }, config: null, data: { videoId: VID2, videoUrl: `https://youtu.be/${VID2}`, start: -5 } }] };
    await A.evaluate(f => window.__board21.applyImport(f, 'replace'), file); await A.waitForTimeout(1500);
    const c1 = await ytLook(A, 'youtube-player:1'), c2 = await ytLook(A, 'youtube-player:2');
    ok(c1.ask && c1.frames === 0 && c2.src === EMBED(VID2) && await A.title() !== 'PWNED', `from an imported file too: damaged content shows the link box, a bad start time is dropped (${c2.src})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Video Player: light and dark, at least 200 × 200 on screen (1366 × 768 and 1920 × 1080, every size and both board shapes), export and import', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await stubVideos(ctx);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    await addWin(page, 'youtube-player');
    // The link box in the board's light and dark themes, with its error and Cancel showing: every text readable.
    await ytShow(page, `https://youtu.be/${VID}`);
    let other = await ctx.newPage(); await other.goto(BASE); await boardUp(other);
    ok(await linkBoxWithCancel(page, other), 'a video picked in another tab while a link is typed offers Cancel');
    await ytWin(page).locator('#link').fill('not a link'); await ytWin(page).locator('#link').press('Enter'); await page.waitForTimeout(300);
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme }); await page.waitForTimeout(500);
      const c = await ytWin(page).locator('html').evaluate(() => {
        const cs = e => getComputedStyle(e), bg = cs(document.body).backgroundColor, $ = id => document.getElementById(id);
        const pairs = { field: [$('link'), cs($('link')).backgroundColor], error: [$('err'), bg], show: [$('go'), cs($('go')).backgroundColor], cancel: [$('cancel'), cs($('cancel')).backgroundColor],
          select: [$('select'), cs($('select')).backgroundColor], name: [document.querySelector('#fileSrcs .src'), bg] };
        const out = {};
        for (const [k, [el, back]] of Object.entries(pairs)) out[k] = [cs(el).color, back, cs(el).fontSize, cs(el).fontFamily];
        const v = n => getComputedStyle(document.documentElement).getPropertyValue('--b21-' + n).trim();
        return { out, bg, palette: { bg: v('bg'), accent: v('accent') }, goBg: cs($('go')).backgroundColor, theme: document.documentElement.getAttribute('data-b21-theme'),
          big: ['link', 'go', 'cancel', 'select'].every(id => $(id).getBoundingClientRect().height >= 44), font: (() => { const t = document.createElement('span'); t.style.fontFamily = 'var(--b21-font)'; document.body.append(t);
            const want = cs(t).fontFamily; t.remove(); return [document.body, $('link'), $('go'), $('cancel'), $('select')].every(e => cs(e).fontFamily === want); })() };
      });
      const low = Object.entries(c.out).map(([k, [fg, back]]) => [k, contrast(fg, back)]).filter(([, r]) => r < 4.5);
      ok(c.theme === scheme && !low.length, `${scheme}: every text in the link box, and Select file… with its names, is readable, 4.5:1 or more (${Object.entries(c.out).map(([k, [fg, back]]) => k + ' ' + contrast(fg, back).toFixed(1)).join(', ')})`);
      const hex = h => `rgb(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(', ')})`;
      ok(c.bg === hex(c.palette.bg) && c.goBg === hex(c.palette.accent) && c.font, `${scheme}: it takes the board’s colors (background ${c.bg}, Show video in the accent ${c.goBg}) and its font`);
      ok(c.big && Object.values(c.out).every(([, , size]) => parseFloat(size) >= 14), `${scheme}: field and buttons at least 44 px tall, no text under 14 px`);
      await page.screenshot({ path: OUT + `yt-linkbox-${scheme}.png`, clip: await page.locator('.win[data-ikey="youtube-player:1"]').boundingBox() });
    }
    await page.emulateMedia({ colorScheme: 'light' });
    await ytWin(page).locator('#cancel').click(); await page.waitForTimeout(400);
    await other.close();

    // At least 200 × 200 as drawn, and in YouTube's own frame, at the smallest size the window can be, on both screens,
    // at every size of windows and menus, on both board shapes (and no bigger than that needs).
    const fails = [], seen = [];
    for (const [w, h] of [[1366, 768], [1920, 1080]]) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300);
      for (const shape of ['16:9', 'free']) {
        await page.evaluate(s => window.__board21.setBoardShape(s), shape);
        for (const sc of [0.5, 0.6, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2]) {
          await page.evaluate(sc => { window.__board21.setBoardScale(sc); window.__board21.setRect('youtube-player:1', { x: 20, y: 20, w: 50, h: 60 }); }, sc);
          let m = null;
          const measure = async () => {
            const outer = await page.evaluate(() => { const r = document.querySelector('.win[data-ikey="youtube-player:1"] iframe').getBoundingClientRect(); return { w: r.width, h: r.height, zoom: window.__board21.zoom.s }; });
            const inner = await ytWin(page).locator('html').evaluate(() => { const f = document.querySelector('#player iframe'); if (!f) return null; const r = f.getBoundingClientRect(); return { w: r.width, h: r.height, iw: innerWidth, ih: innerHeight }; });
            if (!inner) return null;
            return { drawnW: outer.w * inner.w / inner.iw, drawnH: outer.h * inner.h / inner.ih, cssW: inner.w, cssH: inner.h, zoom: outer.zoom };
          };
          const good = x => x && x.drawnW >= 199.5 && x.drawnH >= 199.5 && x.cssW >= 200 && x.cssH >= 200;
          // (once it has settled: the window may still be moving to its new size)
          await eventually(async () => { const m0 = await measure(); await page.waitForTimeout(300); m = await measure();
            return good(m) && !!m0 && ['drawnW', 'drawnH', 'cssW', 'cssH'].every(k => Math.abs(m[k] - m0[k]) < 0.5); }, 4000);
          const label = `${w}×${h} ${shape} ${Math.round(sc * 100)}%`;
          // (no bigger than needed either: the board tells the widget its zoom rounded to 0.01, so it may be a few px over)
          if (!good(m) || Math.min(m.drawnW, m.cssW) > 206 || Math.min(m.drawnH, m.cssH) > 206) fails.push(`${label}: ${m ? [m.drawnW, m.drawnH, m.cssW, m.cssH].map(v => Math.round(v)).join('/') : 'no player'}`);
          else seen.push(`${label} ${Math.round(m.drawnW)}×${Math.round(m.drawnH)}`);
        }
      }
    }
    ok(!fails.length, `the player is never smaller than 200 × 200, on screen or in its own frame, at the window’s smallest size (48 setups${fails.length ? '; too small or bigger than needed: ' + fails.join('; ') : ''})`);
    console.log('    smallest players drawn:', seen.filter(s => / (50|80|200)%/.test(s)).join(', '));
    // The minimum only draws the window bigger: the size it was given is kept, to come back when the minimum goes down.
    const kept = await page.evaluate(() => window.__board21.state.insts.get('youtube-player:1').rect);
    ok(kept.w === 50 && kept.h === 60, `the window’s saved size stays as it was set (${kept.w} × ${kept.h})`);
    await page.setViewportSize({ width: 1920, height: 1080 }); await page.evaluate(() => { window.__board21.setBoardShape('16:9'); window.__board21.setBoardScale(0.8); });

    // The link box at its smallest where the board draws it no smaller than its CSS size (Size 200% on a 1920 × 1080
    // panel: the window's own 200 × 200 minimum), with Cancel and either message: all of it fits without scrolling.
    await page.evaluate(() => { window.__board21.setBoardScale(2); window.__board21.setRect('youtube-player:1', { x: 20, y: 20, w: 50, h: 60 }); }); await page.waitForTimeout(600);
    other = await ctx.newPage(); await other.goto(BASE); await boardUp(other);
    await linkBoxWithCancel(page, other);
    const tight = [], fitted = [], said = new Set();
    // (text that gets each of the link box's messages)
    const G = '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms', texts = ['not a link', '', 'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz012345', 'https://vimeo.com/showcase/11223344',
      'https://forms.gle/AbCdEf123', `https://docs.google.com/forms/d/${G}/edit`, `https://docs.google.com/drawings/d/e/2PACX-${G}/pub?w=960&h=720`, 'https://docs.google.com/presentation/u/0/',
      `https://docs.google.com/presentation/d/${G.slice(0, 20)}/edit`];
    {
      for (const text of texts) {
        await ytWin(page).locator('#link').fill(text); await ytWin(page).locator('#go').click(); await page.waitForTimeout(300);
        const r = await ytWin(page).locator('html').evaluate(async () => {
          await document.fonts.ready;
          const $ = id => document.getElementById(id);
          const off = ['link', 'err', 'cancel', 'go'].filter(id => { const b = $(id).getBoundingClientRect(); return b.bottom > innerHeight + 0.5 || b.right > innerWidth + 0.5; });
          return { w: innerWidth, h: innerHeight, scrolls: $('ask').scrollHeight > $('ask').clientHeight + 1, off, err: $('err').textContent, cancel: !$('cancel').hidden };
        });
        const label = `“${r.err}”, ${r.w} × ${r.h}`;
        said.add(r.err);
        if (r.scrolls || r.off.length || !r.cancel || !r.err || r.w > 202 || r.h > 202) tight.push(`${label}: ${r.scrolls ? 'scrolls' : ''}${r.off.length ? ', cut off: ' + r.off.join(' ') : ''}`);
        else fitted.push(label);
      }
    }
    ok(!tight.length && fitted.length === texts.length && Object.values(VMSG).every(m => said.has(m)),
      `the smallest link box fits, with each of its ${Object.keys(VMSG).length} messages (${tight.length ? 'not: ' + tight.join('; ') : fitted.length + ' fitted, 200 × 200'})`);
    await ytWin(page).locator('#cancel').click(); await page.waitForTimeout(400);
    // The same in Українська, whose words are longer: each message from its table, nothing scrolls or is cut off, and
    // Cancel and Show keep one row, their words whole, with or without a message. Then at 281 × 231, where the
    // small-window rules stop.
    const UK = wordsOf('youtube-player', 'uk'), keys = ['none', 'empty', 'folder', 'list', 'short', 'form', 'drawing', 'presentations', 'cut'];
    ok(await setLanguage(page, 'youtube-player:1', 'uk') && await eventually(async () => (await ytLook(page)).player), 'the Video Player switches to Українська from its menu, back on its video');
    await linkBoxWithCancel(page, other);
    const ukBox = () => ytWin(page).locator('html').evaluate(async () => {
      await document.fonts.ready;
      const $ = id => document.getElementById(id), r = id => $(id).getBoundingClientRect(), c = r('cancel'), g = r('go'), whole = id => $(id).scrollWidth <= $(id).clientWidth && $(id).scrollHeight <= $(id).clientHeight;
      const off = ['link', 'err', 'cancel', 'go'].filter(id => { const b = r(id); return b.left < -0.5 || b.top < -0.5 || b.bottom > innerHeight + 0.5 || b.right > innerWidth + 0.5; });
      return { w: innerWidth, h: innerHeight, err: $('err').textContent, scrolls: $('ask').scrollHeight - $('ask').clientHeight, off, cancel: !$('cancel').hidden,
        row: Math.abs((c.top + c.bottom) / 2 - (g.top + g.bottom) / 2) <= 4, whole: whole('cancel') && whole('go') };
    });
    const ukFits = (b, key) => b.err === (key ? UK.t('say.' + key) : '') && b.scrolls <= 1 && !b.off.length && b.cancel && b.row && b.whole;
    let ukPlain = await ukBox();
    ok(ukPlain.w <= 202 && ukPlain.h <= 202 && ukFits(ukPlain, ''), `Українська at 200 × 200 with Cancel and no message: Cancel and Show share a row (${JSON.stringify(ukPlain)})`);
    const ukBad = [];
    for (const [i, text] of texts.entries()) {
      await ytWin(page).locator('#link').fill(text); await ytWin(page).locator('#go').click(); await page.waitForTimeout(300);
      const b = await ukBox();
      if (!ukFits(b, keys[i]) || b.w > 202 || b.h > 202) ukBad.push(JSON.stringify(b));
    }
    ok(!ukBad.length, `Українська at 200 × 200 with Cancel: each of the ${texts.length} messages from its table, nothing scrolls or is cut off, and Cancel and Show share a row, their words whole${ukBad.length ? ' (not: ' + ukBad.join('; ') + ')' : ''}`);
    await page.evaluate(() => window.__board21.setRect('youtube-player:1', { x: 20, y: 20, w: 281, h: 271 })); await page.waitForTimeout(600);
    await ytWin(page).locator('#link').fill(''); await page.waitForTimeout(300);
    ukPlain = await ukBox();
    ok(ukPlain.w === 281 && ukPlain.h === 231 && ukFits(ukPlain, ''), `Українська at 281 × 231 with Cancel and no message: the same (${JSON.stringify(ukPlain)})`);
    await ytWin(page).locator('#link').fill(texts[0]); await ytWin(page).locator('#go').click(); await page.waitForTimeout(300);
    const uk281 = await ukBox();
    ok(uk281.w === 281 && uk281.h === 231 && ukFits(uk281, keys[0]), `Українська at 281 × 231 with Cancel and a message: the same (${JSON.stringify(uk281)})`);
    await ytWin(page).locator('#cancel').click(); await page.waitForTimeout(400);
    ok(await setLanguage(page, 'youtube-player:1', 'en'), 'and back to English');
    await page.evaluate(() => window.__board21.setRect('youtube-player:1', { x: 20, y: 20, w: 50, h: 60 })); await page.waitForTimeout(400);
    await other.close();

    // A window that fills the board: the board's own ▦ buttons and clock sit over its bottom corners, so YouTube's
    // player ends above them, on black, and nothing of the board's covers any part of it (its controls are at its foot).
    // (The clock On: Auto, the default, shows it only in full screen.)
    await setCornerClock(page, 'on');
    const ytOnScreen = async () => {
      const top = await page.evaluate(() => { const vis = e => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return !e.hidden && s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0; };
        const r = document.querySelector('.win[data-ikey="youtube-player:1"] iframe').getBoundingClientRect();
        return { x: r.left, y: r.top, w: r.width, h: r.height, marks: Array.from(document.querySelectorAll('.picker-btn, .corner-clock')).filter(vis).map(e => { const b = e.getBoundingClientRect(); return { name: e.className, x: b.left, y: b.top, w: b.width, h: b.height }; }) }; });
      const f = await ytWin(page).locator('html').evaluate(() => { const e = document.querySelector('#player iframe'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, iw: innerWidth, ih: innerHeight }; });
      if (!f) return null;
      const sx = top.w / f.iw, sy = top.h / f.ih, yt = { x: top.x + f.x * sx, y: top.y + f.y * sy, w: f.w * sx, h: f.h * sy };
      const hit = top.marks.filter(c => Math.min(c.x + c.w, yt.x + yt.w) - Math.max(c.x, yt.x) > 0.5 && Math.min(c.y + c.h, yt.y + yt.h) - Math.max(c.y, yt.y) > 0.5).map(c => c.name);
      return { yt, hit, marks: top.marks.map(c => c.name), fills: Math.abs(f.h - f.ih) < 1 && Math.abs(f.w - f.iw) < 1 };
    };
    const covered = [], clear = [];
    for (const [w, h] of [[1366, 768], [1920, 1080]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(() => { window.__board21.setBoardScale(0.8); window.__board21.setMaximized('youtube-player:1', true); });
      let m = null;
      await eventually(async () => { await page.waitForTimeout(300); m = await ytOnScreen(); return !!m && m.marks.length >= 3 && !m.hit.length; }, 4000);
      const label = `${w} × ${h}`;
      if (!m || m.hit.length || m.marks.length < 3) covered.push(`${label}: ${m ? (m.hit.length ? 'covered by ' + m.hit.join(', ') : 'only ' + m.marks.join(', ')) : 'no player'}`);
      else clear.push(`${label}: player ${Math.round(m.yt.w)} × ${Math.round(m.yt.h)} clear of ${m.marks.join(', ')}`);
      await page.evaluate(() => window.__board21.setMaximized('youtube-player:1', false));
      ok(await eventually(async () => { const x = await ytOnScreen(); return !!x && x.fills; }), `${label}: back to its own size, the player fills the window again`);
    }
    ok(!covered.length, `in a window that fills the board, the board’s ▦ buttons and clock never cover YouTube’s player (${covered.length ? covered.join('; ') : clear.join('; ')})`);
    await page.setViewportSize({ width: 1920, height: 1080 }); await page.evaluate(() => window.__board21.setBoardScale(0.8));

    // Export and import carry the video and its History; a template leaves them out (they are content). (Another video
    // and back to this one from the History first: the titles found go into the content with those changes.)
    await page.evaluate(() => window.__board21.setRect('youtube-player:1', { x: 40, y: 40, w: 640, h: 400 })); await page.waitForTimeout(300);
    await ytChoose(page, 'Remove video'); await ytShow(page, `https://youtu.be/${VID2}`); await page.waitForTimeout(300);
    ok(await ytPick(page, YT_LABEL[VID]), 'back to the first video, from the History');
    const full = await page.evaluate(() => window.__board21.buildExport('full')), tpl = await page.evaluate(() => window.__board21.buildExport('template'));
    const fi = full.instances.find(i => i.widgetId === 'youtube-player'), ti = tpl.instances.find(i => i.widgetId === 'youtube-player');
    ok(fi && fi.data && fi.data.videoId === VID && JSON.stringify(fi.data.history) === JSON.stringify([{ source: 'youtube', videoId: VID, videoUrl: `https://youtu.be/${VID}`, title: YT_TITLES[VID] }, { source: 'youtube', videoId: VID2, videoUrl: `https://youtu.be/${VID2}`, title: YT_TITLES[VID2] }]) && ti && ti.data === null,
      `a full export has the video and its History, with the titles; a blank template has the window without them (${JSON.stringify(fi && fi.data)})`);
    const ctx2 = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const yt2 = await stubVideos(ctx2);
    const p2 = await ctx2.newPage(); p2.on('pageerror', e => errors.push('[2] ' + e.message));
    await p2.goto(BASE); await boardUp(p2);
    await p2.evaluate(f => window.__board21.applyImport(f, 'replace'), full);
    ok(await eventually(async () => (await ytLook(p2)).src === EMBED(VID) && ytFrames(p2).length === 1), 'importing it on another device shows the same video');
    ok(await eventually(async () => JSON.stringify(await ytHistory(p2)) === JSON.stringify(['✓ ' + YT_LABEL[VID], YT_LABEL[VID2]]), 2000) && yt2.oembeds() === 0, `and its History, by the titles in the file: YouTube isn’t asked for them (${JSON.stringify(await ytHistory(p2))}; ${yt2.oembeds()} requests)`);
    await p2.evaluate(f => window.__board21.applyImport(f, 'add'), tpl); await p2.waitForTimeout(1200);
    ok((await ytLook(p2, 'youtube-player:2')).ask, 'the template’s window opens with the link box');
    await ctx2.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Video Player: Board Sync, a YouTube video picked on one device and removed on the other before they synced (the later one wins)', async (browser) => {
    const errors = [];
    const A = await syncDev(browser, 'the laptop', errors), B = await syncDev(browser, 'the smartboard', errors);
    await stubVideos(A.c); await stubVideos(B.c);
    const VID3 = 'M7lc1UVf-VE';
    const ik = await addWin(A.p, 'youtube-player');
    await ytShow(A.p, `https://youtu.be/${VID}`, ik);
    await linkFolder(A.p); await deliver(A.p, B.p); await linkFolder(B.p); await exchange(A, B);
    const ikB = await ikOf(B.p, await A.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik));
    ok(!!ikB && await eventually(async () => (await ytLook(B.p, ikB)).src === EMBED(VID)), 'the smartboard shows the laptop’s video');
    const k = d => d === A ? ik : ikB;
    // (Remove video and a new link, or Remove video alone, as the teacher does it)
    const pick = async (d, id) => { if (!(await ytLook(d.p, k(d))).ask) await ytChoose(d.p, 'Remove video', k(d)); await ytShow(d.p, `https://youtu.be/${id}`, k(d)); };
    const remove = d => ytChoose(d.p, 'Remove video', k(d));
    const look = async d => { const l = await ytLook(d.p, k(d)), data = await ytData(d.p, k(d));
      return { view: l.ask ? 'ask' : l.player ? 'player ' + l.src.replace(/^.*embed\/([^?]*).*$/, '$1') : l.offline ? 'offline' : '?', frames: l.frames, video: data && data.videoId, wins: (await winList(d.p)).filter(x => x.widgetId === 'youtube-player').length }; };
    for (const [first, firstDo, then, thenDo, label, want] of [
      [B, d => pick(d, VID3), A, remove, 'a video picked on the smartboard, then removed on the laptop', null],
      [A, d => pick(d, VID3), B, remove, 'a video picked on the laptop, then removed on the smartboard', null],
      [A, remove, B, d => pick(d, VID3), 'removed on the laptop, then another video picked on the smartboard', VID3]]) {
      await pick(A, VID); await syncNow(A.p); await exchange(A, B); await A.p.waitForTimeout(500);   // (the same video on both to start with)
      // The first change goes to the folder; the other device doesn't get it before its own, 1.5 s later.
      await firstDo(first); await syncNow(first.p); await first.p.waitForTimeout(1500);
      await thenDo(then); await then.p.waitForTimeout(300); await syncNow(then.p);
      await exchange(A, B); await A.p.waitForTimeout(800);
      const a = await look(A), b = await look(B);
      const good = x => x.wins === 1 && x.video === want && (want ? x.view === 'player ' + want && x.frames === 1 : x.view === 'ask' && x.frames === 0);
      ok(good(a) && good(b), `${label} (later): ${want ? 'that video' : 'no video, and no YouTube frame,'} on both, with no copy (laptop ${JSON.stringify(a)}; smartboard ${JSON.stringify(b)})`);
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await A.c.close(); await B.c.close();
  }],
  ['Video Player: History in the window menu (the last five YouTube videos by their titles, the same video again, tapping one, Remove video, Reset, kiosk, reload, two tabs, an older release saving, content from before, saved history checked)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const yt = await stubVideos(ctx);
    // A YouTube cookie in this browser (as a signed-in student's would be): the request for a title must not carry it.
    await ctx.addCookies([{ name: 'PREF', value: 'f6=8', domain: '.youtube.com', path: '/', secure: true, sameSite: 'None' }]);
    const errors = [];
    const A = await ctx.newPage(); A.on('pageerror', e => errors.push('[A] ' + e.message));
    await A.goto(BASE); await boardUp(A);
    await addWin(A, 'youtube-player');
    ok(await ytHistory(A) === null && await ytMenu(A) === '', 'a new window has no History in its menu, not even the heading');
    const hist = async (p = A) => (await ytHistory(p)) || [];
    const same = async (want, p = A, ms = 3000) => eventually(async () => JSON.stringify(await hist(p)) === JSON.stringify(want), ms);
    const L = ids => ids.map((id, i) => (i ? '' : '✓ ') + YT_LABEL[id]);

    // One video: the History, by the title YouTube's oEmbed gives, checked.
    await ytShow(A, `https://www.youtube.com/watch?v=${VID}`);
    ok(await same(L([VID])), `after one video the menu has a History of it, by its title, checked (${(await hist()).join(' | ')})`);
    ok(await ytMenu(A) === `Show captions | — | Open in YouTube | — | Remove video | — | History | ${YT_LABEL[VID]}`, `the controls first, then the History under its heading (${await ytMenu(A)})`);
    const q = yt.asked[0] || {};
    ok(yt.oembeds() === 1 && q.url === OEMBED(VID), `its title was asked for once, from YouTube’s oEmbed (${q.url})`);
    ok(q.cookie === '' && q.referer === '' && q.origin === new URL(BASE).origin, `with no cookie and no Referer: only the Origin, which YouTube needs to answer (cookie “${q.cookie}”, Referer “${q.referer}”, Origin ${q.origin})`);
    // (and that means something: a request from the same page that does send cookies carries this one)
    await ytWin(A).locator('html').evaluate(() => fetch('https://www.youtube.com/oembed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=c00k1eCheck') + '&format=json', { credentials: 'include' }).catch(() => {}));
    const probe = yt.asked.find(x => x.id === 'c00k1eCheck');
    ok(!!probe && /PREF=f6=8/.test(probe.cookie), `(a request with cookies from the same page does carry YouTube’s cookie: “${probe && probe.cookie}”)`);
    yt.asked = yt.asked.filter(x => x !== probe);
    ok(JSON.stringify((await ytData(A)).history) === JSON.stringify([{ source: 'youtube', videoId: VID, videoUrl: `https://www.youtube.com/watch?v=${VID}` }]),
      'the History is saved in the window’s content; its title, found after, is not saved by itself (Board Sync would count that as a newer change: see “History with Board Sync”)');

    // Five more: the last five are kept, newest first, the one showing checked.
    const week = ['w4tErCyc1e0', 'mU1t1pl1c8n', 'pLaNtsGr0w5', 'S0larSyst3m', 'r3adAl0udPd'];
    for (const id of week) { await ytChoose(A, 'Remove video'); await ytShow(A, `https://youtu.be/${id}`); }
    let five = week.slice().reverse();
    ok(await same(L(five)), `after six videos the History keeps the last five, newest first, the one showing checked (${(await hist()).join(' | ')})`);
    ok(yt.oembeds() === 6 && week.every(id => yt.oembeds(id) === 1), `each title was asked for once (${yt.oembeds()} requests)`);
    let d = await ytData(A);
    ok(d.videoId === 'r3adAl0udPd' && (d.history || []).length === 5 && (d.history || []).every((e, i) => e.videoId === five[i] && e.videoUrl === `https://youtu.be/${five[i]}` && e.title === (i ? YT_TITLES[five[i]] : undefined) && !('start' in e)),
      'the content’s history: those five, each with its link as pasted and its title, saved with the next change (the newest one’s not yet)');
    // The same video again, from another form of its link: to the top, listed once, its title not asked for again.
    await ytChoose(A, 'Remove video'); await ytShow(A, 'https://www.youtube.com/watch?v=mU1t1pl1c8n&feature=share');
    five = ['mU1t1pl1c8n', 'r3adAl0udPd', 'S0larSyst3m', 'pLaNtsGr0w5', 'w4tErCyc1e0'];
    ok(JSON.stringify(await hist()) === JSON.stringify(L(five)) && yt.oembeds() === 6, `a video shown again moves to the top, listed once, its title not asked for again (${(await hist()).join(' | ')})`);
    ok(((await ytData(A)).history || [])[0]?.videoUrl === 'https://www.youtube.com/watch?v=mU1t1pl1c8n&feature=share' && ((await ytData(A)).history || [])[1]?.title === YT_TITLES.r3adAl0udPd,
      'with the link it was shown from this time (and the title found for the one before is saved now)');
    // The same video from a start time: listed apart, its start in its label.
    await ytChoose(A, 'Remove video'); await ytShow(A, 'https://youtu.be/mU1t1pl1c8n?t=90');
    const from90 = 'Multiplication Song: The 3 Times… (from 1:30)';
    ok(JSON.stringify(await hist()) === JSON.stringify(['✓ ' + from90, ...five.slice(0, 4).map(id => YT_LABEL[id])]) && yt.oembeds() === 6,
      `the same video from a start time is listed apart, “(from 1:30)” after its title, shortened to fit (${(await hist()).join(' | ')})`);

    // Tapping one shows it, from its start: at the top, saved, checked.
    let loads = yt.embeds();
    ok(await ytPick(A, YT_LABEL['S0larSyst3m']), 'a History item can be tapped');
    let a = await ytLook(A);
    ok(a.player && a.src === EMBED('S0larSyst3m') && ytFrames(A).length === 1 && yt.embeds() === loads + 1 && (await ytData(A)).videoId === 'S0larSyst3m' && (await hist())[0] === '✓ ' + YT_LABEL['S0larSyst3m'],
      `tapping one shows that video in place of the other, moves it to the top, checked, and saves it (${a.src})`);
    ok(await ytPick(A, from90), 'the one with a start time too');
    a = await ytLook(A);
    ok(a.src === EMBED('mU1t1pl1c8n', '&start=90') && (await ytData(A)).start === 90, `it starts from its start time (${a.src})`);
    // Tapping the one showing does nothing: it isn't loaded again.
    await ytWin(A).locator('#player iframe').evaluate(f => { f.__mark = 1; });
    loads = yt.embeds(); const before = JSON.stringify(await ytData(A));
    ok(await ytPick(A, from90) && await ytWin(A).locator('#player iframe').evaluate(f => f.__mark === 1) && yt.embeds() === loads && JSON.stringify(await ytData(A)) === before,
      'tapping the video already showing does nothing (it doesn’t start again)');
    // Remove video keeps the History, nothing checked; from the link box, a tap shows that video.
    await ytChoose(A, 'Remove video');
    a = await ytLook(A); d = await ytData(A);
    five = ['mU1t1pl1c8n', 'S0larSyst3m', 'mU1t1pl1c8n', 'r3adAl0udPd', 'pLaNtsGr0w5'];
    const labels5 = [from90, ...five.slice(1).map(id => YT_LABEL[id])];
    ok(a.ask && a.frames === 0 && d.videoId === null && (d.history || []).length === 5 && JSON.stringify(await hist()) === JSON.stringify(labels5), `Remove video keeps the History, with nothing checked (${(await hist()).join(' | ')})`);
    ok(await ytMenu(A) === 'History | ' + labels5.join(' | '), 'with the link box, the menu has just the History');
    ok(await ytPick(A, YT_LABEL['pLaNtsGr0w5']), 'an item can be tapped from the link box');
    a = await ytLook(A);
    ok(a.player && !a.ask && a.src === EMBED('pLaNtsGr0w5') && (await ytData(A)).videoId === 'pLaNtsGr0w5' && (await hist())[0] === '✓ ' + YT_LABEL['pLaNtsGr0w5'], 'tapped from the link box, it shows that video: the link box goes');
    // Another item, tapped while a video shows (the checks below expect the History in this order).
    await ytPick(A, YT_LABEL['r3adAl0udPd']);
    ok(yt.oembeds() === 6, `none of this asked YouTube for a title again (${yt.oembeds()} requests)`);
    const now5 = await hist();

    // Kiosk mode: the History, but no Open in YouTube.
    const k = await ctx.newPage(); k.on('pageerror', e => errors.push('[kiosk] ' + e.message));
    await k.goto(BASE + '?kiosk=yes'); await boardUp(k);
    ok(await eventually(async () => await ytMenu(k) === 'Show captions | — | Remove video | — | History | ' + now5.map(l => l.replace('✓ ', '')).join(' | ')), `in kiosk mode the menu keeps the History, without Open in YouTube (${await ytMenu(k)})`);
    await k.close();
    // Reload: the History and its titles are kept, and YouTube isn't asked again.
    await A.reload(); await boardUp(A);
    ok(await same(now5, A, 8000) && yt.oembeds() === 6, `after a reload the History is the same, titles and all, and YouTube isn’t asked for them again (${yt.oembeds()} requests)`);

    // Two tabs: a video added in one shows in the other, which asks for its title too (titles aren't saved by
    // themselves); a title arriving doesn't start the player there again.
    const B = await ctx.newPage(); B.on('pageerror', e => errors.push('[B] ' + e.message));
    await B.goto(BASE); await boardUp(B);
    ok(await same(now5, B, 8000), 'a second tab shows the same History');
    yt.titles['M7lc1UVf-VE'] = { delay: 1500, json: { title: YT_TITLES['M7lc1UVf-VE'] } };   // (an answer that takes a moment)
    await ytChoose(A, 'Remove video'); await ytShow(A, 'https://youtu.be/M7lc1UVf-VE');
    ok(await eventually(async () => (await hist(B))[0] === '✓ YouTube video M7lc1UVf-VE' && (await ytLook(B)).src === EMBED('M7lc1UVf-VE'), 1200),
      `until its title is known, the video’s label says what it is: “YouTube video” and its id (${(await hist(B))[0]})`);
    await ytWin(B).locator('#player iframe').evaluate(f => { f.__mark = 1; }).catch(() => {});
    ok(await eventually(async () => (await hist(B))[0] === '✓ ' + YT_LABEL['M7lc1UVf-VE'], 5000) && (await hist(A))[0] === '✓ ' + YT_LABEL['M7lc1UVf-VE'], `its title shows in both tabs (${(await hist(B))[0]})`);
    ok(yt.oembeds('M7lc1UVf-VE') === 2 && await ytWin(B).locator('#player iframe').evaluate(f => f.__mark === 1).catch(() => false), `asked for once in each tab (${yt.oembeds('M7lc1UVf-VE')}), and the title arriving didn’t start the video there again`);
    // A tab still on the release before the History (2026.11.17-3) saves just { videoId, videoUrl } when its teacher
    // picks a video: the History here keeps its videos, that one moved to the top, with its title.
    await ytWin(B).locator('html').evaluate(() => Board21.save({ videoId: 'pLaNtsGr0w5', videoUrl: 'https://youtu.be/pLaNtsGr0w5' }));
    const kept = ['✓ ' + YT_LABEL.pLaNtsGr0w5, YT_LABEL['M7lc1UVf-VE'], YT_LABEL.r3adAl0udPd, from90, YT_LABEL.S0larSyst3m];
    ok(await same(kept) && (await ytLook(A)).src === EMBED('pLaNtsGr0w5'), `content saved by an older release (no history) keeps the History, its video moved to the top (${(await hist()).join(' | ')})`);
    await ytChoose(A, 'Remove video'); await ytShow(A, `https://youtu.be/${VID}`);
    ok(JSON.stringify(((await ytData(A)).history || []).map(e => e.videoId)) === JSON.stringify([VID, 'pLaNtsGr0w5', 'M7lc1UVf-VE', 'r3adAl0udPd', 'mU1t1pl1c8n']), 'and the next change here saves that History');
    // Reset clears the History, in both tabs; a video after it starts a History of its own.
    await A.click('.win[data-ikey="youtube-player:1"] .win-label'); await A.click('#menu [data-act="reset"]'); await A.click('#menu [data-act="reset-yes"]');
    ok(await eventually(async () => await ytHistory(A) === null && await ytHistory(B) === null && await ytMenu(A) === '' && await ytMenu(B) === '' && await ytData(A) === null), 'Reset clears the History too, in both tabs');
    await ytShow(A, `https://youtu.be/${VID2}`);
    ok(await same(L([VID2])) && await same(L([VID2]), B), 'a video after a Reset starts a new History');
    await B.close();

    // Content saved before the History (no history): a History of just its video, its title asked for once.
    await saveData(A, 'youtube-player:1', { videoId: 'fR4ct10nsK1', videoUrl: 'https://youtu.be/fR4ct10nsK1?t=45', start: 45 });
    await A.reload(); await boardUp(A);
    ok(await same(['✓ Fractions for Kids | Halves, Thirds… (from 0:45)'], A, 8000) && yt.oembeds('fR4ct10nsK1') === 1 && (await ytLook(A)).src === EMBED('fR4ct10nsK1', '&start=45'),
      `content from before the History: the video shows, with a History of just it, by its title (${(await hist()).join(' | ')})`);
    await ytChoose(A, 'Remove video'); await ytShow(A, `https://youtu.be/${VID}`);
    d = await ytData(A);
    ok(await same(L([VID]).concat(['Fractions for Kids | Halves, Thirds… (from 0:45)'])) && JSON.stringify((await ytData(A)).history) === JSON.stringify([{ source: 'youtube', videoId: VID, videoUrl: `https://youtu.be/${VID}` },
      { source: 'youtube', videoId: 'fR4ct10nsK1', videoUrl: 'https://youtu.be/fR4ct10nsK1?t=45', start: 45, title: YT_TITLES['fR4ct10nsK1'] }]), 'the next video goes above it, and the History is saved, with the title found when the window opened');

    // Saved history is checked before it is used: bad entries are dropped (not the rest), more than five cut to five,
    // a title is only ever text.
    const send = dd => A.evaluate(dd => window.__board21.state.wins.get('youtube-player:1').post('data', { data: dd, reason: 'remote' }), dd);
    Object.assign(yt.titles, { [VID2]: { status: 404 }, mU1t1pl1c8n: { status: 404 } });   // (titles arriving with content are asked for: these get none)
    const evil = '<img src=x onerror="top.document.title=\'PWNED\'">';   // (markup, and both kinds of quotes)
    await send({ videoId: VID2, videoUrl: `https://youtu.be/${VID2}`, history: [{ videoId: 'short', videoUrl: '' }, { videoId: 'videoseries', videoUrl: PLAYLIST_EMBED }, { videoId: VID, videoUrl: 42 }, { videoId: VID, videoUrl: 'x'.repeat(5000) }, VID, null, [VID], 7,
      { videoId: VID, videoUrl: `https://youtu.be/${VID}`, start: 'soon', title: evil }, { videoId: VID, videoUrl: 'another link', title: 'The same video again' },
      { videoId: 'mU1t1pl1c8n', videoUrl: '', start: 1e9, title: 42 }, { videoId: 'pLaNtsGr0w5', videoUrl: '', start: 30, title: '  How\tDo\nPlants\u0007 Grow?‮  ' },
      { videoId: 'S0larSyst3m', videoUrl: '', title: 'x'.repeat(500) }, { videoId: 'r3adAl0udPd', videoUrl: '' }, { videoId: 'w4tErCyc1e0', videoUrl: '' }] });
    await A.waitForTimeout(400);
    const got = await hist();
    ok(JSON.stringify(got) === JSON.stringify(['✓ YouTube video aqz-KE-bpKQ', evil, 'YouTube video mU1t1pl1c8n', 'How Do Plants Grow? (from 0:30)', 'x'.repeat(47) + '…']),
      `damaged history entries are dropped (“videoseries”, a playlist’s address, too), the rest kept (five, the video showing first), titles cleaned, a damaged start or title left out (${got.join(' | ')})`);
    await A.click('.win[data-ikey="youtube-player:1"] .win-label'); await A.waitForTimeout(300);
    const shown = await A.evaluate(() => ({ marks: document.querySelectorAll('#menu img, #menu [onerror]').length, texts: Array.from(document.querySelectorAll('#menu [data-act="widget"] .label')).map(e => e.textContent) }));
    ok(shown.marks === 0 && shown.texts.includes(evil) && await A.title() !== 'PWNED', 'a title with markup and quotes shows as text in the menu');
    await A.click('.win[data-ikey="youtube-player:1"] .win-label');
    await send({ videoId: VID, videoUrl: '', history: 'not a list' }); await A.waitForTimeout(300);
    ok(JSON.stringify(await hist()) === JSON.stringify(['✓ ' + YT_LABEL[VID]]), 'a history that isn’t a list is read as none: just the video showing');
    await send({ videoId: null, videoUrl: '', history: [{ videoId: VID2, videoUrl: 'x' }] }); await A.waitForTimeout(300);
    ok(JSON.stringify(await hist()) === JSON.stringify(['YouTube video aqz-KE-bpKQ']) && (await ytLook(A)).ask, 'no video and a History: the link box, the History in the menu, nothing checked');
    // A link typed in the link box and not shown yet stays when only the History changes (no video before or after),
    // even with the keyboard gone from the box.
    await ytBox(A);
    await ytWin(A).locator('#link').fill('https://youtu.be/r3adAl0udPd'); await ytWin(A).locator('body').click({ position: { x: 3, y: 3 } });
    await send({ videoId: null, videoUrl: '', history: [{ videoId: VID2, videoUrl: 'x', title: YT_TITLES[VID2] }, { videoId: VID, videoUrl: 'y' }] }); await A.waitForTimeout(300);
    ok((await ytLook(A)).link === 'https://youtu.be/r3adAl0udPd' && JSON.stringify(await hist()) === JSON.stringify([YT_LABEL[VID2], YT_LABEL[VID]]),
      `a change to the History alone, with no video, keeps a link being typed (“${(await ytLook(A)).link}”)`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Video Player: History titles YouTube doesn’t give (a private video, blocked, no answer, offline, then online), a hostile, invisible, long or wide title, a series, at most five requests at once, the menu at Size 200%', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const yt = await stubVideos(ctx);
    const errors = [];
    const A = await ctx.newPage(); A.on('pageerror', e => errors.push('[A] ' + e.message));
    const failed = []; A.on('requestfailed', r => { if (/\/oembed\?/.test(r.url())) failed.push({ url: r.url(), at: Date.now() }); });
    await A.goto(BASE); await boardUp(A);
    await addWin(A, 'youtube-player');
    const hist = async () => (await ytHistory(A)) || [];
    const show = async id => { if (!(await ytLook(A)).ask) await ytChoose(A, 'Remove video'); await ytShow(A, `https://youtu.be/${id}`); };
    const titleOf = async id => { const e = (((await ytData(A)) || {}).history || []).find(x => x.videoId === id); return e ? e.title : null; };

    // YouTube gives no title: a private or removed video (404), a request that can't get through (a school's filter),
    // an answer that isn't oEmbed's, a title that isn't text. The label is "YouTube video" and its id; no title is saved.
    Object.assign(yt.titles, { pr1vat3V1d0: { status: 404 }, bl0ckedV1d0: { abort: true }, htmlAnsw3r0: { body: '<!doctype html><title>Blocked by your school</title>' }, n0T1tl3V1d0: { json: { title: 42 } } });
    for (const id of ['pr1vat3V1d0', 'bl0ckedV1d0', 'htmlAnsw3r0', 'n0T1tl3V1d0']) await show(id);
    await A.waitForTimeout(500);
    ok(JSON.stringify(await hist()) === JSON.stringify(['✓ YouTube video n0T1tl3V1d0', 'YouTube video htmlAnsw3r0', 'YouTube video bl0ckedV1d0', 'YouTube video pr1vat3V1d0']),
      `without a title, a video’s label is “YouTube video” and its id (${(await hist()).join(' | ')})`);
    ok(['pr1vat3V1d0', 'bl0ckedV1d0', 'htmlAnsw3r0', 'n0T1tl3V1d0'].every(id => yt.oembeds(id) === 1) && ((await ytData(A)).history || [null]).every(e => e && !('title' in e)) && (await ytLook(A)).src === EMBED('n0T1tl3V1d0'),
      'each was asked for once, no title is saved, and the video shows all the same');
    // No answer: the video shows at once; after a few seconds the widget stops waiting, keeping the label.
    yt.titles.h4ngingV1d0 = { hang: true };
    const t0 = Date.now(); await show('h4ngingV1d0');
    ok((await ytLook(A)).src === EMBED('h4ngingV1d0') && (await hist())[0] === '✓ YouTube video h4ngingV1d0', 'with no answer from YouTube, the video shows at once, labelled with its id');
    ok(await eventually(async () => failed.some(f => /h4ngingV1d0/.test(decodeURIComponent(f.url))), 12000), 'the request is given up after a while');
    const waited = (failed.find(f => /h4ngingV1d0/.test(decodeURIComponent(f.url))) || {}).at - t0;
    ok(waited >= 2500 && waited <= 9000, `after a few seconds (${(waited / 1000).toFixed(1)} s)`);
    // Asked once per page load: going offline and back doesn't ask again for these.
    await ctx.setOffline(true); await A.waitForTimeout(300); await ctx.setOffline(false); await A.waitForTimeout(800);
    ok(['pr1vat3V1d0', 'bl0ckedV1d0', 'htmlAnsw3r0', 'n0T1tl3V1d0', 'h4ngingV1d0'].every(id => yt.oembeds(id) === 1), `back online, a video whose title was already asked for isn’t asked again (${yt.oembeds()} requests)`);
    // A reload asks again for each one without a title, never more than five at once; a video added meanwhile waits
    // its turn.
    for (const id of ['pr1vat3V1d0', 'bl0ckedV1d0', 'htmlAnsw3r0', 'n0T1tl3V1d0', 'h4ngingV1d0']) yt.titles[id] = { hang: true };
    let n = yt.oembeds();
    await A.reload(); await boardUp(A);
    ok(await eventually(async () => yt.oembeds() === n + 5, 6000), `after a reload, the five without a title are asked for again (${yt.oembeds() - n})`);
    yt.titles.n3wV1de0xyz = 'How Volcanoes Work';
    await show('n3wV1de0xyz');
    await A.waitForTimeout(500);
    ok(yt.oembeds('n3wV1de0xyz') === 0 && (await hist())[0] === '✓ YouTube video n3wV1de0xyz', `with five requests waiting, a sixth isn’t sent yet (${yt.oembeds('n3wV1de0xyz')})`);
    ok(await eventually(async () => (await hist())[0] === '✓ How Volcanoes Work', 12000) && yt.oembeds('n3wV1de0xyz') === 1, 'once one is given up, it is sent, and its title shows');
    ok(await titleOf('n3wV1de0xyz') === undefined, 'not saved by itself, as for every title (it goes with the window’s next change)');

    // Offline: a video can be added (it is saved); its title isn't asked for. Back online, it is, and shows.
    await ctx.setOffline(true); await A.waitForTimeout(400);
    n = yt.oembeds();
    await show('S0larSyst3m');
    ok((await ytLook(A)).offline && yt.oembeds() === n && (await hist())[0] === '✓ YouTube video S0larSyst3m' && (await ytData(A)).videoId === 'S0larSyst3m', 'offline, a video added is saved, with its id as its label: nothing is asked of YouTube');
    await ctx.setOffline(false);
    ok(await eventually(async () => (await hist())[0] === '✓ ' + YT_LABEL['S0larSyst3m'], 6000) && yt.oembeds('S0larSyst3m') === 1, `back online, its title is asked for and shows (${(await hist())[0]})`);
    ok(await titleOf('S0larSyst3m') === undefined, 'a title found later like this is not saved by itself (Board Sync would count it as a newer change: see the next suite)');
    await show('r3adAl0udPd');
    ok(await eventually(async () => await titleOf('S0larSyst3m') === YT_TITLES['S0larSyst3m'], 3000) && await titleOf('r3adAl0udPd') === undefined, 'it is saved with the window’s next change (and that video’s own title with the one after)');

    // A hostile title: only ever text, cleaned (control characters out, white space collapsed).
    yt.titles.h0st1leT1tl = '\u0007<img src=x onerror="top.document.title=\'PWNED\'">\n';
    await show('h0st1leT1tl');
    const clean = '<img src=x onerror="top.document.title=\'PWNED\'">';
    ok(await eventually(async () => (await hist())[0] === '✓ ' + clean, 3000), `a title with markup, quotes and control characters is cleaned, and shown as text (${(await hist())[0]})`);
    await A.click('.win[data-ikey="youtube-player:1"] .win-label'); await A.waitForTimeout(300);
    const shown = await A.evaluate(() => ({ marks: document.querySelectorAll('#menu img, #menu [onerror]').length, first: (document.querySelector('#menu [data-id^="history:"] .label') || {}).textContent }));
    ok(shown.marks === 0 && shown.first === clean && await A.title() !== 'PWNED', `in the menu it is text (“${shown.first}”)`);
    await A.click('.win[data-ikey="youtube-player:1"] .win-label');
    // A title with nothing to see in it (zero-width characters, direction marks, a soft hyphen, a combining mark, a
    // Hangul filler, a blank Braille cell) is none: the label is the video's id, and nothing is saved.
    yt.titles.inv1s1bleT1 = '\u200b\u200e\u200f\u2060\ufeff\u00ad\u0301 \u3164\u2800';
    await show('inv1s1bleT1'); await A.waitForTimeout(500);
    ok((await hist())[0] === '✓ YouTube video inv1s1bleT1' && yt.oembeds('inv1s1bleT1') === 1, `a title with nothing to see is none: the label is the video’s id (${JSON.stringify((await hist())[0])})`);
    ok(await titleOf('h0st1leT1tl') === clean, 'the cleaned title before it was saved with this change');
    // A long title: saved up to 200 characters, its label shortened at a word, with …
    const long = 'A Very Long Title ' + 'about the water cycle and the weather '.repeat(10);
    yt.titles.l0ngT1tleV1 = long;
    await show('l0ngT1tleV1');
    ok(await eventually(async () => (await hist())[0] === '✓ A Very Long Title about the water cycle and the…', 3000), `a long title’s label is shortened at a word, with … (${(await hist())[0]})`);
    ok(await titleOf('inv1s1bleT1') === undefined, 'and the title with nothing to see wasn’t saved');
    // Videos of one series, whose titles differ only at the end: their labels keep the end too, so they can be told
    // apart (a screen reader says each one's name).
    Object.assign(yt.titles, { ph0n1csL1A0: 'Phonics for Kids | Learn to Read with Short Vowel Sounds | Lesson 1: Short A', ph0n1csL2E0: 'Phonics for Kids | Learn to Read with Short Vowel Sounds | Lesson 2: Short E' });
    await show('ph0n1csL1A0'); await show('ph0n1csL2E0');
    ok(await eventually(async () => JSON.stringify((await hist()).slice(0, 3)) === JSON.stringify(['✓ Phonics for Kids | Learn to… Lesson 2: Short E', 'Phonics for Kids | Learn to… Lesson 1: Short A', 'A Very Long Title about the water cycle and the…']), 3000),
      `two titles that differ only at the end keep their ends in their labels (${(await hist()).slice(0, 2).join(' | ')})`);
    const t = await titleOf('l0ngT1tleV1');
    ok(t && t.length > 190 && t.length <= 200 && long.startsWith(t), `the title saved is cut to 200 characters at most (${t && t.length})`);
    // Emoji: a label is cut between whole characters, short enough that the board doesn't cut it again (at 80 UTF-16
    // code units), so it ends with … and never with half an emoji.
    Object.assign(yt.titles, { thumbsUp000: 'a' + '👍'.repeat(60), fam1lyEm0j1: '👨‍👩‍👧‍👦'.repeat(30) + ' Family Fun' });
    for (const id of ['thumbsUp000', 'fam1lyEm0j1']) {
      await show(id);
      const l = await eventually(async () => !/^✓ YouTube video/.test((await hist())[0]), 3000) && (await hist())[0].slice(2);
      ok(l && l.endsWith('…') && l.length <= 80 && !/[\ud800-\udbff](?![\udc00-\udfff])|(^|[^\ud800-\udbff])[\udc00-\udfff]/.test(l) && (id !== 'fam1lyEm0j1' || /^(👨‍👩‍👧‍👦)+…$/u.test(l)),
        `an emoji title’s label: whole characters, then … (${l && l.length} UTF-16 units: ${l})`);
    }

    // The menu with a full History never scrolls: at Size 50% and 200%, on 1366 × 768 and 1920 × 1080, with a video,
    // in the link box, and in kiosk mode, with Board history's "Go back…" in it too; it doesn't go into two
    // columns (except with a video at 1366 × 768 and Size 200%, where the window menu's Pin… row makes one column too
    // tall, in kiosk mode too: two columns there are fine), no label takes more than two lines (Chinese, an emoji title, one in capitals), and items whose labels
    // wrap are set apart (a gap, or where the menu is tightest a line between them). (Size goes straight from 50% to
    // 200% here: the menu is measured where it has the room, not squeezed at the place it had at 50%.)
    await A.evaluate(() => window.__board21.history.cfg({ quiet: 300, every: 900 }));
    Object.assign(yt.titles, { c4Jk4nJ1V1d: '九九乘法表儿歌 小学数学 乘法口诀歌 轻松学会乘法 儿童学习歌曲 一年级二年级三年级', em0j1T1tle0: '🎵🎶 Baby Shark Dance 🦈🦈🦈 Sing and Dance! 🎶🎵 Animal Songs 🐳🐙🐠🐡🦀🦞🦑 PINKFONG Songs for Children 🎵',
      CAPSt1tLe00: 'WORLD MAP SONG | CONTINENTS AND OCEANS FOR KIDS | GEOGRAPHY' });
    for (const id of ['c4Jk4nJ1V1d', 'em0j1T1tle0', 'CAPSt1tLe00?t=1h2m3s', VID2 + '?t=90']) await show(id);
    await A.waitForTimeout(1500);
    const menuFits = async (p, label) => {
      await p.click('.win[data-ikey="youtube-player:1"] .win-label'); await p.waitForTimeout(350);
      const m = await p.evaluate(() => {
        const el = document.getElementById('menu'), r = el.getBoundingClientRect(), labels = Array.from(el.querySelectorAll('[data-act="widget"] .label'));
        const one = (() => { const x = labels[0].cloneNode(); x.textContent = 'X'; labels[0].parentNode.appendChild(x); const h = x.getBoundingClientRect().height; x.remove(); return h; })();
        // The History's items: from one's text to the next's (in the menu's own px), and a line drawn between them.
        const items = Array.from(el.querySelectorAll('[role="menuitemcheckbox"]')), ui = window.__board21.zoom.ui;
        const text = it => { const g = document.createRange(); g.selectNodeContents(it.querySelector('.label')); const q = Array.from(g.getClientRects()); return { top: Math.min(...q.map(x => x.top)), bottom: Math.max(...q.map(x => x.bottom)) }; };
        const gaps = items.slice(1).map((it, i) => ({ gap: (text(it).top - text(items[i]).bottom) / ui, line: getComputedStyle(it, '::before').content !== 'none' }));
        return { scrolls: el.scrollHeight > el.clientHeight + 1, inside: r.top >= -0.5 && r.left >= -0.5 && r.bottom <= innerHeight + 0.5 && r.right <= innerWidth + 0.5, lines: Math.max(...labels.map(l => Math.round(l.getBoundingClientRect().height / one))),
          items: labels.length, mode: Array.from(el.classList).filter(c => /^(compact|tight|cols)$/.test(c)).join(' ') || 'normal', w: Math.round(r.width), h: Math.round(r.height),
          apart: gaps.every(g => g.gap >= 6 || g.line), gaps: gaps.map(g => Math.round(g.gap) + (g.line ? '+line' : '')).join('/'), earlier: !!el.querySelector('[data-act="history"]') };
      });
      await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      if (await p.locator('#menu.open').count()) { await p.click('.win[data-ikey="youtube-player:1"] .win-label'); await p.waitForTimeout(200); }
      return Object.assign(m, { label });
    };
    const seen = [];
    for (const [w, h] of [[1366, 768], [1920, 1080]]) {
      await A.setViewportSize({ width: w, height: h });
      for (const sc of [0.5, 2]) {
        await A.evaluate(sc => window.__board21.setBoardScale(sc), sc); await A.waitForTimeout(500);
        seen.push(await menuFits(A, `${w} × ${h} ${sc * 100}%, a video`));
        await ytChoose(A, 'Remove video');
        seen.push(await menuFits(A, `${w} × ${h} ${sc * 100}%, the link box`));
        await ytPick(A, (await hist())[0]); await A.waitForTimeout(300);
      }
    }
    await A.setViewportSize({ width: 1366, height: 768 });
    const K = await ctx.newPage(); K.on('pageerror', e => errors.push('[kiosk] ' + e.message));
    await K.goto(BASE + '?kiosk=yes'); await boardUp(K);
    await K.evaluate(() => window.__board21.setBoardScale(2)); await K.waitForTimeout(500);
    seen.push(await menuFits(K, '1366 × 768 200%, kiosk'));
    await K.close();
    const colsOk = m => m.label === '1366 × 768 200%, a video' || m.label === '1366 × 768 200%, kiosk';
    const bad = seen.filter(m => m.scrolls || !m.inside || (/cols/.test(m.mode) && !colsOk(m)) || m.lines > 2 || m.items < 5 || !m.apart);
    ok(!bad.length, `the menu with a full History fits on screen without scrolling, in one column but for a video at 1366 × 768 200%, kiosk too, no label over two lines, items set apart (${seen.map(m => `${m.label}: ${m.w} × ${m.h} ${m.mode}, ${m.lines} line(s), gaps ${m.gaps}${m.scrolls ? ' SCROLLS' : ''}${m.inside ? '' : ' OFF SCREEN'}${m.earlier ? ', Go back…' : ''}`).join('; ')})`);
    ok(seen.filter(m => !/kiosk/.test(m.label)).every(m => m.earlier), 'with “Go back…” in the menu as well');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Video Player: History with Board Sync (YouTube titles arrive with it, the later change wins with its History, a title that comes after doesn’t count as a change)', async (browser) => {
    const errors = [];
    const A = await syncDev(browser, 'the laptop', errors), B = await syncDev(browser, 'the smartboard', errors);
    const ya = await stubVideos(A.c), yb = await stubVideos(B.c);
    const ik = await addWin(A.p, 'youtube-player');
    await ytShow(A.p, `https://youtu.be/${VID}`, ik);
    await eventually(async () => ((await ytHistory(A.p, ik)) || [])[0] === '✓ ' + YT_LABEL[VID], 3000);
    await linkFolder(A.p); await deliver(A.p, B.p); await linkFolder(B.p); await exchange(A, B);
    const ikB = await ikOf(B.p, await A.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik));
    const k = d => d === A ? ik : ikB, hist = async d => (await ytHistory(d.p, k(d))) || [];
    const look = async d => ({ video: ((await ytData(d.p, k(d))) || {}).videoId, src: (await ytLook(d.p, k(d))).src, history: await hist(d), wins: (await winList(d.p)).filter(x => x.widgetId === 'youtube-player').length });
    ok(!!ikB && await eventually(async () => JSON.stringify(await hist(B)) === JSON.stringify(['✓ ' + YT_LABEL[VID]])) && yb.oembeds() === 1,
      `the smartboard gets the laptop’s History; the newest video’s title isn’t saved yet (it goes with the next change), so the smartboard asks for it, once (${(await hist(B)).join(' | ')}; ${yb.oembeds()} requests)`);
    const pick = async (d, link) => { if (!(await ytLook(d.p, k(d))).ask) await ytChoose(d.p, 'Remove video', k(d)); await ytShow(d.p, link, k(d)); };

    // A title found on one device arrives on the other with the content, saved with the next change.
    await pick(A, `https://youtu.be/${VID2}`);
    await eventually(async () => (await hist(A))[0] === '✓ ' + YT_LABEL[VID2], 3000);
    await syncNow(A.p); await exchange(A, B); await A.p.waitForTimeout(500);
    ok(await eventually(async () => JSON.stringify(await hist(B)) === JSON.stringify(['✓ ' + YT_LABEL[VID2], YT_LABEL[VID]])) && (((await ytData(B.p, ikB)).history || [])[1] || {}).title === YT_TITLES[VID] &&
      yb.oembeds(VID) === 1 && yb.oembeds(VID2) === 1 && ya.oembeds() === 2,
      `a video added on the laptop arrives on the smartboard, the title of the one before in the content (${(await hist(B)).join(' | ')}; asked ${ya.oembeds()} times on the laptop, ${yb.oembeds()} on the smartboard, once for each video)`);

    // Both change the video before they sync: the later one wins, with its History.
    await pick(A, 'https://youtu.be/w4tErCyc1e0'); await syncNow(A.p); await A.p.waitForTimeout(1500);
    await pick(B, 'https://youtu.be/M7lc1UVf-VE'); await B.p.waitForTimeout(300); await syncNow(B.p);
    await exchange(A, B); await A.p.waitForTimeout(800);
    let want = ['✓ ' + YT_LABEL['M7lc1UVf-VE'], YT_LABEL[VID2], YT_LABEL[VID]];
    let a = await look(A), b = await look(B);
    const good = (x, id, w) => x.video === id && x.src === EMBED(id) && JSON.stringify(x.history) === JSON.stringify(w) && x.wins === 1;
    ok(good(a, 'M7lc1UVf-VE', want) && good(b, 'M7lc1UVf-VE', want), `the later change wins on both, its History with it (laptop ${JSON.stringify(a)}; smartboard ${JSON.stringify(b)})`);

    // A video added on the laptop while it is offline (no title yet); then the smartboard picks another, and before the
    // laptop gets that, the laptop comes back online and finds the title. Shown, it isn't a change of its own: the
    // smartboard's newer video still wins.
    await A.c.setOffline(true); await A.p.waitForTimeout(400);
    await pick(A, 'https://youtu.be/fR4ct10nsK1'); await syncNow(A.p); await exchange(A, B); await A.p.waitForTimeout(500);
    ok(await eventually(async () => (await hist(B))[0] === '✓ ' + YT_LABEL.fR4ct10nsK1 && (await hist(A))[0] === '✓ YouTube video fR4ct10nsK1') && ya.oembeds('fR4ct10nsK1') === 0 && yb.oembeds('fR4ct10nsK1') === 1,
      `both show the video: offline, the laptop labels it with its id; the smartboard asks for its title itself (laptop ${(await hist(A))[0]}; smartboard ${(await hist(B))[0]})`);
    await A.p.waitForTimeout(1500);
    await pick(B, 'https://youtu.be/r3adAl0udPd'); await B.p.waitForTimeout(300); await syncNow(B.p);
    await A.c.setOffline(false);
    ok(await eventually(async () => (await hist(A))[0] === '✓ ' + YT_LABEL.fR4ct10nsK1, 6000), `back online, the laptop finds the title and shows it (${(await hist(A))[0]})`);
    await A.p.waitForTimeout(1500); await syncNow(A.p);
    await exchange(A, B); await A.p.waitForTimeout(800);
    a = await look(A); b = await look(B);
    want = ['✓ ' + YT_LABEL.r3adAl0udPd, YT_LABEL.fR4ct10nsK1, YT_LABEL['M7lc1UVf-VE'], YT_LABEL[VID2], YT_LABEL[VID]];
    ok(good(b, 'r3adAl0udPd', want) && a.video === 'r3adAl0udPd' && a.src === EMBED('r3adAl0udPd') && a.history[0] === want[0] && a.wins === 1,
      `the smartboard’s newer video stays on both: the title found later didn’t count as a newer change (laptop ${JSON.stringify(a)}; smartboard ${JSON.stringify(b)})`);
    ok(a.history[1] === YT_LABEL.fR4ct10nsK1, 'the laptop still shows the title it found');
    // Remove video, later, still wins over a video picked at the same time, its History kept.
    await pick(A, `https://youtu.be/${VID}`); await syncNow(A.p); await A.p.waitForTimeout(1500);
    await ytChoose(B.p, 'Remove video', ikB); await B.p.waitForTimeout(300); await syncNow(B.p);
    await exchange(A, B); await A.p.waitForTimeout(800);
    a = await look(A); b = await look(B);
    ok(a.video === null && b.video === null && !a.src && !b.src && a.history.length === 5 && JSON.stringify(a.history) === JSON.stringify(b.history) && !b.history.some(l => l.startsWith('✓')),
      `a later Remove video wins on both, the History kept, nothing checked (laptop ${JSON.stringify(a)}; smartboard ${JSON.stringify(b)})`);

    // Picked on both within a moment, the laptop's title slow to come (a slow network): when it comes, the title isn't
    // a change of its own, so the smartboard's pick, made after the laptop's, wins on both.
    for (const [how, aId, bId, bLink] of [['a link pasted', 'mU1t1pl1c8n', 'S0larSyst3m', true], ['a History item tapped', 'pLaNtsGr0w5', 'r3adAl0udPd', false]]) {
      ya.titles[aId] = { json: { title: YT_TITLES[aId] }, delay: 4000 };   // (under TITLE_WAIT)
      await pick(A, `https://youtu.be/${aId}`);
      const t0 = Date.now();   // (each pick here waits about half a second after its tap: t0 to tB is about their distance)
      await A.p.waitForTimeout(300);
      if (bLink) await pick(B, `https://youtu.be/${bId}`); else ok(await ytPick(B.p, YT_LABEL[bId], ikB), `the smartboard taps “${YT_LABEL[bId]}” in its History`);
      const tB = Date.now() - t0;
      ok(tB < 3500 && await eventually(async () => (await hist(A))[0] === '✓ ' + YT_LABEL[aId], 6000), `${how}: the laptop’s title comes after the smartboard’s pick (that about ${(tB / 1000).toFixed(1)} s after the laptop’s; the title after 4 s)`);
      await A.p.waitForTimeout(500); await syncNow(A.p); await syncNow(B.p);
      await exchange(A, B); await A.p.waitForTimeout(1000);
      a = await look(A); b = await look(B);
      ok(a.video === bId && b.video === bId && a.src === EMBED(bId) && b.src === EMBED(bId) && a.wins === 1 && b.wins === 1 && a.history[0] === '✓ ' + YT_LABEL[bId],
        `${how} on the smartboard just after the laptop’s pick: the later pick wins on both (laptop ${JSON.stringify(a)}; smartboard ${JSON.stringify(b)})`);
      await exchange(A, B); await A.p.waitForTimeout(500);
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await A.c.close(); await B.c.close();
  }],
  ['Video Player: Google Drive and Vimeo links (every form, what is turned away and why, start times, the frame each site gets, Open in Google Drive and Open in Vimeo, kiosk)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const yt = await stubVideos(ctx);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    await addWin(page, 'youtube-player');
    // Every form of a Drive or Vimeo link, as teachers paste them: [text, source, id, start, Vimeo's hash or Drive's
    // resource key].
    const forms = [
      [`https://drive.google.com/file/d/${D1}/view?usp=sharing`, 'drive', D1, 0], [`https://drive.google.com/file/d/${D1}/view?usp=drive_link`, 'drive', D1, 0],
      [`https://drive.google.com/file/d/${D1}/view`, 'drive', D1, 0], [`https://drive.google.com/file/d/${D1}/preview`, 'drive', D1, 0], [`https://drive.google.com/file/d/${D1}/edit`, 'drive', D1, 0],
      [`https://drive.google.com/file/d/${D1}`, 'drive', D1, 0], [`https://drive.google.com/file/u/0/d/${D1}/view`, 'drive', D1, 0], [`https://drive.google.com/file/u/1/d/${D1}/view?usp=sharing`, 'drive', D1, 0],
      [`https://drive.google.com/open?id=${D1}`, 'drive', D1, 0], [`https://drive.google.com/open?id=${D2}&resourcekey=${RK}`, 'drive', D2, 0, RK],
      [`https://drive.google.com/uc?id=${D1}&export=download`, 'drive', D1, 0], [`https://drive.google.com/uc?export=view&id=${D1}`, 'drive', D1, 0],
      [`https://docs.google.com/file/d/${D1}/edit`, 'drive', D1, 0], [`https://docs.google.com/file/d/${D2}/preview?resourcekey=${RK}`, 'drive', D2, 0, RK],
      [`https://drive.google.com/file/d/${D2}/view?usp=sharing&resourcekey=${RK}`, 'drive', D2, 0, RK], [`https://drive.google.com/a/ccsd21.org/file/d/${D1}/view`, 'drive', D1, 0],
      [DRIVE_CODE, 'drive', D1, 0], [`drive.google.com/file/d/${D1}/view`, 'drive', D1, 0], [`https://DRIVE.Google.com/file/d/${D1}/view`, 'drive', D1, 0],
      [`Watch this: https://drive.google.com/file/d/${D1}/view?usp=sharing.`, 'drive', D1, 0], [`(https://drive.google.com/file/d/${D1}/view)`, 'drive', D1, 0],
      // (a start time in a Drive link: Drive's player has none, so it is left out, and nothing is said)
      [`"https://drive.google.com/file/d/${D1}/view?t=90"`, 'drive', D1, 0], [`https://drive.google.com/file/d/${D1}/view#t=1m30s`, 'drive', D1, 0],
      [`https://vimeo.com/${V1}`, 'vimeo', V1, 0], [`vimeo.com/${V1}`, 'vimeo', V1, 0], [`https://www.vimeo.com/${V1}`, 'vimeo', V1, 0], [`http://vimeo.com/${V1}?share=copy`, 'vimeo', V1, 0],
      [`https://vimeo.com/${V2}/${VH}`, 'vimeo', V2, 0, VH], [`https://vimeo.com/${V2}/${VH}?share=copy`, 'vimeo', V2, 0, VH],
      [`https://vimeo.com/channels/staffpicks/${V1}`, 'vimeo', V1, 0], [`https://vimeo.com/groups/animation/videos/${V1}`, 'vimeo', V1, 0],
      [`https://vimeo.com/showcase/11223344/video/${V1}`, 'vimeo', V1, 0], [`https://vimeo.com/album/2233445/video/${V1}`, 'vimeo', V1, 0],
      [`https://player.vimeo.com/video/${V1}`, 'vimeo', V1, 0], [`https://player.vimeo.com/video/${V2}?h=${VH}`, 'vimeo', V2, 0, VH],
      [`https://player.vimeo.com/video/${V2}?h=${VH}&badge=0&autopause=0`, 'vimeo', V2, 0, VH], [VIMEO_CODE, 'vimeo', V2, 0, VH],
      [`https://vimeo.com/${V1}#t=90`, 'vimeo', V1, 90], [`https://vimeo.com/${V1}#t=1m30s`, 'vimeo', V1, 90], [`https://vimeo.com/${V2}/${VH}#t=2m`, 'vimeo', V2, 120, VH],
      [`https://player.vimeo.com/video/${V1}#t=45s`, 'vimeo', V1, 45], [`https://vimeo.com/${V1}#t=soon`, 'vimeo', V1, 0],
      [`Watch: https://vimeo.com/${V1}!`, 'vimeo', V1, 0], [`<https://vimeo.com/${V1}>`, 'vimeo', V1, 0], [`'https://vimeo.com/${V2}/${VH}',`, 'vimeo', V2, 0, VH],
      // (a folder's link, then a video's: the video)
      [`The folder https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz012345 and the video https://vimeo.com/${V1}`, 'vimeo', V1, 0],
      // (embed codes whose key comes after another parameter, written &amp;)
      [`<iframe src="https://drive.google.com/file/d/${D2}/preview?usp=sharing&amp;resourcekey=${RK}" width="640" height="480" allow="autoplay"></iframe>`, 'drive', D2, 0, RK],
      [`<iframe src="https://player.vimeo.com/video/${V2}?badge=0&amp;h=${VH}&amp;autopause=0" frameborder="0" allow="autoplay; fullscreen"></iframe>`, 'vimeo', V2, 0, VH],
      // (curly quotes, as Docs, Slides and Word write them, guillemets, and a full-width comma after a link)
      [`“https://vimeo.com/${V1}”`, 'vimeo', V1, 0], [`‘https://drive.google.com/file/d/${D1}/view?usp=sharing’`, 'drive', D1, 0], [`«https://vimeo.com/${V2}/${VH}#t=90»`, 'vimeo', V2, 90, VH],
      [`https://vimeo.com/${V1}，`, 'vimeo', V1, 0],
      // (Vimeo's address for one's own video, as its uploader sees it)
      [`https://vimeo.com/manage/videos/${V1}`, 'vimeo', V1, 0], [`https://vimeo.com/manage/videos/${V2}/${VH}`, 'vimeo', V2, 0, VH]
    ];
    const parsed = await ytWin(page).locator('html').evaluate((html, forms) => forms.map(([t]) => parseLink(t)), forms);
    const wrong = forms.filter(([t, source, id, start, extra], i) => { const p = parsed[i];
      return !p || p.source !== source || p.id !== id || p.start !== start || (p.hash || '') !== (source === 'vimeo' && extra || '') || (p.resourceKey || '') !== (source === 'drive' && extra || ''); })
      .map(f => f[0].slice(0, 80) + ' → ' + JSON.stringify(parsed[forms.indexOf(f)]));
    ok(!wrong.length, `every form of a Drive or Vimeo link is read, with its hash or resource key, and a start time for Vimeo only (${forms.length} forms${wrong.length ? '; wrong: ' + wrong.join('; ') : ''})`);
    // Each one shown: the player's address, and the stand-in for that site loading in it.
    const embedOf = ([, source, id, start, extra]) => source === 'drive' ? DRIVE_EMBED(id, extra) : VIMEO_EMBED(id, extra, start);
    const shownWrong = [];
    for (const f of forms) {
      if (!(await ytLook(page)).ask) await removeShown(page);
      await ytShow(page, f[0]);
      const want = embedOf(f);
      const good = await eventually(async () => (await ytLook(page)).src === want && vidFrames(page).length === 1 && vidFrames(page)[0].url() === want && await vidFrames(page)[0].evaluate(() => /stand-in/.test(document.title)), 3000);
      if (!good) shownWrong.push(`${f[0].slice(0, 70)} → ${(await ytLook(page)).src || (await ytLook(page)).err}`);
    }
    ok(!shownWrong.length, `each shows its site’s player, at the right address, which loads (${forms.length} links${shownWrong.length ? '; not: ' + shownWrong.join('; ') : ''})`);

    // What is turned away, and what the link box says.
    const F = '1AbCdEfGhIjKlMnOpQrStUvWxYz012345', G = '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms';
    const refused = [
      ['', VMSG.empty], ['   ', VMSG.empty], ['hello there', VMSG.none], ['javascript:alert(1)', VMSG.none], ['https://www.dailymotion.com/video/x8abc12', VMSG.none],
      [`https://drive.google.com/drive/folders/${F}`, VMSG.folder], [`https://drive.google.com/drive/folders/${F}?usp=sharing`, VMSG.folder], [`https://drive.google.com/drive/u/0/folders/${F}`, VMSG.folder],
      ['https://drive.google.com/drive/my-drive', VMSG.folder], [`https://drive.google.com/folderview?id=${F}`, VMSG.folder], [`https://drive.google.com/embeddedfolderview?id=${F}#grid`, VMSG.folder],
      ['https://docs.google.com/presentation/u/0/', VMSG.presentations],
      [`https://docs.google.com/presentation/d/${G.slice(0, 20)}/edit?usp=sharing`, VMSG.cut],
      [`https://docs.google.com/forms/d/${G}/viewform`, VMSG.form],
      [`https://drive.google.com/file/d/short/view`, VMSG.none], [`https://drive.google.com/file/d/${D1}%22%3E%3Cimg/view`, VMSG.none], [`https://drive.google.com/file/d/${'x'.repeat(80)}/view`, VMSG.none],
      [`https://drive.google.com.example.org/file/d/${D1}/view`, VMSG.none], [`https://example.org/drive.google.com/file/d/${D1}/view`, VMSG.none], [`https://drive.google.com/open?id=${D1}&resourcekey=%3Cscript%3E`, VMSG.none],
      [`https://drive.google.com/file/d/${D1}/view?resourcekey=${RK}<script>`, VMSG.none], [`ftp://drive.google.com/file/d/${D1}/view`, VMSG.none],
      ['https://vimeo.com/showcase/11223344', VMSG.list], ['https://vimeo.com/album/2233445', VMSG.list], ['https://vimeo.com/channels/staffpicks', VMSG.list], ['https://vimeo.com/groups/animation', VMSG.list],
      ['https://vimeo.com/blenderfoundation', VMSG.list], ['https://vimeo.com/user12345678', VMSG.list], ['https://vimeo.com/blenderfoundation/videos', VMSG.list],
      ['https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG', VMSG.list], ['https://www.youtube.com/@ccsd21', VMSG.list], ['https://www.youtube.com/channel/UC_x5XG1OV2P6uZZ5FSM9Ttw', VMSG.list],
      [`https://vimeo.com/${V1}/zzzzzzzzzz`, VMSG.none], [`https://vimeo.com/${V1}abc`, VMSG.none], [`https://player.vimeo.com/video/${V2}?h=${VH}%22%3E%3Cimg`, VMSG.none], ['https://player.vimeo.com/video/abc', VMSG.none],
      [`https://vimeo.com.example.org/${V1}`, VMSG.none], [`https://notvimeo.com/${V1}`, VMSG.none], ['https://vimeo.com/0', VMSG.none], ['https://vimeo.com/1234567890123', VMSG.none], [V1, VMSG.none],
      // (more lists: a channel's or group's videos, a YouTube playlist's watch and embed links without a video)
      ['https://vimeo.com/channels/staffpicks/videos', VMSG.list], ['https://vimeo.com/groups/animation/videos', VMSG.list],
      ['https://www.youtube.com/watch?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG', VMSG.list], ['https://www.youtube.com/embed?listType=playlist&list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG', VMSG.list],
      // (Vimeo's address for one's own video, damaged; a video on another site)
      ['https://vimeo.com/manage/videos/abc', VMSG.none], [`https://vimeo.com/manage/videos/${V1}/zzzz`, VMSG.none], ['https://vimeo.com/manage/folders/123', VMSG.none],
      ['https://www.dropbox.com/scl/fi/a1b2c3d4/lesson.mp4?rlkey=x1y2z3&dl=0', VMSG.none]
    ];
    const said = [];
    const players = () => yt.hits.filter(u => !/oembed/.test(u));
    yt.hits.length = 0;
    for (const [text, msg] of refused) {
      if (!(await ytLook(page)).ask) await removeShown(page);
      await ytBox(page);
      const before = JSON.stringify(await ytData(page));
      await ytWin(page).locator('#link').fill(text); await ytWin(page).locator('#go').click(); await page.waitForTimeout(150);
      const l = await ytLook(page);
      if (!(l.ask && l.err === msg && l.frames === 0 && JSON.stringify(await ytData(page)) === before)) said.push(`${text.slice(0, 70)} → “${l.err}”${l.frames ? ' (a frame)' : ''}`);
    }
    ok(!said.length && players().length === 0, `text that isn’t a video’s link is turned away with a message that says what it is and what to paste, and nothing is saved or loaded (${refused.length} kinds${said.length ? '; not: ' + said.join('; ') : ''}${players().length ? '; loaded: ' + players().join(' ') : ''})`);
    ok(await ytWin(page).locator('html').evaluate(() => { const r = document.getElementById('err').getBoundingClientRect(); return r.bottom <= innerHeight && r.width > 0; }), 'the message shows in the window');

    // (a fresh start: Reset, then four videos)
    await page.click('.win[data-ikey="youtube-player:1"] .win-label'); await page.click('#menu [data-act="reset"]'); await page.click('#menu [data-act="reset-yes"]');
    ok(await eventually(async () => (await ytLook(page)).ask && await ytData(page) === null), 'Reset');
    for (const t of [`https://vimeo.com/${V1}`, `https://drive.google.com/file/d/${D1}/view`, `https://vimeo.com/${V2}/${VH}`]) { if (!(await ytLook(page)).ask) await removeShown(page); await ytShow(page, t); }
    // A Drive video: Drive's own preview page, no Referer, the menu's Open in Google Drive.
    await removeShown(page); await ytShow(page, `https://drive.google.com/open?id=${D2}&resourcekey=${RK}`);
    let a = await ytLook(page);
    ok(a.player && a.src === DRIVE_EMBED(D2, RK), `a Drive file shows Drive’s own preview page, its resource key passed on (${a.src})`);
    let d = await ytData(page);
    ok(d.source === 'drive' && d.videoId === D2 && d.resourceKey === RK && d.videoUrl === `https://drive.google.com/open?id=${D2}&resourcekey=${RK}` && !('start' in d) && !('hash' in d) && d.history[0].source === 'drive' && d.history[0].resourceKey === RK,
      `it is saved with its source and resource key, in the History too (${JSON.stringify(d).slice(0, 220)})`);
    let fr = await ytWin(page).locator('#player iframe').evaluate(f => ({ allow: f.getAttribute('allow'), fs: f.hasAttribute('allowfullscreen'), ref: f.getAttribute('referrerpolicy'), title: f.title, sandbox: f.getAttribute('sandbox') }));
    ok(fr.allow.split(/;\s*/).sort().join() === 'autoplay,fullscreen' && fr.fs && fr.ref === 'no-referrer' && fr.title === 'Google Drive file' && fr.sandbox === 'allow-scripts allow-same-origin allow-forms allow-storage-access-by-user-activation', `Drive’s frame: allow="${fr.allow}", allowfullscreen, referrerpolicy="${fr.ref}", title “${fr.title}”, sandbox="${fr.sandbox}" (no pop-ups)`);
    ok(await eventually(async () => vidFrames(page).length === 1 && await vidFrames(page)[0].evaluate(() => window.__ref) === ''), 'Drive isn’t told where the board is (no Referer)');
    ok(await eventually(async () => await ytMenu(page) === `Open in Google Drive | — | Remove file | Refresh file | — | Text size | 100% | 150% | 200% | — | History | ${DRIVE_LABEL(D2)} | ${VIMEO_TITLES[`${V2}/${VH}`]} | ${DRIVE_LABEL(D1)} | ${VIMEO_TITLES[V1]}`, 3000),
      `the menu: Open in Google Drive, and a History of Drive and Vimeo videos (${await ytMenu(page)})`);
    let [tab] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null), ytChoose(page, 'Open in Google Drive')]);
    ok(!!tab && tab.url() === DRIVE_OPEN(D2, RK) && await tab.evaluate(() => window.opener === null), `Open in Google Drive opens the file in Drive, in a new tab the board can’t reach (${tab && tab.url()})`);
    if (tab) await tab.close();
    // A Vimeo video, unlisted, from a time: Vimeo's player with "do not track" and its overlays quiet; Open in Vimeo.
    await removeShown(page); await ytShow(page, `https://vimeo.com/${V2}/${VH}#t=1m30s`);
    a = await ytLook(page); d = await ytData(page);
    ok(a.player && a.src === VIMEO_EMBED(V2, VH, 90) && d.source === 'vimeo' && d.videoId === V2 && d.hash === VH && d.start === 90 && !('resourceKey' in d),
      `an unlisted Vimeo video from 1:30: Vimeo’s player, its hash, dnt=1, no title, byline or portrait over it, from 1:30 (${a.src}; ${JSON.stringify(d).slice(0, 160)})`);
    fr = await ytWin(page).locator('#player iframe').evaluate(f => ({ allow: f.getAttribute('allow'), fs: f.hasAttribute('allowfullscreen'), ref: f.getAttribute('referrerpolicy'), title: f.title }));
    ok(fr.allow.split(/;\s*/).sort().join() === 'autoplay,clipboard-write,encrypted-media,fullscreen,picture-in-picture' && fr.fs && fr.ref === 'strict-origin-when-cross-origin' && fr.title === 'Vimeo video player',
      `Vimeo’s frame: allow="${fr.allow}" (no web-share), allowfullscreen, referrerpolicy="${fr.ref}", title “${fr.title}”`);
    ok(await eventually(async () => vidFrames(page).length === 1 && await vidFrames(page)[0].evaluate(() => window.__ref) === BASE), 'Vimeo is told the board’s site (Referer), as a video limited to some sites needs');
    ok(await eventually(async () => await ytMenu(page) === `Show captions | — | Open in Vimeo | — | Remove video | — | History | ${VIMEO_TITLES[`${V2}/${VH}`]} (from 1:30) | ${DRIVE_LABEL(D2)} | ${VIMEO_TITLES[`${V2}/${VH}`]} | ${DRIVE_LABEL(D1)} | ${VIMEO_TITLES[V1]}`, 3000),
      `the menu: Open in Vimeo; the same video from a time is listed apart (${await ytMenu(page)})`);
    [tab] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null), ytChoose(page, 'Open in Vimeo')]);
    ok(!!tab && tab.url() === VIMEO_OPEN(V2, VH, 90) && await tab.evaluate(() => window.opener === null), `Open in Vimeo opens the video on Vimeo, from its time (${tab && tab.url()})`);
    if (tab) await tab.close();
    ok((await ytLook(page)).player, 'and the video stays in its window');

    // Kiosk mode: no Open in … for Drive or Vimeo either.
    const k = await ctx.newPage(); k.on('pageerror', e => errors.push('[kiosk] ' + e.message));
    await k.goto(BASE + '?kiosk=yes'); await boardUp(k);
    ok(await eventually(async () => (await ytLook(k)).src === VIMEO_EMBED(V2, VH, 90)), 'kiosk mode shows the Vimeo video too');
    ok(!/Open in/.test(await ytMenu(k)) && /^Show captions \| — \| Remove video \| — \| History/.test(await ytMenu(k)), `in kiosk mode the menu has no Open in Vimeo (${await ytMenu(k)})`);
    await ytPick(k, DRIVE_LABEL(D2));
    ok(await eventually(async () => (await ytLook(k)).src === DRIVE_EMBED(D2, RK)) && !/Open in/.test(await ytMenu(k)), `nor Open in Google Drive (${await ytMenu(k)})`);
    await k.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Video Player: a History of YouTube, Google Drive and Vimeo videos (titles from YouTube and Vimeo, Drive’s labels told apart, tapping one, older content, damaged content from each site, offline, export and import)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const yt = await stubVideos(ctx);
    // Vimeo and Google cookies in this browser (a teacher signed in): the requests for titles carry neither.
    await ctx.addCookies([{ name: 'vuid', value: 'pl123.456', domain: '.vimeo.com', path: '/', secure: true, sameSite: 'None' }, { name: 'SID', value: 'g00gle', domain: '.google.com', path: '/', secure: true, sameSite: 'None' }]);
    const errors = [];
    const A = await ctx.newPage(); A.on('pageerror', e => errors.push('[A] ' + e.message));
    await A.goto(BASE); await boardUp(A);
    await addWin(A, 'youtube-player');
    const hist = async (p = A) => (await ytHistory(p)) || [];
    const same = async (want, p = A, ms = 3000) => eventually(async () => JSON.stringify(await hist(p)) === JSON.stringify(want), ms);
    const show = async text => { if (!(await ytLook(A)).ask) await removeShown(A); await ytShow(A, text); };
    // Five videos from the three sites.
    await show(`https://youtu.be/${VID}`); await show(`https://vimeo.com/${V1}`); await show(`https://drive.google.com/file/d/${D1}/view?usp=sharing`);
    await show(`https://vimeo.com/${V2}/${VH}`); await show(`https://drive.google.com/open?id=${D2}&resourcekey=${RK}`);
    const L5 = [DRIVE_LABEL(D2), VIMEO_TITLES[`${V2}/${VH}`], DRIVE_LABEL(D1), VIMEO_TITLES[V1], YT_LABEL[VID]];
    ok(await same(['✓ ' + L5[0], ...L5.slice(1)]), `a History of five from the three sites: YouTube’s and Vimeo’s by their titles, Drive’s as “Google Drive” and the end of its id, so two can be told apart (${(await hist()).join(' | ')})`);
    const vq = yt.asked.filter(x => x.source === 'vimeo');
    ok(vq.length === 2 && vq[0].url === VIMEO_OEMBED(V1) && vq[1].url === VIMEO_OEMBED(V2, VH) && vq.every(x => x.cookie === '' && x.referer === '' && x.origin === new URL(BASE).origin),
      `Vimeo’s titles come from its oEmbed, asked once each, an unlisted one with its hash, with no cookie and no Referer (${vq.map(x => x.url + ' cookie “' + x.cookie + '” Referer “' + x.referer + '”').join('; ')})`);
    ok(yt.oembeds(VID) === 1 && yt.asked.length === 3 && !yt.hits.some(u => /drive\.google\.com\/(?!file\/d\/[^/]+\/preview)/.test(u)), `YouTube’s title asked once, and Drive is asked for nothing but its player (${yt.asked.length} title requests)`);
    let d = await ytData(A);
    ok(d.source === 'drive' && d.videoId === D2 && d.resourceKey === RK && JSON.stringify(d.history.map(e => [e.source, e.videoId, e.hash || e.resourceKey || ''])) === JSON.stringify([['drive', D2, RK], ['vimeo', V2, VH], ['drive', D1, ''], ['vimeo', V1, ''], ['youtube', VID, '']]),
      `the content: each video with its source, and a Vimeo hash or Drive resource key (${JSON.stringify(d).slice(0, 300)})`);
    ok(d.history[3].title === VIMEO_TITLES[V1] && d.history[4].title === YT_TITLES[VID] && !('title' in d.history[2]), 'the titles found are saved with the next change; a Drive video has none');
    // The same video from another form of its link: to the top, listed once, not asked for again.
    await show(`https://vimeo.com/channels/staffpicks/${V1}`); await show(`https://drive.google.com/file/d/${D2}/view?resourcekey=${RK}`);
    ok(await same(['✓ ' + DRIVE_LABEL(D2), VIMEO_TITLES[V1], VIMEO_TITLES[`${V2}/${VH}`], DRIVE_LABEL(D1), YT_LABEL[VID]]) && yt.asked.length === 3,
      `the same video from another form of its link moves to the top, listed once, its title not asked for again (${(await hist()).join(' | ')})`);
    // Tapping one shows it: from Drive to Vimeo to YouTube.
    let ok3 = true;
    for (const [label, want] of [[DRIVE_LABEL(D1), DRIVE_EMBED(D1)], [VIMEO_TITLES[`${V2}/${VH}`], VIMEO_EMBED(V2, VH)], [YT_LABEL[VID], EMBED(VID)]]) {
      ok3 = ok3 && await ytPick(A, label) && await eventually(async () => (await ytLook(A)).src === want && vidFrames(A).length === 1 && (await hist())[0] === '✓ ' + label, 3000);
    }
    ok(ok3, `tapping a History item shows that video, whatever its site, in place of the other (${(await hist()).join(' | ')})`);
    ok(/^Show captions \| — \| Open in YouTube \| — \| Remove video \| — \| History \| /.test(await ytMenu(A)), `the menu follows the site: Open in YouTube (${await ytMenu(A)})`);
    // Two Vimeo videos without a title (private: 404; blocked): "Vimeo video" and the number.
    Object.assign(yt.vimeo, { '22222222': { status: 404 }, '33333333': { abort: true } });
    await show('https://vimeo.com/22222222'); await show('https://vimeo.com/33333333');
    ok(await same(['✓ Vimeo video 33333333', 'Vimeo video 22222222', YT_LABEL[VID], VIMEO_TITLES[`${V2}/${VH}`], DRIVE_LABEL(D1)]), `a Vimeo video without a title is “Vimeo video” and its number (${(await hist()).join(' | ')})`);

    // Reload: the History stays.
    const now = await hist();
    await A.reload(); await boardUp(A);
    ok(await same(now, A, 8000), `after a reload the History is the same (${(await hist()).join(' | ')})`);

    // Content from before (no source) is YouTube's.
    await saveData(A, 'youtube-player:1', { videoId: VID2, videoUrl: `https://youtu.be/${VID2}`, start: 30, history: [{ videoId: VID2, videoUrl: `https://youtu.be/${VID2}`, start: 30, title: YT_TITLES[VID2] }, { videoId: VID, videoUrl: `https://youtu.be/${VID}` }] });
    await A.reload(); await boardUp(A);
    ok(await eventually(async () => (await ytLook(A)).src === EMBED(VID2, '&start=30')) && await same(['✓ Big Buck Bunny 60fps 4K - Official… (from 0:30)', YT_LABEL[VID]], A, 6000) && /Open in YouTube/.test(await ytMenu(A)),
      `content saved before (no source) plays from YouTube, with its History (${(await ytLook(A)).src}; ${(await hist()).join(' | ')})`);

    // Damaged content, from each site: the link box, nothing loaded.
    const send = dd => A.evaluate(dd => window.__board21.state.wins.get('youtube-player:1').post('data', { data: dd, reason: 'remote' }), dd);
    const evil = '"><img src=x onerror="top.document.title=\'PWNED\'">', evilT = '<img src=x onerror="top.document.title=\'PWNED\'">';
    const loads = () => yt.hits.filter(u => !/oembed/.test(u)).length;
    const crafted = [
      { source: 'drive', videoId: 'short', videoUrl: '' }, { source: 'drive', videoId: D1 + evil, videoUrl: '' }, { source: 'drive', videoId: D1, resourceKey: evil, videoUrl: '' },
      { source: 'drive', videoId: D1, resourceKey: 42, videoUrl: '' }, { source: 'drive', videoId: '../../evil/' + 'a'.repeat(30), videoUrl: '' }, { source: 'drive', videoId: VID, videoUrl: '' },
      { source: 'drive', videoId: 'x'.repeat(200), videoUrl: '' }, { source: 'drive', videoId: D1, videoUrl: 'x'.repeat(5000) },
      { source: 'vimeo', videoId: 'abc', videoUrl: '' }, { source: 'vimeo', videoId: +V1, videoUrl: '' }, { source: 'vimeo', videoId: V1, hash: 'javascript:alert(1)', videoUrl: '' },
      { source: 'vimeo', videoId: V1, hash: 'ZZZZZZZZZZ', videoUrl: '' }, { source: 'vimeo', videoId: V1, hash: 7, videoUrl: '' }, { source: 'vimeo', videoId: '0', videoUrl: '' },
      { source: 'vimeo', videoId: V1 + '#t=9', videoUrl: '' }, { source: 'vimeo', videoId: V1 + '?autoplay=1', videoUrl: '' }, { source: 'vimeo', videoId: VID, videoUrl: '' },
      { source: 'javascript', videoId: VID, videoUrl: '' }, { source: 'https://evil.example/', videoId: VID, videoUrl: '' }, { source: null, videoId: VID, videoUrl: '' },
      { source: 'youtube', videoId: D1, videoUrl: '' }, { source: ['vimeo'], videoId: V1, videoUrl: '' }, { source: 'Vimeo', videoId: V1, videoUrl: '' }, { source: 'vimeo', videoId: V1, videoUrl: 42 }];
    const wrongly = [];
    for (const dd of crafted) {
      await send({ source: 'vimeo', videoId: V1, videoUrl: `https://vimeo.com/${V1}` }); await A.waitForTimeout(250);
      const n = loads();
      await send(dd); await A.waitForTimeout(250);
      const x = await ytLook(A);
      if (!(x.ask && x.frames === 0 && loads() === n)) wrongly.push(JSON.stringify(dd).slice(0, 70));
    }
    ok(!wrongly.length && await A.title() !== 'PWNED', `damaged Drive, Vimeo or YouTube content from another tab or device shows the link box and loads nothing (${crafted.length} kinds${wrongly.length ? '; not: ' + wrongly.join(', ') : ''})`);
    await send({ source: 'drive', videoId: D1, videoUrl: '', start: 90 }); await A.waitForTimeout(300);
    ok((await ytLook(A)).src === DRIVE_EMBED(D1), 'a start time with a Drive video is left out');
    await send({ source: 'vimeo', videoId: V1, videoUrl: '', start: 1e9 }); await A.waitForTimeout(300);
    ok((await ytLook(A)).src === VIMEO_EMBED(V1), 'a Vimeo start time longer than a day is left out');
    await send({ source: 'vimeo', videoId: V1, videoUrl: '', start: 75 }); await A.waitForTimeout(300);
    ok((await ytLook(A)).src === VIMEO_EMBED(V1, '', 75), 'a saved Vimeo start time is used');
    // A History with damaged entries from each site: those are dropped, the rest kept.
    Object.assign(yt.vimeo, { '148751763': { status: 404 } });
    await send({ source: 'vimeo', videoId: '22439234', videoUrl: '', history: [{ source: 'drive', videoId: 'short', videoUrl: '' }, { source: 'vimeo', videoId: V1, hash: 'nothex!!!!', videoUrl: '' },
      { source: 'drive', videoId: D1, resourceKey: '<b>', videoUrl: '' }, { source: 'tiktok', videoId: VID, videoUrl: '' }, { source: 'vimeo', videoId: 'x', videoUrl: '' },
      { source: 'drive', videoId: D1, videoUrl: '', start: 30, title: evilT }, { source: 'vimeo', videoId: '148751763', videoUrl: '', start: 'soon' }, { videoId: VID, videoUrl: '', title: 'Old and YouTube’s' },
      { source: 'drive', videoId: D2, resourceKey: RK, videoUrl: '' }, { source: 'vimeo', videoId: V1, videoUrl: '' }] });
    ok(await same(['✓ The Mountain', evilT, 'Vimeo video 148751763', 'Old and YouTube’s', DRIVE_LABEL(D2)]),
      `damaged entries are dropped (each site’s own checks), the rest kept, five at most, a title only ever text, a Drive start time left out (${(await hist()).join(' | ')})`);
    await A.click('.win[data-ikey="youtube-player:1"] .win-label'); await A.waitForTimeout(300);
    ok(await A.evaluate(() => document.querySelectorAll('#menu img, #menu [onerror]').length) === 0 && await A.title() !== 'PWNED', 'a title with markup shows as text in the menu');
    await A.click('.win[data-ikey="youtube-player:1"] .win-label');
    // A file with damaged content opens with the link box too.
    const file = { format: '21board', formatVersion: 1, kind: 'full', board: { name: 'Crafted' }, instances: [
      { widgetId: 'youtube-player', instance: 1, open: true, z: 1, rect: { x: 40, y: 40, w: 480, h: 310 }, config: null, data: { source: 'drive', videoId: D1, resourceKey: '"><script>top.document.title="PWNED"</script>', videoUrl: evil } },
      { widgetId: 'youtube-player', instance: 2, open: true, z: 2, rect: { x: 600, y: 40, w: 480, h: 310 }, config: null, data: { source: 'vimeo', videoId: V1, hash: 'javascript:x', videoUrl: '' } },
      { widgetId: 'youtube-player', instance: 3, open: true, z: 3, rect: { x: 40, y: 380, w: 480, h: 310 }, config: null, data: { source: 'vimeo', videoId: V2, hash: VH, start: 30, videoUrl: '' } }] };
    await A.evaluate(f => window.__board21.applyImport(f, 'replace'), file); await A.waitForTimeout(1500);
    const c1 = await ytLook(A, 'youtube-player:1'), c2 = await ytLook(A, 'youtube-player:2'), c3 = await ytLook(A, 'youtube-player:3');
    ok(c1.ask && c1.frames === 0 && c2.ask && c2.frames === 0 && c3.src === VIMEO_EMBED(V2, VH, 30) && await A.title() !== 'PWNED', `from an imported file too: damaged content shows the link box; good content plays (${c3.src})`);

    // Offline: Drive and Vimeo show the message, and come back by themselves.
    await A.evaluate(() => window.__board21.closeWin('youtube-player:2', { quiet: true })); await A.evaluate(() => window.__board21.closeWin('youtube-player:3', { quiet: true }));
    await ytShow(A, `https://drive.google.com/file/d/${D1}/view`, 'youtube-player:1');
    ok(await eventually(async () => (await ytLook(A)).src === DRIVE_EMBED(D1)), 'a Drive video');
    // (A Drive link with no kind is a file, never a video.)
    for (const [label, want, go, what] of [['Drive', DRIVE_EMBED(D1), null, 'file'], ['Vimeo', VIMEO_EMBED(V2, VH), `https://vimeo.com/${V2}/${VH}`, 'video']]) {
      await ctx.setOffline(true); await A.waitForTimeout(500);
      if (go) { await removeShown(A); await ytShow(A, go); }
      const x = await ytLook(A);
      ok(x.offline && x.frames === 0 && vidFrames(A).length === 0 && x.text === `You’re offline. The ${what} comes back when you’re online.`, `${label}, offline: the frame goes and the message shows (“${x.text}”)`);
      await ctx.setOffline(false);
      ok(await eventually(async () => { const y = await ytLook(A); return y.player && y.src === want && vidFrames(A).length === 1; }), `${label}: back online, the video comes back by itself`);
    }

    // Export and import carry the sources, hashes and keys, with the History and its titles.
    await show(`https://vimeo.com/${V1}`); await show(`https://youtu.be/${VID}`); await A.waitForTimeout(300);
    await ytPick(A, VIMEO_TITLES[V1]);
    const full = await A.evaluate(() => window.__board21.buildExport('full'));
    const fi = full.instances.find(i => i.widgetId === 'youtube-player');
    const wantH = [{ source: 'vimeo', videoId: V1, videoUrl: `https://vimeo.com/${V1}`, title: VIMEO_TITLES[V1] }, { source: 'youtube', videoId: VID, videoUrl: `https://youtu.be/${VID}`, title: YT_TITLES[VID] },
      { source: 'vimeo', videoId: V2, hash: VH, videoUrl: `https://vimeo.com/${V2}/${VH}`, title: VIMEO_TITLES[`${V2}/${VH}`] }, { source: 'drive', videoId: D1, videoUrl: `https://drive.google.com/file/d/${D1}/view` }];
    ok(fi && fi.data && fi.data.source === 'vimeo' && fi.data.videoId === V1 && JSON.stringify(fi.data.history.slice(0, 4)) === JSON.stringify(wantH), `a full export has the video and its History, each with its source, hash or key, and title (${JSON.stringify(fi && fi.data).slice(0, 400)})`);
    const ctx2 = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const yt2 = await stubVideos(ctx2);
    const p2 = await ctx2.newPage(); p2.on('pageerror', e => errors.push('[2] ' + e.message));
    await p2.goto(BASE); await boardUp(p2);
    await p2.evaluate(f => window.__board21.applyImport(f, 'replace'), full);
    ok(await eventually(async () => (await ytLook(p2)).src === VIMEO_EMBED(V1) && vidFrames(p2).length === 1), 'importing it on another device shows the same Vimeo video');
    ok(await eventually(async () => JSON.stringify(((await ytHistory(p2)) || []).slice(0, 4)) === JSON.stringify(['✓ ' + VIMEO_TITLES[V1], YT_LABEL[VID], VIMEO_TITLES[`${V2}/${VH}`], DRIVE_LABEL(D1)]), 3000) && yt2.asked.length === 0,
      `and its History, by the titles in the file: neither site is asked for them (${JSON.stringify(await ytHistory(p2))}; ${yt2.asked.length} requests)`);
    await ctx2.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Video Player: Board Sync with Google Drive and Vimeo videos (picked on one device and changed or removed on the other before they synced: the later one wins, with its History)', async (browser) => {
    const errors = [];
    const A = await syncDev(browser, 'the laptop', errors), B = await syncDev(browser, 'the smartboard', errors);
    await stubVideos(A.c); await stubVideos(B.c);
    const ik = await addWin(A.p, 'youtube-player');
    await ytShow(A.p, `https://drive.google.com/file/d/${D1}/view`, ik);
    await linkFolder(A.p); await deliver(A.p, B.p); await linkFolder(B.p); await exchange(A, B);
    const ikB = await ikOf(B.p, await A.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik));
    ok(!!ikB && await eventually(async () => (await ytLook(B.p, ikB)).src === DRIVE_EMBED(D1)), 'the smartboard shows the laptop’s Drive video');
    const k = d => d === A ? ik : ikB;
    const pick = async (d, link) => { if (!(await ytLook(d.p, k(d))).ask) await removeShown(d.p, k(d)); await ytShow(d.p, link, k(d)); };
    const remove = d => removeShown(d.p, k(d));
    const look = async d => { const l = await ytLook(d.p, k(d)), data = await ytData(d.p, k(d));
      return { src: l.ask ? 'ask' : l.src, frames: l.frames, video: data && data.videoId, source: data && data.source, top: ((await ytHistory(d.p, k(d))) || [])[0], wins: (await winList(d.p)).filter(x => x.widgetId === 'youtube-player').length }; };
    const vim = `https://vimeo.com/${V2}/${VH}`, drv = `https://drive.google.com/open?id=${D2}&resourcekey=${RK}`;
    for (const [first, firstDo, then, thenDo, label, want] of [
      [A, d => pick(d, drv), B, d => pick(d, vim), 'a Drive video picked on the laptop, then a Vimeo video on the smartboard', { src: VIMEO_EMBED(V2, VH), video: V2, source: 'vimeo', top: '✓ ' + VIMEO_TITLES[`${V2}/${VH}`] }],
      [B, d => pick(d, vim), A, d => pick(d, drv), 'a Vimeo video picked on the smartboard, then a Drive video on the laptop', { src: DRIVE_EMBED(D2, RK), video: D2, source: 'drive', top: '✓ ' + DRIVE_LABEL(D2) }],
      [A, d => pick(d, vim), B, remove, 'a Vimeo video picked on the laptop, then removed on the smartboard', { src: 'ask', video: null, source: undefined, top: DRIVE_LABEL(D1) }],
      [B, d => pick(d, drv), A, remove, 'a Drive video picked on the smartboard, then removed on the laptop', { src: 'ask', video: null, source: undefined, top: DRIVE_LABEL(D1) }],
      [A, remove, B, d => pick(d, vim), 'removed on the laptop, then a Vimeo video picked on the smartboard', { src: VIMEO_EMBED(V2, VH), video: V2, source: 'vimeo', top: '✓ ' + VIMEO_TITLES[`${V2}/${VH}`] }]]) {
      await pick(A, `https://drive.google.com/file/d/${D1}/view`); await syncNow(A.p); await exchange(A, B); await A.p.waitForTimeout(500);   // (the same video on both to start with)
      await firstDo(first); await syncNow(first.p); await first.p.waitForTimeout(1500);
      await thenDo(then); await then.p.waitForTimeout(300); await syncNow(then.p);
      await exchange(A, B); await A.p.waitForTimeout(800);
      const good = x => x.wins === 1 && x.src === want.src && x.video === want.video && x.source === want.source && x.frames === (want.video ? 1 : 0) && x.top === want.top;
      let a, b;
      await eventually(async () => { a = await look(A); b = await look(B); return good(a) && good(b); }, 3000);
      ok(good(a) && good(b), `${label} (later): ${want.video ? 'that video' : 'no video, and no frame,'} on both, with its History, and no copy (laptop ${JSON.stringify(a)}; smartboard ${JSON.stringify(b)})`);
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await A.c.close(); await B.c.close();
  }],
  ['Video Player: a video link pasted or dropped on the board opens a Video Player (YouTube watch, youtu.be with a start time, Shorts, Google Drive, Vimeo; other text and links do nothing; Notes keeps its paste; a picture wins; after tapping a widget; an empty Video Player takes it; windows locked; kiosk; one link reader for the board and the widget)', async (browser) => {
    // One link reader: the Video Player's, in a file of its own that the board loads too.
    const vp = fs.readFileSync(path.join(ROOT, 'widgets', 'youtube-player', 'index.html'), 'utf8'), linksFile = path.join(ROOT, 'widgets', 'youtube-player', 'video-links.js');
    const links = fs.existsSync(linksFile) ? fs.readFileSync(linksFile, 'utf8') : '', shell = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    ok(/function readText\(/.test(links) && /function fromYouTube\(/.test(links) && !/function readText\(|function fromYouTube\(|function fromDrive\(|function fromVimeo\(/.test(vp) &&
      /<script src="video-links\.js"><\/script>/.test(vp) && /<script src="widgets\/youtube-player\/video-links\.js"><\/script>\s*<script src="board\.js">/.test(shell) && /'widgets\/youtube-player\/video-links\.js': '[0-9a-f]{16}'/.test(sw),
      'the Video Player reads links with widgets/youtube-player/video-links.js, which the board loads too, and which is in the offline copy');
    // Nothing in it that can't be seen: the zero-width characters (and the quotes and CJK marks) a link is split at are
    // written as \u escapes, as before the move, so an editor can't drop them. And it still splits there.
    let VL = null; try { VL = require(linksFile); } catch (e) { /* not there */ }
    const split = VL && ['“https://youtu.be/dQw4w9WgXcQ”', '«https://youtu.be/dQw4w9WgXcQ»', 'https://youtu.be/dQw4w9WgXcQ\u200bwatch', 'https://youtu.be/dQw4w9WgXcQ\u2060', '(https://youtu.be/dQw4w9WgXcQ)。', 'https://youtu.be/dQw4w9WgXcQ，']
      .every(t => (VL.readText(t).video || {}).link === 'https://youtu.be/dQw4w9WgXcQ');
    ok(!!links && !/[\u200b-\u200f\u2060\ufeff]/.test(links) && links.includes('\\u200b-\\u200d\\u2060]+/') && links.includes('\\u3001\\u3002\\uff0c]+$/') && split,
      `video-links.js has no invisible characters, and still splits a link from quotes, zero-width spaces and CJK marks (${(links.match(/[\u200b-\u200f\u2060\ufeff]/g) || []).map(c => 'U+' + c.charCodeAt(0).toString(16)).join(' ') || 'none'})`);
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').replace(/\s+/g, ' '), sdkDoc = fs.readFileSync(path.join(ROOT, 'docs', 'WIDGET-SDK.md'), 'utf8').replace(/\s+/g, ' ');

    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['clipboard-read', 'clipboard-write'] });
    const yt = await stubVideos(ctx);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const wins = (id, p = page) => p.evaluate(id => Array.from(window.__board21.state.insts.entries()).filter(([k, i]) => k.startsWith(id + ':') && i.open).map(([k]) => k).sort((a, b) => +a.split(':')[1] - +b.split(':')[1]), id);
    const tapBoard = () => page.mouse.click(30, 330);
    const pasteOnBoard = async text => { await copyText(page, text); await tapBoard(); await page.keyboard.press('Control+V'); };
    const board = () => page.evaluate(() => window.__board21.boundsRect());
    const centre = ik => page.evaluate(ik => { const r = window.__board21.state.insts.get(ik).rect; return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }, ik);
    const closeAll = async id => { for (const k of await wins(id)) await page.evaluate(k => window.__board21.closeWin(k, { quiet: true }), k); await page.waitForTimeout(300); };

    // Each kind of link, pasted with Ctrl+V on the board: a new Video Player in the middle, in front and selected, on
    // that video, as if the link had been pasted into it.
    for (const [text, want, src, what] of [
      [`https://www.youtube.com/watch?v=${VID}`, { source: 'youtube', videoId: VID }, EMBED(VID), 'a YouTube link'],
      [`https://youtu.be/${VID2}?t=90`, { source: 'youtube', videoId: VID2, start: 90 }, EMBED(VID2, '&start=90'), 'a youtu.be link from 1:30'],
      ['https://www.youtube.com/shorts/M7lc1UVf-VE', { source: 'youtube', videoId: 'M7lc1UVf-VE' }, EMBED('M7lc1UVf-VE'), 'a YouTube Short'],
      [`  https://drive.google.com/file/d/${D1}/view?usp=sharing\n`, { source: 'drive', videoId: D1 }, DRIVE_EMBED(D1), 'a Google Drive file’s link, with spaces around it'],
      [`https://vimeo.com/${V2}/${VH}#t=30`, { source: 'vimeo', videoId: V2, hash: VH, start: 30 }, VIMEO_EMBED(V2, VH, 30), 'an unlisted Vimeo video from 0:30']]) {
      const n = (await wins('youtube-player')).length;
      await pasteOnBoard(text);
      ok(await eventually(async () => (await wins('youtube-player')).length === n + 1), `${what}: Ctrl+V on the board opens a Video Player`);
      const ik = (await wins('youtube-player')).slice(-1)[0];
      ok(!!ik && await eventually(async () => (await ytLook(page, ik)).src === src), `${what}: it plays that video (${ik && (await ytLook(page, ik)).src})`);
      const d = ik ? await ytData(page, ik) : null, bb = await board(), m = ik ? await centre(ik) : { x: 0, y: 0 };
      ok(!!d && Object.entries(want).every(([k, v]) => d[k] === v) && d.videoUrl === text.trim() && (d.history || []).length === 1 && await page.evaluate(() => window.__board21.state.focused) === ik &&
        Math.abs(m.x - (bb.x + bb.w / 2)) < 40 && Math.abs(m.y - (bb.y + bb.h * 0.42)) < 40,
        `${what}: saved as if pasted into it, in the middle of the board, in front and selected (${JSON.stringify(d && Object.assign({}, d, { history: (d.history || []).length }))}; ${Math.round(m.x)}, ${Math.round(m.y)})`);
      if (what === 'a YouTube link') await page.screenshot({ path: OUT + 'video-link-pasted.png' });
      await closeAll('youtube-player');
    }
    // Anything else does nothing: words, other links, a folder, a playlist, a bare id, a sentence with a link in it, an
    // embed code.
    for (const [text, what] of [['Spelling words', 'words'], ['https://www.example.com/watch?v=dQw4w9WgXcQ', 'a link to another site'], [`https://drive.google.com/drive/folders/${D1}`, 'a Drive folder'],
      [PLAYLIST_EMBED, 'a playlist'], [VID, 'a YouTube id on its own'], [`Watch this tonight: https://youtu.be/${VID}`, 'a sentence with a link in it'], [EMBED_CODE, 'an embed code']]) {
      const n = (await wins('youtube-player')).length;
      await pasteOnBoard(text); await page.waitForTimeout(900);
      ok((await wins('youtube-player')).length === n, `${what}: Ctrl+V opens nothing`);
    }
    // A picture and a link on the clipboard together: the picture wins.
    const png = await drawPic(page, 90, 60, 'image/png');
    const both = await page.evaluate(async ([b64, link]) => { await navigator.clipboard.write([new ClipboardItem({ 'image/png': new Blob([Uint8Array.from(atob(b64), x => x.charCodeAt(0))], { type: 'image/png' }), 'text/plain': new Blob([link], { type: 'text/plain' }) })]); return (await navigator.clipboard.read()).map(i => i.types.join(' ')).join(', '); }, [png.toString('base64'), `https://youtu.be/${VID}`]).catch(e => 'not written: ' + e.message);
    let n = (await wins('youtube-player')).length;
    await tapBoard(); await page.keyboard.press('Control+V');
    await eventually(async () => { const w = await wins('youtube-player'); return w.length === n + 1 && !!((await ytData(page, w[w.length - 1])) || {}).picture; });
    const pw = (await wins('youtube-player')).slice(-1)[0], pd = pw ? await ytData(page, pw) : null;
    ok(/image\/png/.test(both) && /text\/plain/.test(both) && !!pd && !!pd.picture && !pd.videoId && (await wins('youtube-player')).length === n + 1,
      `with a picture and a link on the clipboard (${both}), Ctrl+V opens one Player, with the picture, not the video`);
    await closeAll('youtube-player');
    // In Notes, the paste is the note's.
    const note = await addNote(page, 'Watch: ');
    const nf = page.frame({ name: 'b21-board:' + note });
    if (await nf.isVisible('#view')) await nf.click('#view');
    await nf.focus('#t'); await nf.evaluate(() => { const t = document.getElementById('t'); t.selectionStart = t.selectionEnd = t.value.length; });
    await copyText(page, `https://youtu.be/${VID}`);
    n = (await wins('youtube-player')).length;
    await page.keyboard.press('Control+V'); await page.waitForTimeout(1200);
    ok((await wins('youtube-player')).length === n && (await noteOf(page, note)).includes(`https://youtu.be/${VID}`), `a link pasted in a Notes window goes into the note (${JSON.stringify(await noteOf(page, note))}), no Video Player`);
    // After tapping a widget that takes no paste (a Timer): the link opens a Video Player; words still do nothing.
    const timer = await addWin(page, 'timer');
    for (const [text, opens] of [['Spelling words', false], [`https://www.youtube.com/watch?v=${VID2}`, true]]) {
      await copyText(page, text);
      await page.frameLocator(`.win[data-ikey="${timer}"] iframe`).locator('body').click({ position: { x: 5, y: 5 } }).catch(() => {});
      n = (await wins('youtube-player')).length;
      await page.keyboard.press('Control+V');
      ok(opens ? await eventually(async () => (await wins('youtube-player')).length === n + 1) : (await page.waitForTimeout(1000), (await wins('youtube-player')).length === n),
        opens ? 'after tapping a Timer, Ctrl+V with a video link opens a Video Player (the widget passes it to the board)' : 'after tapping a Timer, Ctrl+V with words opens nothing');
    }
    await closeAll('youtube-player');
    // An empty Player that has the keyboard takes the link itself.
    const empty = await page.evaluate(async () => { const ik = window.__board21.openWidget('youtube-player', { fresh: true }); await new Promise(r => setTimeout(r, 900)); return ik; });
    await ytWin(page, empty).locator('body').click({ position: { x: 3, y: 3 } }).catch(() => {});
    await copyText(page, `https://vimeo.com/${V1}`);
    n = (await wins('youtube-player')).length;
    await page.keyboard.press('Control+V');
    ok(await eventually(async () => (await ytLook(page, empty)).src === VIMEO_EMBED(V1)) && (await wins('youtube-player')).length === n, 'an empty Video Player with the keyboard takes the link itself: no new window');
    await ytChoose(page, 'Remove video', empty).catch(() => {});   // (a missing item fails the check below, not the suite)
    await ytWin(page, empty).locator('body').click({ position: { x: 3, y: 3 } }).catch(() => {});
    await copyText(page, 'Spelling words');
    await page.keyboard.press('Control+V');
    ok(await eventually(async () => (await ytLook(page, empty)).err === VMSG.none), `words pasted there: it says what to copy (${(await ytLook(page, empty)).err})`);
    await closeAll('youtube-player');
    // So does an empty Player selected by a tap on its title bar.
    const bare = await page.evaluate(async () => { const ik = window.__board21.openWidget('youtube-player', { fresh: true }); await new Promise(r => setTimeout(r, 900)); return ik; });
    const bar = await page.locator(`.win[data-ikey="${bare}"] .win-title`).boundingBox();
    await tapBoard(); await copyText(page, `https://youtu.be/${VID}`);
    n = (await wins('youtube-player')).length;
    await page.mouse.click(bar.x + bar.width * 0.7, bar.y + bar.height / 2); await page.keyboard.press('Control+V');
    ok(await eventually(async () => (await ytLook(page, bare)).src === EMBED(VID)) && (await wins('youtube-player')).length === n, `an empty Player selected by its title bar takes the link itself (${(await wins('youtube-player')).length - n} new)`);
    await closeAll('youtube-player');

    // A link dropped on the board: a Video Player where it was dropped. Another link dropped there does nothing (and the
    // browser doesn't go to it).
    const dropLink = (text, x, y) => page.evaluate(([text, x, y]) => {
      const dt = new DataTransfer(); dt.setData('text/uri-list', text); dt.setData('text/plain', text);
      const at = document.elementFromPoint(x, y), o = { dataTransfer: dt, bubbles: true, cancelable: true, clientX: x, clientY: y };
      const over = new DragEvent('dragover', o); at.dispatchEvent(over);
      const drop = new DragEvent('drop', o); at.dispatchEvent(drop);
      return { over: over.defaultPrevented, took: drop.defaultPrevented };
    }, [text, x, y]);
    n = (await wins('youtube-player')).length;
    const dropped = await dropLink(`https://www.youtube.com/watch?v=${VID}`, 420, 330);
    ok(dropped.over && dropped.took && await eventually(async () => (await wins('youtube-player')).length === n + 1), `a YouTube link dropped on the board opens a Video Player (${JSON.stringify(dropped)})`);
    const dk = (await wins('youtube-player')).slice(-1)[0];
    const at = await page.evaluate(() => { const Z = window.__board21.zoom; return { x: (420 - Z.ox) / Z.s, y: (330 - Z.oy) / Z.s }; }), dm = dk ? await centre(dk) : { x: 1e9, y: 1e9 };
    ok(!!dk && await eventually(async () => (await ytLook(page, dk)).src === EMBED(VID)) && Math.hypot(dm.x - at.x, dm.y - at.y) < 60, `where it was dropped, on that video (${Math.round(dm.x)}, ${Math.round(dm.y)}; dropped at ${Math.round(at.x)}, ${Math.round(at.y)})`);
    n = (await wins('youtube-player')).length;
    // (A synthetic drop never leaves the page: what keeps a real one from going to the link is the board taking the
    // dragover and the drop.)
    const url0 = page.url(), other = await dropLink('https://www.example.com/', 900, 330); await page.waitForTimeout(900);
    ok(other.over && other.took && (await wins('youtube-player')).length === n && page.url() === url0, `another link dropped on the board opens nothing, and the board takes it, so the browser stays (${JSON.stringify(other)})`);
    const two = await dropLink(`https://www.youtube.com/watch?v=${VID}\r\nhttps://youtu.be/${VID2}`, 900, 330); await page.waitForTimeout(900);
    ok(two.over && two.took && (await wins('youtube-player')).length === n, `two links dropped at once open nothing, and the board takes them too (${JSON.stringify(two)})`);
    await closeAll('youtube-player');
    // In one of the board's text fields, a dropped link is the field's; while a dialog is open, it opens nothing.
    n = (await wins('youtube-player')).length;
    await page.evaluate(() => { window.__board21.pages.rename(); }); await page.waitForSelector('#modal.open input');
    const fb = await page.locator('#modal.open input').boundingBox(), cb = await page.locator('#modal.open .modal-card').boundingBox();
    const inField = await dropLink(`https://www.youtube.com/watch?v=${VID}`, fb.x + fb.width / 2, fb.y + fb.height / 2);
    const inDialog = await dropLink(`https://www.youtube.com/watch?v=${VID}`, cb.x + 12, cb.y + 12); await page.waitForTimeout(900);
    ok(!inField.over && !inField.took && inDialog.over && inDialog.took && (await wins('youtube-player')).length === n && await page.locator('#modal.open').count() === 1,
      `a link dropped in the Rename dialog’s box is left to the box, and one dropped elsewhere on the dialog opens nothing (${JSON.stringify({ inField, inDialog })})`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);

    // Locked: no window, and the board says it's locked, as for a picture.
    await lockBoard(page, 'widgets');
    n = (await wins('youtube-player')).length;
    await pasteOnBoard(`https://www.youtube.com/watch?v=${VID}`); await page.waitForTimeout(900);
    ok((await wins('youtube-player')).length === n && await page.locator('.toast', { hasText: 'The board is locked.' }).count() > 0, 'locked: a pasted link opens nothing, and the board says it’s locked');
    await unlockBoard(page);

    // Kiosk mode: Ctrl+V with a link works there too.
    const k = await ctx.newPage(); k.on('pageerror', e => errors.push('[kiosk] ' + e.message));
    await k.goto(BASE + '?kiosk=yes'); await boardUp(k);
    await copyText(k, `https://youtu.be/${VID}`);
    const kn = (await wins('youtube-player', k)).length;
    await k.mouse.click(30, 330); await k.keyboard.press('Control+V');
    ok(await eventually(async () => (await wins('youtube-player', k)).length === kn + 1), 'kiosk: Ctrl+V with a video link opens a Video Player');
    await k.close();
    ok(yt.hits.every(u => /^https:\/\/(www\.youtube\.com|drive\.google\.com|player\.vimeo\.com|vimeo\.com\/api\/oembed\.json)/.test(u)), `only the video sites’ players and titles were asked for (${yt.hits.length})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Player: Google Slides links (every form, published or not, the start slide, what is turned away and why, pasted on the board)', async (browser) => {
    // The link reader, from Node, as the board and the widget load it.
    const VL = require(path.join(ROOT, 'widgets', 'youtube-player', 'video-links.js'));
    const P = 'https://docs.google.com/presentation';
    // [text, deck id, published, start slide, the link in it (left out: the text itself, if it is only a link)]
    const forms = [
      [`${P}/d/${S1}/edit?usp=sharing`, S1, false, ''], [`${P}/d/${S1}/edit#slide=id.p3`, S1, false, 'id.p3'],
      [`${P}/d/${S1}/edit?slide=id.g2a3b4c5d6e_0_12`, S1, false, 'id.g2a3b4c5d6e_0_12'],
      [`${P}/d/${S1}/present`, S1, false, ''], [`${P}/d/${S1}/preview`, S1, false, ''], [`${P}/d/${S1}/view`, S1, false, ''], [`${P}/d/${S1}/copy`, S1, false, ''],
      [`${P}/d/${S1}/embed?start=false&loop=false&delayms=3000`, S1, false, ''], [`${P}/u/1/d/${S1}/edit`, S1, false, ''],
      [`https://docs.google.com/a/ccsd21.org/presentation/d/${S1}/edit`, S1, false, ''], [`docs.google.com/presentation/d/${S1}/edit`, S1, false, ''],
      [`http://docs.google.com/presentation/d/${S1}/edit`, S1, false, ''],
      [`${P}/d/e/${SP}/pub?start=false&loop=false&delayms=3000`, SP, true, ''], [`${P}/u/0/d/e/${SP}/pub`, SP, true, ''],
      [`${P}/d/e/${SP}/embed?start=true&loop=true&delayms=10000&slide=id.p5`, SP, true, 'id.p5'],
      [SLIDES_CODE, SP, true, '', `${P}/d/e/${SP}/embed?start=false&loop=false&delayms=3000`],
      [`Today’s slides: “${P}/d/${S2}/edit?usp=sharing” for the warm-up.`, S2, false, '', `${P}/d/${S2}/edit?usp=sharing`],
      [`${P}/d/${SE}/edit`, SE, false, ''], [`${P}/d/${S1}/edit#slide=<script>`, S1, false, null]
    ];
    const wrong = forms.filter(([text, id, published, slide, link]) => {
      const v = VL.readText(text).video;
      return !v || v.source !== 'slides' || v.id !== id || v.published !== published || v.start !== 0 || (slide !== null && v.slide !== slide) || (slide === null && v.slide !== '') ||
        (link !== undefined ? v.link !== link : slide !== null && v.link !== text);
    }).map(f => f[0].slice(0, 90) + ' → ' + JSON.stringify(VL.readText(f[0])));
    ok(!wrong.length, `every form of a Google Slides link is read to its deck, published or not, with its start slide (${forms.length} forms${wrong.length ? '; wrong: ' + wrong.join('; ') : ''})`);
    const refused = [
      [P, 'presentations'], [`${P}/`, 'presentations'], [`${P}/u/0/`, 'presentations'], [`${P}/u/0/?tgif=d`, 'presentations'], [`${P}/create`, 'presentations'],
      [`${P}/d/${S1.slice(0, 20)}/edit`, 'cut'], [`${P}/d/`, 'cut'], [`${P}/d/e/`, 'cut'], [`${P}/d/e`, 'cut'],
      [`${P}/d/${S1}%22%3E%3Cimg/edit`, 'none'], [`${P}/d/${S1}<script>/edit`, 'none'], [`${P}/d/${'a'.repeat(151)}/edit`, 'none'],
      [`https://docs.google.com.example.org/presentation/d/${S1}/edit`, 'none'], [`https://example.org/docs.google.com/presentation/d/${S1}/edit`, 'none'],
      [`ftp://docs.google.com/presentation/d/${S1}/edit`, 'none']
    ];
    const why = refused.filter(([t, w]) => { const r = VL.readText(t); return r.video || r.why !== w; }).map(([t, w]) => `${t.slice(0, 80)} → ${JSON.stringify(VL.readText(t))}, not ${w}`);
    ok(!why.length, `what is turned away says why: the Slides home page, a cut-off link, an id it can’t use, and another site (${refused.length} kinds${why.length ? '; wrong: ' + why.join('; ') : ''})`);
    const one = [[`${P}/d/${S1}/edit#slide=id.p3`, true], [SLIDES_CODE, false], [`See ${P}/d/${S1}/edit today`, false], [`${P}/u/0/`, false]].filter(([t, opens]) => VL.oneLink(t) !== (opens ? t : ''));
    ok(!one.length, `oneLink: a Slides link alone is one link; its embed code, a sentence with one, and the Slides home page aren’t (${one.map(([t]) => t.slice(0, 60)).join('; ')})`);

    // On the board: Ctrl+V with a Slides link opens a Player on that deck, as for a video.
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['clipboard-read', 'clipboard-write'] });
    const yt = await stubVideos(ctx);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const wins = () => page.evaluate(() => Array.from(window.__board21.state.insts.entries()).filter(([k, i]) => k.startsWith('youtube-player:') && i.open).map(([k]) => k).sort((a, b) => +a.split(':')[1] - +b.split(':')[1]));
    const pasteOnBoard = async text => { await copyText(page, text); await page.mouse.click(30, 330); await page.keyboard.press('Control+V'); };
    for (const [text, want, src, what] of [
      [`${P}/d/${S1}/edit#slide=id.p3`, { source: 'slides', videoId: S1, slide: 'id.p3' }, SLIDES_EMBED(S1, { slide: 'id.p3' }), 'a Slides link with a start slide'],
      [`${P}/d/e/${SP}/pub?start=false&loop=false&delayms=3000`, { source: 'slides', videoId: SP, published: true }, SLIDES_EMBED(SP, { published: true }), 'a published Slides link']]) {
      const n = (await wins()).length;
      await pasteOnBoard(text);
      ok(await eventually(async () => (await wins()).length === n + 1), `${what}: Ctrl+V on the board opens a Player`);
      const ik = (await wins()).slice(-1)[0];
      ok(!!ik && await eventually(async () => (await ytLook(page, ik)).src === src), `${what}: it shows that deck (${ik && (await ytLook(page, ik)).src})`);
      const d = ik ? await ytData(page, ik) : null, bb = await page.evaluate(() => window.__board21.boundsRect());
      // (It opens in the middle at a new Player's size, title bar and all, and the deck's shape, 16:9 plus the toolbar, grows down from its top.)
      const h0 = await page.evaluate(() => self.BOARD21_WIDGETS.find(w => w.id === 'youtube-player').window.height + 40);
      const m = ik ? await page.evaluate(ik => { const r = window.__board21.state.insts.get(ik).rect; return { x: r.x + r.w / 2, y: r.y + r.h / 2, top: r.y }; }, ik) : { x: 0, y: 0, top: 0 };
      ok(!!d && Object.entries(want).every(([k, v]) => d[k] === v) && d.videoUrl === text && (d.history || []).length === 1 && !('start' in d) && await page.evaluate(() => window.__board21.state.focused) === ik &&
        Math.abs(m.x - (bb.x + bb.w / 2)) < 40 && Math.abs(m.top - (bb.y + bb.h * 0.42 - h0 / 2)) < 40,
        `${what}: saved as if pasted into it, in the middle of the board, in front and selected (${JSON.stringify(d && Object.assign({}, d, { history: (d.history || []).length }))}; ${Math.round(m.x)}, ${Math.round(m.y)} in ${JSON.stringify(bb)})`);
      for (const k of await wins()) await page.evaluate(k => window.__board21.closeWin(k, { quiet: true }), k);
      await page.waitForTimeout(300);
    }
    for (const [text, what] of [[`${P}/u/0/`, 'the Slides home page'], [SLIDES_CODE, 'a Slides embed code']]) {
      const n = (await wins()).length;
      await pasteOnBoard(text); await page.waitForTimeout(900);
      ok((await wins()).length === n, `${what}: Ctrl+V opens nothing`);
    }
    await lockBoard(page, 'widgets');
    const n = (await wins()).length;
    await pasteOnBoard(`${P}/d/${S1}/edit`); await page.waitForTimeout(900);
    ok((await wins()).length === n && await page.locator('.toast', { hasText: 'The board is locked.' }).count() > 0, 'locked: a Slides link opens nothing, and the board says it’s locked');
    await unlockBoard(page);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Player: Google Slides in the window (edge to edge, 16:9 plus Google’s toolbar, on at first, no handle on its arrows, the menu and its settings, nothing reloads mid-lesson, taps and keys, History, offline, Board history)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const yt = await stubVideos(ctx);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const IK = 'youtube-player:1', P = 'https://docs.google.com/presentation', link1 = `${P}/d/${S1}/edit?usp=sharing`;
    const DEFAULTS = { lock16x9: true, toolbar: true, advance: false, loop: false, seconds: 5 };
    const decks = () => yt.loads(/^https:\/\/docs\.google\.com\/presentation\//);
    const deckOf = p => vidFrames(p).find(f => /^https:\/\/docs\.google\.com\/presentation\//.test(f.url()));
    const conf = (p = page, ik = IK) => p.evaluate(ik => { const c = window.__board21.state.conf.get(ik); return c === undefined ? null : c; }, ik);
    const rect = (ik = IK) => page.evaluate(ik => Object.assign({}, window.__board21.state.insts.get(ik).rect), ik);
    const setRect = (w, h) => page.evaluate(([ik, w, h]) => window.__board21.setRect(ik, { x: 40, y: 40, w, h: h + 40 }), [IK, w, h]);
    // The window's content as drawn (its frame's CSS size), and the slide's box in the deck's frame.
    const shape = () => ytWin(page).locator('html').evaluate(() => ({ w: innerWidth, h: innerHeight }));
    const slideBox = () => inDeck(() => window.__box());
    // The slide fills the frame's width, and its height down to Google's toolbar (or to the bottom, with none): no black
    // bars. The window's shape: a 16:9 slide plus the toolbar (isShape), or plain 16:9 (is169).
    const fills = b => !!b && Math.abs(b.w - b.iw) <= 1 && Math.abs(b.h - (b.ih - (b.bar ? SLIDES_BAR : 0))) <= 1 && b.x <= 0.5 && b.y <= 0.5;
    const is169 = s => Math.abs(s.w / s.h / (16 / 9) - 1) <= 0.01;
    const isShape = s => Math.abs(s.w / (s.h - SLIDES_BAR) / (16 / 9) - 1) <= 0.01;
    // A drag on the window's bottom-right handle, from its outer corner, outside the window.
    const cornerDrag = async (dx, dy) => { await page.evaluate(ik => window.__board21.focusWin(ik), IK); await page.waitForTimeout(250);
      const b = await page.locator(`.win[data-ikey="${IK}"] .grip.se`).boundingBox(), x = b.x + b.width - 3, y = b.y + b.height - 3;
      await page.mouse.move(x, y); await page.mouse.down();
      for (let i = 1; i <= 10; i++) { await page.mouse.move(x + dx * i / 10, y + dy * i / 10); await page.waitForTimeout(16); }
      await page.mouse.up(); await page.waitForTimeout(600); };
    // Google's ‹, slide number, ›, and ⋮ in the chosen window: each one's middle and corners (3 px in) that a board handle
    // or anything else covers (none: all of them reach the deck).
    const onArrows = async (p = page) => {
      await p.evaluate(ik => window.__board21.focusWin(ik), IK); await p.waitForTimeout(300);
      const a = await inDeck(() => window.__arrows ? window.__arrows() : null, p);
      if (!a) return { covered: ['no toolbar'] };
      const f = await p.locator(`.win[data-ikey="${IK}"] iframe`).boundingBox(), k = f.width / await ytWin(p).locator('html').evaluate(() => innerWidth);
      const pts = [];
      for (const [name, b] of Object.entries(a)) {
        for (const [fx, fy, where] of [[0.5, 0.5, 'middle'], [0, 0, 'top left'], [1, 0, 'top right'], [0, 1, 'bottom left'], [1, 1, 'bottom right']])
          pts.push([`${name} ${where}`, f.x + (b.x + 3 + (b.w - 6) * fx) * k, f.y + (b.y + 3 + (b.h - 6) * fy) * k]);
      }
      const covered = await p.evaluate(([ik, pts]) => pts.map(([n, x, y]) => { const e = document.elementFromPoint(x, y);
        return e && e === document.querySelector(`.win[data-ikey="${ik}"] iframe`) ? '' : `${n}: ${e ? (e.className || e.tagName) : 'nothing'}`; }).filter(Boolean), [IK, pts]);
      return { covered };
    };
    // The menu's checks: each row with a check, and each number, by its label (the History left out).
    const checks = () => page.evaluate(ik => Object.fromEntries(window.__board21.state.wins.get(ik).menuItems.flatMap(i => i.choices ? i.choices.map(c => [c.label, !!c.checked])
      : i.checked !== undefined && !/^history:/.test(i.id) ? [[i.label, i.checked]] : [])), IK);
    // A row of the window menu tapped, by its id (false, and the menu closed again, if there is none).
    const choose = async (id, p = page) => { await p.click(`.win[data-ikey="${IK}"] .win-label`); const b = p.locator(`#menu [data-act="widget"][data-id="${id}"]`);
      if (!await b.count()) { await p.keyboard.press('Escape'); return false; } await b.click(); await p.waitForTimeout(400); return true; };
    // Something read in the deck's frame (null: no deck).
    const inDeck = async (fn, p = page) => { const f = deckOf(p); return f ? f.evaluate(fn).catch(() => null) : null; };
    const change = async (p = page) => { if (!(await ytLook(p)).ask) await choose('remove', p); };

    // 1. The Widget Picker's tile keeps today's icon and color. (Its name, the title bar, and the box's words are the
    // first suite's.)
    await page.click('.picker-btn.left'); await page.waitForTimeout(250);
    const tile = page.locator('[data-widget="youtube-player"]');
    const t = await tile.evaluate(b => ({ icon: b.querySelector('.widget-icon').innerHTML, c: b.querySelector('.widget-icon').style.getPropertyValue('--c') }));
    ok(t.c === '#b91c1c' && t.icon === '<svg viewBox="0 0 24 24"><rect x="2.5" y="4.5" width="19" height="15" rx="3.5"></rect><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"></path></svg>',
      `the Widget Picker’s tile keeps today’s icon and red (${JSON.stringify(t)})`);
    await tile.click(); await page.waitForTimeout(1200);
    ok(await eventually(() => page.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, IK)), '(tapping it opens a window)');

    // 3. A deck: Google's frame, edge to edge, on black, nothing over it; its rules, its name, and no Referer.
    await ytShow(page, link1);
    let a = await ytLook(page);
    ok(a.player && a.frames === 1 && a.src === SLIDES_EMBED(S1), `Show puts the deck in the window: ${a.src}`);
    ok(JSON.stringify(await ytData(page)) === JSON.stringify({ source: 'slides', videoId: S1, videoUrl: link1, history: [{ source: 'slides', videoId: S1, videoUrl: link1 }] }) && await conf() === null,
      `saved as { source, videoId, videoUrl, history }, and no settings saved (${JSON.stringify(await ytData(page))}; ${JSON.stringify(await conf())})`);
    const cover = await ytWin(page).locator('html').evaluate(() => { const f = document.querySelector('#player iframe'), out = [];
      for (const fx of [0.02, 0.25, 0.5, 0.75, 0.98]) for (const fy of [0.02, 0.25, 0.5, 0.75, 0.98]) out.push(document.elementFromPoint(innerWidth * fx, innerHeight * fy) === f);
      const r = f.getBoundingClientRect(); return { all: out.every(Boolean), fills: r.left === 0 && r.top === 0 && Math.abs(r.width - innerWidth) < 1 && Math.abs(r.height - innerHeight) < 1, bg: getComputedStyle(document.getElementById('player')).backgroundColor,
        allow: f.getAttribute('allow'), fs: f.hasAttribute('allowfullscreen'), ref: f.getAttribute('referrerpolicy'), sandbox: f.hasAttribute('sandbox'), title: f.title }; });
    ok(cover.all && cover.fills && cover.bg === 'rgb(0, 0, 0)', 'the frame fills the window on black, and nothing of the widget’s is drawn over any part of it');
    ok(cover.allow.split(/;\s*/).sort().join() === 'autoplay,fullscreen' && cover.fs && cover.ref === 'no-referrer' && !cover.sandbox && cover.title === 'Google Slides presentation',
      `allow="${cover.allow}", allowfullscreen, referrerpolicy="${cover.ref}", no sandbox, named “${cover.title}”`);
    ok(await eventually(async () => await inDeck(() => window.__ref) === ''), 'the stand-in loads, and Google isn’t told where the board is (no Referer)');
    ok(!/rm=minimal/.test(a.src) && await eventually(async () => ((await slideBox()) || {}).bar === true, 3000), `the toolbar is on at first: no rm=minimal, so Google draws its bar under the slides (${a.src})`);
    let s = await shape();
    ok(isShape(s) && await eventually(async () => fills(await slideBox()), 3000), `a new window takes the shape of a 16:9 slide plus the toolbar, and the slide fills its width, with no black bars (${s.w} × ${s.h}; ${JSON.stringify(await slideBox())})`);
    let arrows = await onArrows();
    ok(!arrows.covered.length, `in the chosen window at its usual size, no handle covers Google’s ‹, slide number, ›, or ⋮ (${arrows.covered.join('; ') || 'all clear'})`);

    // 4. 16:9: a tall window takes the deck's shape; Lock 16:9 shape off lets it be 4:3; a video is never locked.
    await setRect(270, 480); await page.waitForTimeout(600);
    s = await shape();
    ok(isShape(s) && await eventually(async () => fills(await slideBox()), 3000), `a window made tall (270 × 480) takes the shape, and the slide fills it (${s.w} × ${s.h}; ${JSON.stringify(await slideBox())})`);
    await choose('lock');
    ok(JSON.stringify(await conf()) === JSON.stringify(Object.assign({}, DEFAULTS, { lock16x9: false })), `Lock 16:9 shape off is saved (${JSON.stringify(await conf())})`);
    await setRect(480, 360); await page.waitForTimeout(600); s = await shape();
    ok(Math.abs(s.w / s.h / (4 / 3) - 1) <= 0.01, `with it off, a resize to 4:3 holds (${s.w} × ${s.h})`);
    await choose('lock'); await page.waitForTimeout(400); s = await shape();
    ok(isShape(s) && JSON.stringify(await conf()) === JSON.stringify(DEFAULTS), `on again: 16:9 plus the toolbar again (${s.w} × ${s.h})`);
    // (On the Chromebook board at the default Size the window is drawn at least 354 px each way, to keep 200 on screen.)
    await change(); await setRect(270, 480); await page.waitForTimeout(600); s = await shape();
    ok(s.h === 480 && s.w < s.h, `Remove slides: the shape lock is gone, and the window stays tall (${s.w} × ${s.h})`);
    await ytShow(page, `https://youtu.be/${VID}`); await page.waitForTimeout(300); s = await shape();
    ok((await ytLook(page)).src === EMBED(VID) && s.h === 480 && s.w < s.h, `a YouTube video in a tall window stays tall (${s.w} × ${s.h})`);
    // The smallest box: Size 200% on the 1920 × 1080 panel, the window at its smallest.
    await change(); await ytShow(page, link1);
    await page.setViewportSize({ width: 1920, height: 1080 }); await page.evaluate(ik => { window.__board21.setBoardScale(2); window.__board21.setRect(ik, { x: 20, y: 20, w: 50, h: 60 }); }, IK); await page.waitForTimeout(800);
    // (Up to 3 s more for the window to settle at its new least size: under load it was once still 384 × 252.)
    await eventually(async () => { s = await shape(); return isShape(s) && s.h >= 200 && s.h <= 203; }, 3000);
    ok(isShape(s) && s.h >= 200 && s.h <= 203 && await eventually(async () => fills(await slideBox()), 3000), `the smallest window at Size 200% on 1920 × 1080: 16:9 plus the toolbar, at least 200 px tall, the slide filling it (${s.w} × ${s.h})`);
    arrows = await onArrows();
    ok(!arrows.covered.length, `there, chosen, no handle covers Google’s buttons (${arrows.covered.join('; ') || 'all clear'})`);
    await page.setViewportSize({ width: 1366, height: 768 }); await page.evaluate(ik => { window.__board21.setBoardScale(0.8); }, IK);
    // Near the board's bottom edge, where a drag snaps a window (8 px above it), the bottom handles have no room below, so
    // they sit just above the toolbar: still none on its buttons, and a finger finds the bottom handle there.
    await page.evaluate(ik => window.__board21.setRect(ik, { x: 300, y: 2000, w: 50, h: 60 }), IK); await page.waitForTimeout(600);
    await page.evaluate(ik => { const B = window.__board21, d = B.state.wins.get(ik).disp, v = B.boundsRect(); B.setRect(ik, { x: 300, y: v.y + v.h - 8 - d.h, w: d.w, h: d.h }); }, IK); await page.waitForTimeout(600);
    arrows = await onArrows();
    const low = await page.evaluate(([ik, bar]) => { const w = document.querySelector(`.win[data-ikey="${ik}"]`), f = w.querySelector('iframe'), r = f.getBoundingClientRect(), k = r.width / f.contentWindow.innerWidth;
      const e = document.elementFromPoint(r.left + r.width / 2, r.bottom - bar * k - 3); return { atB: w.classList.contains('at-b'), above: e ? e.className || e.tagName : 'nothing' }; }, [IK, SLIDES_BAR]);
    ok(!low.atB && low.above === 'grip s' && !arrows.covered.length, `8 px above the board’s bottom edge, chosen: no handle covers Google’s buttons, and the bottom handle sits just above the toolbar (${low.atB ? 'at the edge; ' : ''}just above: ${low.above}; ${arrows.covered.join('; ') || 'all clear'})`);
    await setRect(480, 270); await page.waitForTimeout(600);

    // 4b. A drag on a corner keeps the shape; so does a reload.
    const w0 = (await shape()).w;
    await cornerDrag(90, 30); s = await shape();
    ok(s.w > w0 && isShape(s) && await eventually(async () => fills(await slideBox()), 3000), `a drag on a corner: 16:9 plus the toolbar, the slide filling it (${w0} wide, then ${s.w} × ${s.h})`);
    await page.reload(); await boardUp(page);
    await eventually(async () => fills(await slideBox()), 4000); s = await shape();
    ok(isShape(s) && fills(await slideBox()), `after a reload, the same shape (${s.w} × ${s.h})`);

    // 5. The menu, with a deck and a video in the History; with the video; in kiosk mode.
    let menu = `Open in Google Slides | — | Remove slides | Refresh slides | — | Lock 16:9 shape | Show slide toolbar | — | Auto-advance | Loop slides | Seconds per slide | Seconds per slide | — | History | ${SLIDES_LABEL(S1)} | ${YT_LABEL[VID]}`;
    ok(await eventually(async () => await ytMenu(page) === menu, 3000), `with a deck, the menu has its rows, then the History (${await ytMenu(page)})`);
    ok(JSON.stringify(await checks()) === JSON.stringify({ 'Lock 16:9 shape': true, 'Show slide toolbar': true, 'Auto-advance': false, 'Loop slides': false, 3: false, 5: true, 10: false, 15: false }),
      `checked: Lock 16:9 shape, Show slide toolbar, and 5 (${JSON.stringify(await checks())})`);
    ok(await ytPick(page, YT_LABEL[VID]) && await ytMenu(page) === `Show captions | — | Open in YouTube | — | Remove video | — | History | ${YT_LABEL[VID]} | ${SLIDES_LABEL(S1)}`, `with a video, today’s menu (${await ytMenu(page)})`);
    ok(await ytPick(page, SLIDES_LABEL(S1)) && (await ytLook(page)).src === SLIDES_EMBED(S1), 'the deck again, from the History');
    const k = await ctx.newPage(); k.on('pageerror', e => errors.push('[kiosk] ' + e.message));
    await k.goto(BASE + '?kiosk=yes'); await boardUp(k);
    ok(await eventually(async () => (await ytLook(k)).src === SLIDES_EMBED(S1)) && await eventually(async () => await ytMenu(k) === menu.replace('Open in Google Slides | — | ', '')), `kiosk mode leaves out Open in Google Slides and its line (${await ytMenu(k)})`);
    await k.close();

    // 6. Settings: each one is saved and gives its address; a reload keeps them; another tab shows them at once.
    let o = {};
    // (Turned off, the toolbar's setting is saved with toolbarChosen: a config saved before it reads as on.)
    for (const [id, more] of [['toolbar', { toolbar: false, toolbarChosen: true }], ['advance', { advance: true }], ['loop', { loop: true }], ['seconds:10', { seconds: 10 }]]) {
      Object.assign(o, more);
      await choose(id);
      const c = await conf(), src = (await ytLook(page)).src;
      ok(JSON.stringify(c) === JSON.stringify(Object.assign({}, DEFAULTS, o)) && src === SLIDES_EMBED(S1, o), `${id}: saved, and the frame’s address follows (${JSON.stringify(c)}; ${src})`);
      if (id === 'toolbar') {
        ok(await eventually(async () => { const b = await slideBox(); return !!b && !b.bar && fills(b) && is169(await shape()); }, 3000), `Show slide toolbar off: rm=minimal, no bar, and the window plain 16:9, the slide filling it (${JSON.stringify(await shape())})`);
        await cornerDrag(-60, -20); s = await shape();
        ok(is169(s) && await eventually(async () => fills(await slideBox()), 3000), `with it off, a drag on a corner keeps plain 16:9 (${s.w} × ${s.h})`);
      }
    }
    await page.reload(); await boardUp(page);
    ok(await eventually(async () => (await ytLook(page)).src === SLIDES_EMBED(S1, o)) && JSON.stringify(await conf()) === JSON.stringify(Object.assign({}, DEFAULTS, o)), `a reload keeps them, the toolbar off too (${(await ytLook(page)).src})`);
    s = await shape();
    ok(is169(s) && await eventually(async () => fills(await slideBox()), 3000), `and plain 16:9 (${s.w} × ${s.h})`);
    const B = await ctx.newPage(); B.on('pageerror', e => errors.push('[B] ' + e.message));
    await B.goto(BASE); await boardUp(B);
    ok(await eventually(async () => (await ytLook(B)).src === SLIDES_EMBED(S1, o)), 'a second tab shows them');
    for (const [id, back] of [['toolbar', { toolbar: true }], ['advance', { advance: false }], ['loop', { loop: false }], ['seconds:5', { seconds: 5 }]]) {
      Object.assign(o, back);
      await choose(id);
      ok(await eventually(async () => (await ytLook(B)).src === SLIDES_EMBED(S1, o), 3000), `${id} changed here: the other tab shows it at once (${(await ytLook(B)).src})`);
    }
    // A config saved before this release reads with the toolbar on: its toolbar false may be only the old default, kept
    // when another setting changed.
    const saveConf = async (p, v) => { await p.evaluate(([ik, v]) => { const B = window.__board21; return B.writer.put(`conf:${B.state.boardId}:${ik}`, 'conf', v); }, [IK, v]); await p.waitForTimeout(1000); };
    await saveConf(B, { lock16x9: true, toolbar: false, advance: true, loop: false, seconds: 5 });
    ok(await eventually(async () => (await ytLook(page)).src === SLIDES_EMBED(S1, { advance: true }), 3000) && (await checks())['Show slide toolbar'] === true,
      `a config saved before this release, toolbar false and no toolbarChosen: the toolbar shows, and its row is checked (${(await ytLook(page)).src})`);
    await saveConf(B, Object.assign({}, DEFAULTS, o));
    await eventually(async () => (await ytLook(page)).src === SLIDES_EMBED(S1), 3000);

    // 8. Taps and keys go to the slides, and the window never moves from inside.
    await page.bringToFront();
    const r0 = await rect(), fb = await page.locator(`.win[data-ikey="${IK}"] iframe`).boundingBox(), mid = { x: fb.x + fb.width / 2, y: fb.y + fb.height / 2 };
    await eventually(async () => await inDeck(() => typeof window.__box === 'function'));
    await page.mouse.click(mid.x, mid.y); await page.waitForTimeout(300);
    let st = await inDeck(() => ({ clicks: window.__clicks, slide: window.__slide, keys: window.__keys })) || {};
    ok(st.clicks === 1 && st.slide === 2 && JSON.stringify(await rect()) === JSON.stringify(r0), `a click on the deck reaches the slides (Slide ${st.slide}), and the window doesn’t move`);
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200);
    st = await inDeck(() => ({ slide: window.__slide, keys: window.__keys })) || {};
    ok(st.keys === 1 && st.slide === 3, `then ArrowRight reaches them too (Slide ${st.slide})`);
    await page.mouse.move(mid.x, mid.y); await page.mouse.down(); await page.mouse.move(mid.x + 120, mid.y + 70, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(300);
    ok(JSON.stringify(await rect()) === JSON.stringify(r0), `a drag that starts on the deck doesn’t move the window (${JSON.stringify(await rect())})`);

    // 7. Nothing reloads the deck mid-lesson: not one more request for it, the same frame, the same slide.
    const s0 = await inDeck(() => window.__slide), h0 = decks();
    await ytWin(page).locator('#player iframe').evaluate(f => { f.__mark = 1; }).catch(() => {});
    const reloaded = [];
    const still = async what => { await page.waitForTimeout(500);
      const same = s0 !== null && decks() === h0 && await ytWin(page).locator('#player iframe').evaluate(f => f.__mark === 1).catch(() => false) && await inDeck(() => window.__slide) === s0;
      if (!same) reloaded.push(what); };
    await setRect(640, 360); await still('a resize');
    await page.evaluate(ik => window.__board21.setMaximized(ik, true), IK); await page.waitForTimeout(400); await page.evaluate(ik => window.__board21.setMaximized(ik, false), IK); await still('filling the board and back');
    await lockBoard(page, 'all'); await still('Lock everything'); await unlockBoard(page); await still('unlocking');
    await choose('lock'); await still('Lock 16:9 shape off'); await choose('lock'); await still('Lock 16:9 shape on');
    const d0 = await ytData(page);
    await saveData(B, IK, d0); await still('the same deck saved again by another tab');
    await saveData(B, IK, Object.assign({}, d0, { history: d0.history.map(e => e.source === 'youtube' ? Object.assign({}, e, { title: 'Our class video' }) : e) })); await still('a History title arriving for the video');
    ok(await eventually(async () => (await ytHistory(page)).includes('Our class video'), 3000), '(that title shows in the History)');
    await choose('lock', B); await still('Lock 16:9 shape off in another tab');
    ok(await eventually(async () => (await conf()).lock16x9 === false, 3000), '(that reached this tab)');
    await choose('lock', B); await still('Lock 16:9 shape on in another tab');
    ok(!reloaded.length, `none of these loads the deck again or changes the slide${reloaded.length ? ': not ' + reloaded.join(', ') : ''}`);
    await choose('refresh');
    ok(await eventually(async () => decks() === h0 + 1 && (await ytLook(page)).src === SLIDES_EMBED(S1) && await inDeck(() => window.__slide === 1 && window.__clicks === 0) === true, 3000),
      `Refresh slides loads it once more, at the same address, back at Slide 1 (${decks() - h0} more)`);
    await B.close();

    // 9. Open in Google Slides: a new tab, with no opener; a published deck opens its /pub address.
    for (const [text, want] of [[`${P}/d/${S1}/edit#slide=id.p3`, SLIDES_OPEN(S1, { slide: 'id.p3' })], [`${P}/d/e/${SP}/pub`, SLIDES_OPEN(SP, { published: true })]]) {
      await change(); await ytShow(page, text);
      const [tab] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null), choose('open')]);
      ok(!!tab && tab.url() === want && await tab.evaluate(() => window.opener === null), `Open in Google Slides opens ${want} in a new tab the board can’t reach (${tab && tab.url()})`);
      if (tab) await tab.close();
    }

    // 10. History: one entry per deck, whatever its slide; tapping one; never asked for a title.
    await page.click(`.win[data-ikey="${IK}"] .win-label`); await page.click('#menu [data-act="reset"]'); await page.click('#menu [data-act="reset-yes"]');
    ok(await eventually(async () => (await ytLook(page)).ask && await ytData(page) === null && await conf() === null), 'Reset: no deck, no History, no settings');
    for (const text of [`https://youtu.be/${VID}`, `${P}/d/${S1}/edit`, `${P}/d/${S2}/edit`, `${P}/d/${S1}/edit#slide=id.p5`]) { await change(); await ytShow(page, text); }
    let d = await ytData(page);
    ok(await eventually(async () => JSON.stringify(await ytHistory(page)) === JSON.stringify(['✓ ' + SLIDES_LABEL(S1), SLIDES_LABEL(S2), YT_LABEL[VID]]), 3000) &&
      d.history[0].slide === 'id.p5' && d.history[0].videoUrl === `${P}/d/${S1}/edit#slide=id.p5` && d.slide === 'id.p5',
      `a deck shown again from another slide is listed once, at the top, with that slide (${JSON.stringify(await ytHistory(page))})`);
    ok(await ytPick(page, SLIDES_LABEL(S2)) && await eventually(async () => (await ytLook(page)).src === SLIDES_EMBED(S2)), `tapping another deck shows it (${(await ytLook(page)).src})`);
    ok(!yt.asked.some(x => x.id === S1 || x.id === S2) && yt.hits.filter(u => /docs\.google\.com/.test(u)).every(u => /^https:\/\/docs\.google\.com\/presentation\/d\/(e\/)?[\w-]+\/(embed\?|edit|pub)/.test(u)),
      'nothing is asked about a deck: Google gets only the slides');

    // 11. Filling the board, the corner clock on: the frame ends above ▦ and the clock.
    await setCornerClock(page, 'on');
    await page.evaluate(ik => window.__board21.setMaximized(ik, true), IK); await page.waitForTimeout(800);
    const clear = await (async () => {
      const top = await page.evaluate(ik => { const vis = e => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return !e.hidden && s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0; };
        const r = document.querySelector(`.win[data-ikey="${ik}"] iframe`).getBoundingClientRect();
        return { x: r.left, y: r.top, w: r.width, h: r.height, marks: Array.from(document.querySelectorAll('.picker-btn, .corner-clock')).filter(vis).map(e => { const b = e.getBoundingClientRect(); return { name: e.className, x: b.left, y: b.top, w: b.width, h: b.height }; }) }; }, IK);
      const f = await ytWin(page).locator('html').evaluate(() => { const r = document.querySelector('#player iframe').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, iw: innerWidth, ih: innerHeight }; });
      const sx = top.w / f.iw, sy = top.h / f.ih, fr = { x: top.x + f.x * sx, y: top.y + f.y * sy, w: f.w * sx, h: f.h * sy };
      return { hit: top.marks.filter(c => Math.min(c.x + c.w, fr.x + fr.w) - Math.max(c.x, fr.x) > 0.5 && Math.min(c.y + c.h, fr.y + fr.h) - Math.max(c.y, fr.y) > 0.5).map(c => c.name), marks: top.marks.length };
    })();
    ok(clear.marks >= 3 && !clear.hit.length, `in a window that fills the board, ▦ and the clock never cover the slides (${clear.hit.join(', ') || clear.marks + ' marks clear'})`);
    await page.evaluate(ik => window.__board21.setMaximized(ik, false), IK); await page.waitForTimeout(400);

    // 13. Offline: the slides' own line; back online, the deck again.
    await ytPick(page, SLIDES_LABEL(S1));
    await eventually(async () => (await ytLook(page)).src === SLIDES_EMBED(S1, { slide: 'id.p5' }) && await inDeck(() => window.__slide) === 1, 3000);
    const h1 = decks();
    await ctx.setOffline(true); await page.waitForTimeout(500);
    a = await ytLook(page);
    ok(a.offline && a.frames === 0 && a.text === 'You’re offline. The slides come back when you’re online.', `offline: “${a.text}”`);
    await ctx.setOffline(false);
    ok(await eventually(async () => (await ytLook(page)).src === SLIDES_EMBED(S1, { slide: 'id.p5' }) && decks() === h1 + 1), `online again: the deck, loaded once more (${decks() - h1})`);

    // 14. Saved content checked, by a deck's own rules.
    const send = x => page.evaluate(([ik, x]) => window.__board21.state.wins.get(ik).post('data', { data: x, reason: 'remote' }), [IK, x]);
    const good = { source: 'slides', videoId: S2, videoUrl: `${P}/d/${S2}/edit` };
    const wrongly = [];
    for (const [x, want, what] of [
      [{ source: 'slides', videoId: S1.slice(0, 20), videoUrl: '' }, null, 'an id too short'], [{ source: 'slides', videoId: S1 + '<', videoUrl: '' }, null, 'an id with <'],
      [{ source: 'slides', videoId: S1, published: 'yes', videoUrl: '' }, null, 'a published of “yes”'], [{ source: 'slides', videoId: S1, slide: '<b>', videoUrl: '' }, SLIDES_EMBED(S1), 'a slide of <b>'],
      [{ source: 'slides', videoId: S1 }, null, 'no link'], [{ source: 'slides', videoId: SP, published: true, slide: 'id.p2', videoUrl: '' }, SLIDES_EMBED(SP, { published: true, slide: 'id.p2' }), 'a published deck from a slide']]) {
      await send(good); await page.waitForTimeout(250);
      await send(x); await page.waitForTimeout(300);
      const l = await ytLook(page);
      if (want ? l.src !== want : !(l.ask && l.frames === 0)) wrongly.push(`${what}: ${l.ask ? 'the box' : l.src}`);
    }
    ok(!wrongly.length, `saved content is checked: a damaged deck shows the box, a damaged slide is dropped (${wrongly.join('; ') || '6 kinds'})`);

    // 15. Board history: a title a crafted History has, and no line for a damaged deck. (Its plain "Google Slides" is
    // the board suite's.)
    const lines = await page.evaluate(list => list.map(x => window.__board21.history.lines['youtube-player'](x)), [
      Object.assign({}, good, { history: [Object.assign({}, good, { title: 'Water cycle' })] }), { source: 'slides', videoId: 'short', videoUrl: '' }]);
    ok(JSON.stringify(lines) === JSON.stringify(['Water cycle', '']), `Board history’s line for a deck: its title, and none for a damaged one (${JSON.stringify(lines)})`);

    // 16. Export and import keep the deck, its slide, and the settings.
    await change(); await ytShow(page, `${P}/d/${S1}/edit#slide=id.p3`); await choose('loop'); await choose('seconds:15');
    const full = await page.evaluate(() => window.__board21.buildExport('full')), tpl = await page.evaluate(() => window.__board21.buildExport('template'));
    const fi = full.instances.find(i => i.widgetId === 'youtube-player'), ti = tpl.instances.find(i => i.widgetId === 'youtube-player'), wantConf = Object.assign({}, DEFAULTS, { loop: true, seconds: 15 });
    ok(fi && fi.data.source === 'slides' && fi.data.videoId === S1 && fi.data.slide === 'id.p3' && JSON.stringify(fi.config) === JSON.stringify(wantConf) && ti && ti.data === null && JSON.stringify(ti.config) === JSON.stringify(wantConf),
      `a full export has the deck, its slide, and the settings; a blank template keeps the settings (${JSON.stringify(fi && fi.config)}; ${JSON.stringify(ti && ti.config)})`);
    const ctx2 = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await stubVideos(ctx2);
    const p2 = await ctx2.newPage(); p2.on('pageerror', e => errors.push('[2] ' + e.message));
    await p2.goto(BASE); await boardUp(p2);
    await p2.evaluate(f => window.__board21.applyImport(f, 'replace'), full);
    ok(await eventually(async () => (await ytLook(p2)).src === SLIDES_EMBED(S1, { slide: 'id.p3', loop: true, seconds: 15 })), `importing it shows the same deck, slide, and settings (${(await ytLook(p2)).src})`);
    await ctx2.close();

    // 10, again: two decks whose codes end the same are told apart, by more of their ends.
    const S3 = S1.slice(0, -7) + 'Z' + S1.slice(-6);
    await change(); await ytShow(page, `${P}/d/${S3}/edit`);
    const twins = ['✓ Google Slides ' + S3.slice(-12), 'Google Slides ' + S1.slice(-12)];
    ok(await eventually(async () => JSON.stringify((await ytHistory(page)).slice(0, 2)) === JSON.stringify(twins), 3000),
      `two decks whose codes end the same are told apart in the History (${JSON.stringify((await ytHistory(page)).slice(0, 2))})`);

    // 17. In Українська the frame is named in Ukrainian, and the menu stays English.
    const enMenu = await ytMenu(page);
    ok(await setLanguage(page, IK, 'uk'), 'the Player switches to Українська from its menu');
    const name = wordsOf('youtube-player', 'uk').t('slidesFrame');
    ok(name !== 'Google Slides presentation' && await eventually(async () => await ytWin(page).locator('html').evaluate(() => (document.querySelector('#player iframe') || {}).title) === name) && await eventually(async () => await ytMenu(page) === enMenu),
      `Українська: the slides are named “${name}”, and the menu stays English (${await ytMenu(page)})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Player: Board Sync with Google Slides (a deck on one device and a video on the other: the later one wins; a setting reaches the other device; Lock 16:9 there doesn’t restart it)', async (browser) => {
    const errors = [];
    const A = await syncDev(browser, 'the laptop', errors), B = await syncDev(browser, 'the smartboard', errors);
    await stubVideos(A.c); const yb = await stubVideos(B.c);
    const P = 'https://docs.google.com/presentation';
    const ik = await addWin(A.p, 'youtube-player');
    await ytShow(A.p, `https://youtu.be/${VID}`, ik);
    await linkFolder(A.p); await deliver(A.p, B.p); await linkFolder(B.p); await exchange(A, B);
    const ikB = await ikOf(B.p, await A.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik));
    ok(!!ikB && await eventually(async () => (await ytLook(B.p, ikB)).src === EMBED(VID)), 'the smartboard shows the laptop’s video');
    const k = d => d === A ? ik : ikB;
    const choose = async (d, id) => { await d.p.click(`.win[data-ikey="${k(d)}"] .win-label`); const b = d.p.locator(`#menu [data-act="widget"][data-id="${id}"]`);
      if (!await b.count()) { await d.p.keyboard.press('Escape'); return false; } await b.click(); await d.p.waitForTimeout(400); return true; };
    const pick = async (d, link) => { if (!(await ytLook(d.p, k(d))).ask) await choose(d, 'remove'); await ytShow(d.p, link, k(d)); };
    const look = async d => { const l = await ytLook(d.p, k(d)), data = await ytData(d.p, k(d));
      return { src: l.src, source: data && data.source, video: data && data.videoId, top: ((await ytHistory(d.p, k(d))) || [])[0], wins: (await winList(d.p)).filter(x => x.widgetId === 'youtube-player').length }; };
    // 1. A deck and a video picked on the two devices before they sync: the later one wins, with its History.
    for (const [first, firstLink, then, thenLink, label, want] of [
      [A, `${P}/d/${S1}/edit`, B, `https://youtu.be/${VID2}`, 'a deck on the laptop, then a video on the smartboard', { src: EMBED(VID2), source: 'youtube', video: VID2, top: '✓ ' + YT_LABEL[VID2] }],
      [A, `https://youtu.be/${VID}`, B, `${P}/d/${S1}/edit`, 'a video on the laptop, then a deck on the smartboard', { src: SLIDES_EMBED(S1), source: 'slides', video: S1, top: '✓ ' + SLIDES_LABEL(S1) }]]) {
      await pick(first, firstLink); await syncNow(first.p); await first.p.waitForTimeout(1500);
      await pick(then, thenLink); await then.p.waitForTimeout(300); await syncNow(then.p);
      await exchange(A, B); await A.p.waitForTimeout(800);
      const good = x => x.wins === 1 && x.src === want.src && x.source === want.source && x.video === want.video && x.top === want.top;
      let a, b;
      await eventually(async () => { a = await look(A); b = await look(B); return good(a) && good(b); }, 4000);
      ok(good(a) && good(b), `${label} (later): that one on both, with its History, and no copy (laptop ${JSON.stringify(a)}; smartboard ${JSON.stringify(b)})`);
    }
    // 2. Auto-advance on the laptop reaches the smartboard's frame.
    await choose(A, 'advance'); await syncNow(A.p); await exchange(A, B);
    ok(await eventually(async () => (await ytLook(B.p, ikB)).src === SLIDES_EMBED(S1, { advance: true }), 4000), `Auto-advance on the laptop: the smartboard’s frame gets start=true (${(await ytLook(B.p, ikB)).src})`);
    // 3. Lock 16:9 shape off on the laptop: the smartboard has it, and its deck isn't loaded again.
    await B.p.waitForTimeout(500);
    const hits = yb.loads(/^https:\/\/docs\.google\.com\/presentation\//);
    await ytWin(B.p, ikB).locator('#player iframe').evaluate(f => { f.__mark = 1; }).catch(() => {});
    await choose(A, 'lock'); await syncNow(A.p); await exchange(A, B);
    ok(await eventually(async () => ((await B.p.evaluate(ik => window.__board21.state.conf.get(ik), ikB)) || {}).lock16x9 === false, 4000), 'Lock 16:9 shape off on the laptop reaches the smartboard’s settings');
    await B.p.waitForTimeout(800);
    ok(yb.loads(/^https:\/\/docs\.google\.com\/presentation\//) === hits && await ytWin(B.p, ikB).locator('#player iframe').evaluate(f => f.__mark === 1).catch(() => false),
      `and the smartboard’s deck isn’t loaded again (${yb.loads(/^https:\/\/docs\.google\.com\/presentation\//) - hits} more)`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await A.c.close(); await B.c.close();
  }],
  ['Player: Google Docs, Sheets, Drawings, and Forms links (each form of link, published ones, a second account’s /u/1/, the frame each gets with no pop-ups and Slides’ frame as before, the window’s color around them, 720 × 540 for any Drive file, Text size, Refresh file, Open in, Remove file, names in History and Board history, short links, folders, and a Form’s editing link, a Doc pasted on the board)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1408, height: 860 } });
    const yt = await stubVideos(ctx), page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const FORM = '1FAIpQLSe1DMaYGBXDDk9PPZdcSWMuplI2WKM2vAMcC6m6_ExDpHG4DQ', SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-storage-access-by-user-activation';
    const frameOf = ik => ytWin(page, ik).locator('#player iframe').evaluate(f => ({ src: f.src, sandbox: f.getAttribute('sandbox'), title: f.title, doc: document.getElementById('player').classList.contains('doc') })).catch(() => null);
    const line = d => page.evaluate(d => window.__board21.history.lines['youtube-player'](d), d);
    // Any Drive file, in a new window: 720 × 540, as a Doc, since it may be one. (A video there is dragged to its shape.)
    let ik = await addWin(page, 'youtube-player');
    await ytShow(page, `https://drive.google.com/file/d/${D2}/view?usp=sharing`, ik);
    let c = await contentOf(page, ik), fr = await frameOf(ik);
    ok(c.w === 720 && c.h === 540 && !!fr && fr.src === DRIVE_EMBED(D2) && fr.sandbox === SANDBOX && !fr.doc && fr.title === 'Google Drive file', `a Drive link opens at 720 × 540, in Drive’s preview with no pop-ups, on black, as it may be a video (${c.w} × ${c.h}, ${JSON.stringify(fr)})`);
    ok((await ytMenu(page, ik)).startsWith('Open in Google Drive | — | Remove file | Refresh file | — | Text size | 100% | 150% | 200%') && await line(await ytData(page, ik)) === 'Google Drive file', `its menu, and its Board history line “Google Drive file” (${await ytMenu(page, ik)})`);
    await ytChoose(page, 'Remove file', ik);
    ok(await eventually(async () => (await ytLook(page, ik)).ask) && !(await ytData(page, ik)).videoId, 'Remove file: the empty Player');
    // [the link, the frame's address, its site, what it is]
    const LINKS = [
      [`https://docs.google.com/document/d/${D1}/edit?usp=sharing`, DRIVE_EMBED(D1), 'Google Docs', 'a Doc'],
      [`https://docs.google.com/document/u/1/d/${D1}/edit`, DRIVE_EMBED(D1), 'Google Docs', 'a Doc from a second account (/u/1/)'],
      [`https://docs.google.com/document/d/${D1}/edit?resourcekey=${RK}`, DRIVE_EMBED(D1, RK), 'Google Docs', 'a Doc with its resource key'],
      [`https://docs.google.com/spreadsheets/d/${D1}/edit#gid=0`, DRIVE_EMBED(D1), 'Google Sheets', 'a Sheet'],
      [`https://docs.google.com/drawings/d/${D1}/edit`, DRIVE_EMBED(D1), 'Google Drawings', 'a Drawing'],
      [`https://docs.google.com/document/d/e/${SP}/pub`, `https://docs.google.com/document/d/e/${SP}/pub?embedded=true`, 'Google Docs', 'a published Doc'],
      [`https://docs.google.com/spreadsheets/d/e/${SP}/pubhtml`, `https://docs.google.com/spreadsheets/d/e/${SP}/pubhtml?widget=true&headers=false`, 'Google Sheets', 'a published Sheet'],
      [`https://docs.google.com/forms/d/e/${FORM}/viewform?usp=sf_link`, `https://docs.google.com/forms/d/e/${FORM}/viewform?embedded=true`, 'Google Forms', 'a Form']
    ];
    for (const [link, src, site, what] of LINKS) {
      await ytShow(page, link, ik);
      fr = await frameOf(ik); c = await contentOf(page, ik);
      const menu = await ytMenu(page, ik), d = await ytData(page, ik);
      ok(!!fr && fr.src === src && fr.sandbox === SANDBOX && fr.doc && fr.title === `${site} file` && c.w === 720 && c.h === 540 && menu.startsWith(`Open in ${site} | — | Remove file | Refresh file`) && await line(d) === site,
        `${what}: shown at 720 × 540 on the window’s own color, with no pop-ups, “Open in ${site}”, and “${site}” in Board history (${JSON.stringify(fr)}, ${c.w} × ${c.h})`);
      await ytChoose(page, 'Remove file', ik); await eventually(async () => (await ytLook(page, ik)).ask);
    }
    const hist = await ytHistory(page, ik), ends = id => id.slice(-6);
    ok(JSON.stringify(hist) === JSON.stringify([`Google Forms ${ends(FORM)}`, `Google Sheets ${ends(SP)}`, `Google Drawings ${ends(D1)}`, `Google Docs ${ends(D1)}`, `Google Drive ${ends(D2)}`]),
      `History names each by its site and the end of its id (${JSON.stringify(hist)})`);
    // Slides keep today's frame, with no sandbox, so links in slides still open.
    await ytShow(page, `https://docs.google.com/presentation/d/${S1}/edit`, ik);
    fr = await frameOf(ik);
    ok(!!fr && fr.sandbox === null && /\/presentation\/d\//.test(fr.src), `Slides keep their frame, with no sandbox (${JSON.stringify(fr)})`);
    await ytChoose(page, 'Remove slides', ik); await eventually(async () => (await ytLook(page, ik)).ask);
    // Text size: the Sheet laid out at the window's size over 1.5, then enlarged. Refresh file loads it again.
    await ytShow(page, `https://docs.google.com/spreadsheets/d/${D1}/edit`, ik);
    await ytChoose(page, '150%', ik);
    const closed = !await page.locator('#menu.open').count();
    const big = await ytWin(page, ik).locator('#player iframe').evaluate(f => { const r = f.getBoundingClientRect(); return { t: getComputedStyle(f).transform, w: f.offsetWidth, sw: r.width, iw: innerWidth }; });
    ok(closed && /^matrix\(1\.5, 0, 0, 1\.5/.test(big.t) && Math.abs(big.w * 1.5 - big.iw) < 2 && Math.abs(big.sw - big.iw) < 2 && ((await picConf(page, ik)) || {}).textSize === 150 && /✓ 150%/.test(await picMenu(page, ik)),
      `Text size 150%: laid out at two-thirds of the window and enlarged to fill it, saved, and the menu closes (${JSON.stringify(big)})`);
    const loads = yt.loads(/docs\.google\.com|drive\.google\.com/);
    await ytChoose(page, 'Refresh file', ik);
    ok(await eventually(async () => yt.loads(/docs\.google\.com|drive\.google\.com/) > loads) && /^matrix\(1\.5/.test(await ytWin(page, ik).locator('#player iframe').evaluate(f => getComputedStyle(f).transform)), 'Refresh file loads it again, at the same Text size');
    await ytChoose(page, '100%', ik);
    ok(await ytWin(page, ik).locator('#player iframe').evaluate(f => getComputedStyle(f).transform) === 'none', '100%: as Google lays it out');
    await ytChoose(page, 'Remove file', ik); await eventually(async () => (await ytLook(page, ik)).ask);
    // What the Player says to a short link, a folder, and a Form's editing link.
    const said = [];
    for (const t of ['https://forms.gle/AbCdEf123456', `https://drive.google.com/drive/folders/${D1}`, `https://docs.google.com/forms/d/${D1}/edit`]) { await ytShow(page, t, ik); said.push((await ytLook(page, ik)).err); }
    ok(JSON.stringify(said) === JSON.stringify(['That’s a short link. Open it, then copy the full link.', 'That’s a folder. Copy a link to one file.', 'That’s the form’s editing link. Copy its link from Send.']), `short links, folders, and a Form’s editing link say what to copy (${said.join(' | ')})`);
    // A Doc's link pasted on the board opens a Player.
    const n = (await picWins(page)).length;
    await page.mouse.click(700, 820);
    await sendFiles(page, page, 'paste', [], { text: `https://docs.google.com/document/d/${D1}/edit` });
    ok(await eventually(async () => (await picWins(page)).length === n + 1) && await eventually(async () => { const d = await ytData(page, (await picWins(page)).pop().ik); return !!d && d.source === 'drive' && d.kind === 'doc'; }), 'a Doc’s link pasted on the board opens a Player with it');
    ok(!yt.hits.some(u => !/^https:\/\/(docs|drive)\.google\.com\//.test(u) && !/youtube|vimeo/.test(u)), 'nothing else was asked for');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Player: Google link files (.gdoc, .gsheet, .gslides, .gdraw, and .gform from Drive for desktop: with an id, with a link only, with // lines, empty, too big, slow, and a kind it can’t show; dropped and pasted on the window and the board; Select file… takes them off ChromeOS only; the owner’s email goes nowhere)', async (browser) => {
    const EMAIL = 'owner@example.com', ctx = await browser.newContext({ viewport: { width: 1408, height: 860 } });
    await stubVideos(ctx);
    const page = await ctx.newPage(), errors = [], said = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('console', m => said.push(m.text()));
    await page.goto(BASE); await boardUp(page);
    const file = (name, o, raw) => picFile(name, Buffer.from(raw !== undefined ? raw : JSON.stringify(Object.assign({ '': 'WARNING! DO NOT EDIT THIS FILE! ANY CHANGES MADE WILL BE LOST!', email: EMAIL }, o))));
    const err = async ik => { await eventually(async () => !!(await ytLook(page, ik)).err, 8000); const e = (await ytLook(page, ik)).err; await ytWin(page, ik).locator('html').evaluate(() => { document.getElementById('err').hidden = true; }); return e; };
    const ik = await addWin(page, 'youtube-player');
    // [the file, what it opens as: source and kind, or the message]
    const CASES = [
      [file('Lesson plan.gdoc', { doc_id: D1, resource_key: RK }), 'drive doc', 'a .gdoc with its id and resource key'],
      [file('Grades.gsheet', { url: `https://docs.google.com/spreadsheets/d/${D1}/edit?usp=drive_fs` }), 'drive sheet', 'a .gsheet with only its link'],
      [file('Fractions.gslides', null, `// written by Drive for desktop\n{"doc_id": "${S1}", "email": "${EMAIL}"}\n`), 'slides', 'a .gslides with // lines'],
      [file('Map.gdraw', { doc_id: D1 }), 'drive drawing', 'a .gdraw'],
      [file('Exit ticket.gform', { doc_id: D1 }), 'That’s the form’s editing link. Copy its link from Send.', 'a .gform, which names its editing link'],
      [file('Empty.gdoc', null, ''), 'Can’t open that Google file. Paste its link instead.', 'an empty .gdoc'],
      [file('Huge.gdoc', { doc_id: D1, pad: 'x'.repeat(5000) }), 'Can’t open that Google file. Paste its link instead.', 'one over 4,096 bytes'],
      [file('Our site.gsite', { doc_id: D1 }), 'Can’t show that Google file. Docs, Sheets, Slides, Drawings, and Forms work.', 'a Google Site']
    ];
    for (const [f, want, what] of CASES) {
      await sendFiles(page, ik, 'drop', [f]);
      if (/^(drive|slides)/.test(want)) {
        const [source, kind] = want.split(' ');
        const okd = await eventually(async () => { const d = await ytData(page, ik); return !!d && d.source === source && (!kind || d.kind === kind) && d.videoId === (source === 'slides' ? S1 : D1); });
        const d = await ytData(page, ik);
        ok(okd && d.history[0].title === f.name.replace(/\.g[a-z]+$/, '') && (!/gdoc/.test(f.name) || d.resourceKey === RK), `${what}: it opens as its link would, named “${d && d.history[0] && d.history[0].title}” in History`);
        await ytChoose(page, source === 'slides' ? 'Remove slides' : 'Remove file', ik); await eventually(async () => (await ytLook(page, ik)).ask);
      } else ok(await err(ik) === want, `${what}: “${want}”`);
    }
    // Slow: given up after 5 seconds.
    await ytWin(page, ik).locator('html').evaluate(() => { const real = window.__text = Blob.prototype.text; Blob.prototype.text = function () { return /\.gdoc$/.test(this.name || '') ? new Promise(() => {}) : real.call(this); }; });
    await sendFiles(page, ik, 'drop', [file('Slow.gdoc', { doc_id: D1 })]);
    await page.waitForTimeout(4000);
    const early = (await ytLook(page, ik)).err;
    ok(!early && await err(ik) === 'Can’t open that Google file. Paste its link instead.', 'one that is slow to read: given up after 5 seconds');
    await ytWin(page, ik).locator('html').evaluate(() => { Blob.prototype.text = window.__text; });
    // Pasted on the window, and dropped and pasted on the board, which opens a Player for it.
    await sendFiles(page, ik, 'paste', [file('Lesson plan.gdoc', { doc_id: D1 })]);
    ok(await eventually(async () => ((await ytData(page, ik)) || {}).kind === 'doc'), 'pasted on the window, it opens');
    for (const how of ['drop', 'paste']) {
      const n = (await picWins(page)).length;
      await page.mouse.click(700, 820);
      await sendFiles(page, page, how, [file('Grades.gsheet', { doc_id: D1 })], { x: 700, y: 820 });
      ok(await eventually(async () => (await picWins(page)).length === n + 1) && await eventually(async () => ((await ytData(page, (await picWins(page)).pop().ik)) || {}).kind === 'sheet'), `${how === 'drop' ? 'dropped' : 'pasted'} on the board, it opens a Player with the Sheet`);
    }
    // Select file… takes them where Drive for desktop makes them; a Chromebook's chooser greys them out, so not there.
    const accept = await ytWin(page, ik).locator('#file').getAttribute('accept');
    const cros = await browser.newContext({ viewport: { width: 1366, height: 768 }, userAgent: 'Mozilla/5.0 (X11; CrOS x86_64 16093.68.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36' });
    const cp = await cros.newPage(); await cp.goto(BASE); await boardUp(cp);
    const ck = await addWin(cp, 'youtube-player'), crAccept = await ytWin(cp, ck).locator('#file').getAttribute('accept');
    ok(['.gdoc', '.gsheet', '.gslides', '.gdraw', '.gform'].every(e => accept.includes(e)) && !/\.g(doc|sheet|slides|draw|form)/.test(crAccept), `Select file… takes them off ChromeOS, and not on a Chromebook (${accept.split(',').filter(x => /\.g/.test(x)).join(' ')})`);
    await cros.close();
    // The owner's email: in no record, export, Board history version, message, or page.
    const v = await page.evaluate(() => window.__board21.history.save('With the link files'));
    const everywhere = await page.evaluate(async () => JSON.stringify({ recs: await window.__board21.store.getAll(), exp: window.__board21.buildExport('full'), html: document.documentElement.outerHTML, frames: Array.from(document.querySelectorAll('iframe')).map(f => { try { return f.contentDocument.documentElement.outerHTML; } catch (e) { return ''; } }) }));
    const hist = await page.evaluate(async () => { const BH = window.__board21.history; return JSON.stringify(await BH.tx(['body'], 'readonly', (o, set) => { const q = o.body.getAll(); q.onsuccess = () => set(q.result); })); });
    ok(!!v && !everywhere.includes(EMAIL) && !hist.includes(EMAIL) && !said.some(t => t.includes(EMAIL)), 'the owner’s email is in no record, export, Board history version, console message, or page');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Player: the empty window (Paste link and Select file…, one above the other, each with the icons and names of what it takes, more space between the two, and what gives way: the names, then the icons’ gap, never the buttons’ words; a Chromebook and the panel, English and Русский)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    // What the empty window shows: its two buttons and their words, the names under each (seen, and heard by a screen
    // reader), the space between a button and its icons and between the two, and anything scrolled, cut off,
    // overlapping, or under 14 px. No link box, Show, or quiet line.
    const look = ik => ytWin(page, ik).locator('html').evaluate(async () => {
      await document.fonts.ready;
      const $ = id => document.getElementById(id), r = e => e.getBoundingClientRect();
      const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && r(e).width > 2;
      const inside = e => { const b = r(e); return b.left >= -0.5 && b.top >= -0.5 && b.right <= innerWidth + 0.5 && b.bottom <= innerHeight + 0.5; };
      const paste = $('paste'), select = $('select'), links = $('linkSrcs'), files = $('fileSrcs');
      if (!paste || !select || !links || !files) return { crashed: 'no Paste link, Select file…, or their icons', links: {}, files: {}, buttons: [] };
      const row = el => ({ heard: [...el.querySelectorAll('.nm')].map(n => n.textContent.trim()), seen: [...el.querySelectorAll('.nm')].filter(vis).map(n => n.textContent.trim()), icons: [...el.querySelectorAll('.ic')].filter(vis).length });
      const top = el => Math.min(...[...el.querySelectorAll('.ic')].map(x => r(x).top)), foot = el => Math.max(...[...el.querySelectorAll('.ic, .nm')].filter(vis).map(x => r(x).bottom));
      const blocks = [paste, links, select, files].filter(vis).map(r), texts = [paste, select, ...document.querySelectorAll('.nm')].filter(vis);
      return { size: innerWidth + ' × ' + innerHeight, buttons: [paste, select].filter(vis).map(b => b.textContent.trim()), links: row(links), files: row(files),
        whole: [paste, select].every(b => b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1),
        order: r(paste).bottom <= top(links) + 0.5 && foot(links) <= r(select).top + 0.5 && r(select).bottom <= top(files) + 0.5,
        gap: Math.round(top(links) - r(paste).bottom), apart: Math.round(r(select).top - foot(links)),
        box: vis($('link')) || vis($('go')), quiet: [...document.querySelectorAll('#ask p')].filter(vis).map(e => e.textContent),
        scrolls: $('ask').scrollHeight > $('ask').clientHeight + 1, cut: [paste, select, links, files].filter(vis).filter(e => !inside(e)).map(e => e.id),
        overlap: blocks.some((a, i) => blocks.some((b, j) => j > i && a.bottom > b.top + 0.5 && b.bottom > a.top + 0.5 && a.right > b.left + 0.5 && b.right > a.left + 0.5)),
        small: texts.filter(e => parseFloat(getComputedStyle(e).fontSize) < 13.95).map(e => e.textContent.trim()) };
    }).catch(e => ({ crashed: String(e), links: {}, files: {}, buttons: [] }));
    // Clean: nothing scrolls, is cut off, overlaps, or is under 14 px; the buttons' words whole; Paste link, its icons,
    // Select file…, its icons, in that order, with three or four times the space between the two as between a button and
    // its icons.
    const clean = x => !x.crashed && !x.scrolls && !x.cut.length && !x.overlap && !x.small.length && x.whole && x.order && !x.box && !x.quiet.length && x.apart >= 2.5 * x.gap && x.apart <= 4.5 * x.gap;
    const RU = wordsOf('youtube-player', 'ru'), FIVE = ['YouTube', 'Drive', 'Vimeo', 'Slides', 'Docs'], THREE = ['Pictures', 'Videos', 'PDFs'], THREE_RU = [RU.t('src.pictures'), RU.t('src.videos'), RU.t('src.pdfs')];
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), smallest = ik => page.evaluate(ik => window.__board21.setRect(ik, { x: 20, y: 20, w: 50, h: 60 }), ik);

    // The Chromebook board: a new Player and its smallest window, in English; the smallest in Русский, as Tyler's
    // screenshot shows it.
    const ik = await addWin(page, 'youtube-player');
    let x = await look(ik);
    ok(same(x.buttons, ['Paste link', 'Select file…']) && same(x.links.seen, FIVE) && same(x.files.seen, THREE) && clean(x),
      `Chromebook, a new Player (${x.size}): Paste link with YouTube, Drive, Vimeo, Slides, and Docs under it, then Select file… with Pictures, Videos, and PDFs, farther apart, and nothing cut off (${JSON.stringify(x)})`);
    await page.screenshot({ path: OUT + 'player-empty.png', clip: await page.locator(`.win[data-ikey="${ik}"]`).boundingBox() });
    await smallest(ik); await page.waitForTimeout(500);
    x = await look(ik);
    ok(same(x.links.seen, FIVE) && same(x.files.seen, THREE) && clean(x), `Chromebook, the smallest window (${x.size}): the same, every name in view (${JSON.stringify(x)})`);
    ok(await setLanguage(page, ik, 'ru'), 'the Player switches to Русский from its menu');
    await smallest(ik); await page.waitForTimeout(500);
    x = await look(ik);
    ok(same(x.buttons, [RU.t('paste'), RU.t('select')]) && same(x.links.seen, FIVE) && same(x.files.seen, THREE_RU) && clean(x),
      `Русский, the smallest window (${x.size}): ${RU.t('paste')} and ${RU.t('select')} whole, and every name in view (${JSON.stringify(x)})`);
    await page.screenshot({ path: OUT + 'player-empty-small-ru.png', clip: await page.locator(`.win[data-ikey="${ik}"]`).boundingBox() });

    // The panel at Size 200%: in the smallest window the names give way to their icons first, still heard, and the
    // buttons keep their words.
    await page.setViewportSize({ width: 1920, height: 1080 }); await page.evaluate(() => window.__board21.setBoardScale(2)); await page.waitForTimeout(500);
    const pk = await addWin(page, 'youtube-player');
    x = await look(pk);
    ok(same(x.buttons, ['Paste link', 'Select file…']) && x.links.icons === 5 && x.files.icons === 3 && same(x.links.heard, FIVE) && same(x.files.heard, THREE) && clean(x), `panel, a new Player (${x.size}): both buttons, every icon, nothing cut off (${JSON.stringify(x)})`);
    await smallest(pk); await page.waitForTimeout(500);
    x = await look(pk);
    ok(!x.links.seen.length && !x.files.seen.length && x.links.icons === 5 && x.files.icons === 3 && same(x.links.heard, FIVE) && same(x.files.heard, THREE) && clean(x),
      `panel, the smallest window (${x.size}): the names give way to the icons, every name still heard, the buttons whole (${JSON.stringify(x)})`);
    // There, in Русский, while Chrome asks to read the clipboard: the line under the buttons in view, nothing scrolled.
    ok(await setLanguage(page, pk, 'ru'), 'Русский on the panel');
    await smallest(pk); await page.waitForTimeout(500);
    await ytWin(page, pk).locator('html').evaluate(() => {
      const q = navigator.permissions.query.bind(navigator.permissions);
      navigator.permissions.query = d => (d && d.name === 'clipboard-read' ? Promise.resolve({ state: 'prompt', addEventListener() {} }) : q(d));
      navigator.clipboard.read = () => new Promise(() => {});
    });
    await ytWin(page, pk).locator('#paste').click();
    await eventually(() => ytWin(page, pk).locator('#tip').isVisible().catch(() => false));
    const asking = await ytWin(page, pk).locator('html').evaluate(() => {
      const $ = id => document.getElementById(id), r = id => $(id).getBoundingClientRect(), inside = id => r(id).top >= -0.5 && r(id).bottom <= innerHeight + 0.5;
      return { size: innerWidth + ' × ' + innerHeight, tip: $('tip').hidden ? '' : $('tip').textContent, scrolls: $('ask').scrollHeight > $('ask').clientHeight + 1,
        out: ['paste', 'select', 'tip'].filter(id => !inside(id)), whole: ['paste', 'select'].every(id => $(id).scrollWidth <= $(id).clientWidth + 1 && $(id).scrollHeight <= $(id).clientHeight + 1) };
    });
    ok(asking.tip === RU.t('paste.allow') && !asking.scrolls && !asking.out.length && asking.whole, `Русский, the panel’s smallest window, Chrome asking: “${asking.tip}” in view, the buttons whole (${JSON.stringify(asking)})`);
    // There, every message a file can get, from its words table, shows whole in the red line in each language: nothing
    // cut off or scrolled, and the buttons in view. (One real message first, then each one's words in its place.)
    const FILE_MSGS = ['pic.type', 'pic.svgBig', 'pic.svgBroken', 'pic.heic', 'pic.big', 'pic.pixels', 'pic.anim', 'pic.broken', 'file.cant', 'file.office', 'gfile.cant', 'gfile.kind', 'pdf.password', 'pdf.broken', 'pdf.old'];
    const cutMsgs = [];
    for (const lang of ['en', 'es', 'ru', 'uk']) {
      const W = wordsOf('youtube-player', lang);
      await setLanguage(page, pk, lang); await smallest(pk); await page.waitForTimeout(500);
      await ytWin(page, pk).locator('#file').setInputFiles({ name: 'Lesson.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from('PK\x03\x04 not really') });
      await eventually(() => ytWin(page, pk).locator('#err').isVisible().catch(() => false));
      for (const key of FILE_MSGS) {
        const m = await ytWin(page, pk).locator('html').evaluate(async (html, t) => {
          const $ = id => document.getElementById(id), r = id => $(id).getBoundingClientRect(), inside = id => r(id).top >= -0.5 && r(id).left >= -0.5 && r(id).bottom <= innerHeight + 0.5 && r(id).right <= innerWidth + 0.5;
          $('err').textContent = t;
          await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
          return { w: innerWidth, h: innerHeight, shown: !$('err').hidden && r('err').height > 0, scrolls: $('ask').scrollHeight > $('ask').clientHeight + 1, out: ['err', 'paste', 'select'].filter(id => !inside(id)) };
        }, W.t(key));
        if (!m.shown || m.scrolls || m.out.length || m.w > 202 || m.h > 202) cutMsgs.push(`${lang} ${key}: ${m.w} × ${m.h}${m.shown ? '' : ', not shown'}${m.scrolls ? ', scrolls' : ''}${m.out.length ? ', cut off: ' + m.out.join(' ') : ''}`);
      }
    }
    ok(!cutMsgs.length, `panel, the smallest window: each of the ${FILE_MSGS.length} messages a file can get fits whole, in English, Español, Русский, and Українська (${cutMsgs.join('; ') || '200 × 200'})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Player: Paste link (a video link plays, a picture shows, other text and nothing say what to copy, Chrome asking, refused: the link box and Show in its place; Ctrl+V on the window)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['clipboard-read', 'clipboard-write'] });
    await stubVideos(ctx);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const ik = await addWin(page, 'youtube-player'), f = ytWin(page, ik);
    const tip = () => f.locator('html').evaluate(() => { const t = document.getElementById('tip'); return t && !t.hidden ? t.textContent : ''; }).catch(() => '');
    const shown = sel => f.locator(sel).isVisible().catch(() => false);
    const tap = () => f.locator('#paste').click();
    // A video link (in a sentence, as a teacher copies one): it plays. A picture: it shows.
    await copyText(page, `Watch this: https://youtu.be/${VID}`); await tap();
    ok(await eventually(async () => (await ytLook(page, ik)).src === EMBED(VID)), 'a video link copied: Paste link plays it');
    await ytChoose(page, 'Remove video', ik);
    await copyPic(page, await drawPic(page, 90, 60)); await tap();
    ok(await eventually(async () => ((await picData(page, ik)) || {}).w === 90 && (await picLook(page, ik)).pic), 'a picture copied: it shows');
    await ytChoose(page, 'Remove picture', ik);
    // Other text, and nothing: a short message, and nothing saved.
    await copyText(page, 'Bring your library book tomorrow.'); await tap();
    ok(await eventually(async () => (await ytLook(page, ik)).err === VMSG.none) && !((await ytData(page, ik)) || {}).videoId, `other text: “${(await ytLook(page, ik)).err}”`);
    await copyText(page, ''); await tap();
    ok(await eventually(async () => (await ytLook(page, ik)).err === 'Nothing to paste. Copy a link or a picture first.'), `nothing copied: “${(await ytLook(page, ik)).err}”`);
    // Ctrl+V on the window pastes too.
    await copyText(page, `https://youtu.be/${VID2}`);
    await f.locator('body').click({ position: { x: 5, y: 5 } }); await page.keyboard.press('Control+V');
    ok(await eventually(async () => (await ytLook(page, ik)).src === EMBED(VID2)), 'Ctrl+V on the window plays a copied link');
    await ytChoose(page, 'Remove video', ik);
    // Chrome asking: “Tap Allow at the top.” until Allow, then the link plays.
    await f.locator('html').evaluate((html, VID) => {
      const q = navigator.permissions.query.bind(navigator.permissions);
      navigator.permissions.query = d => (d && d.name === 'clipboard-read' ? Promise.resolve({ state: 'prompt', addEventListener() {} }) : q(d));
      navigator.clipboard.read = () => new Promise(res => { window.__allow = () => res([new ClipboardItem({ 'text/plain': new Blob([`https://youtu.be/${VID}`], { type: 'text/plain' }) })]); });
    }, VID);
    await tap();
    ok(await eventually(async () => await tip() === 'Tap Allow at the top.'), `while Chrome asks: “${await tip()}”`);
    await f.locator('html').evaluate(() => window.__allow && window.__allow());
    ok(await eventually(async () => (await ytLook(page, ik)).src === EMBED(VID)) && await tip() === '', 'after Allow, the line goes and the link plays');
    // Refused: the link box and Show take Paste link's place, with the line about Ctrl+V, at the size it opens at and
    // the smallest. Ctrl+V into it, then Show, plays. After Block (reading denied), a new Player opens with the box.
    await page.reload(); await boardUp(page);
    await ytChoose(page, 'Remove video', ik);
    await copyText(page, `https://youtu.be/${VID2}`);
    await ctx.clearPermissions();
    await tap();
    const box = async (k = ik) => { const g = ytWin(page, k), on = s => g.locator(s).isVisible().catch(() => false), t = await g.locator('#tip').textContent().catch(() => '');
      return (await ytLook(page, k)).ask && await on('#link') && await on('#go') && !await on('#paste') && await on('#select') && t === 'Press Ctrl+V to paste.'; };
    const fits = () => f.locator('html').evaluate(() => { const a = document.getElementById('ask'), out = ['link', 'go', 'tip', 'select'].map(id => document.getElementById(id)).filter(e => { const b = e.getBoundingClientRect(); return b.bottom > innerHeight + 0.5 || b.right > innerWidth + 0.5 || b.left < -0.5; }); return a.scrollHeight <= a.clientHeight + 1 && !out.length; });
    ok(await eventually(box) && await fits(), `refused: the link box and Show in Paste link’s place, with “${await tip()}”, nothing cut off`);
    await page.screenshot({ path: OUT + 'player-paste-refused.png', clip: await page.locator(`.win[data-ikey="${ik}"]`).boundingBox() });
    await page.evaluate(ik => window.__board21.setRect(ik, { x: 20, y: 20, w: 50, h: 60 }), ik); await page.waitForTimeout(500);
    ok(await box() && await fits(), 'the same in the smallest window');
    await f.locator('#link').click(); await page.keyboard.press('Control+V'); await f.locator('#go').click();
    ok(await eventually(async () => (await ytLook(page, ik)).src === EMBED(VID2)), 'Ctrl+V into the box, then Show: it plays');
    await ctx.grantPermissions(['clipboard-write']);   // (reading denied, as after Chrome's Block)
    const k2 = await addWin(page, 'youtube-player');
    ok(await eventually(() => box(k2)), 'after Block, a new Player opens with the link box');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Player: video files (Select file… with a picture and a video; a video waits on its first frame with Play, takes its shape, plays from where it is, and only its name, size, and shape are saved; its file handle kept on this device and asked for again after a reload; moved; another device; Incognito; no file handles; dropped; small windows; Start over, Loop video, and Remove video)', async (browser) => {
    const VIDEO = FIXTURE('video.webm'), NAME = 'Volcano.webm', errors = [], RU = wordsOf('youtube-player', 'ru');
    // A device with a profile of its own, where Select file… gets file handles from the stand-in chooser (PICKER).
    const me = await ownProfile(), page = me.page;
    page.on('pageerror', e => errors.push(e.message));
    await me.ctx.addInitScript(PICKER);
    await page.goto(BASE); await boardUp(page);
    const ik = await addWin(page, 'youtube-player'), f = ytWin(page, ik);
    await putFile(page, NAME, VIDEO); await putFile(page, 'Map.png', await drawPic(page, 80, 60));
    const pickNext = (name, p = page) => p.evaluate(n => localStorage.setItem('test-pick', n), name);
    // A picture from Select file…: it shows, kept with the board as before. The chooser takes pictures and videos.
    await pickNext('Map.png'); await f.locator('#select').click();
    ok(await eventually(async () => ((await picData(page, ik)) || {}).w === 80 && (await picLook(page, ik)).pic), 'Select file… with a picture: it shows, saved with the board');
    const asked = JSON.parse((await page.evaluate(() => window.__picks || []))[0] || '{}'), types = JSON.stringify(asked.types || []);
    ok(['.png', '.jpg', '.gif', '.webp', '.avif', '.svg', '.mp4', '.webm', '.mov'].every(e => types.includes(e)) && !asked.multiple, `its chooser takes pictures, and MP4, WebM, and MOV videos (${types})`);
    // A video, from the menu's Select file…: in the picture's place, waiting on its first frame, from the file itself.
    await pickNext(NAME); await ytChoose(page, 'Select file…', ik);
    ok(await eventually(async () => (await vfLook(page, ik)).vw === 160), 'Select file… in the menu with a video: it takes the picture’s place');
    let v = await vfLook(page, ik), d = await ytData(page, ik);
    ok(v.vid && v.big && v.paused && v.t < 0.2 && /^blob:/.test(v.src), `it waits on its first frame with a big Play, never playing by itself, from the file where it is (${JSON.stringify(v)})`);
    ok(!!d && JSON.stringify(d.file) === JSON.stringify({ name: NAME, size: VIDEO.length, w: 160, h: 90 }) && Object.keys(d).sort().join() === 'file,history,videoId,videoUrl' && !d.history.length && !/blob:|base64/.test(JSON.stringify(d)),
      `only its name, size, and shape are saved, and History doesn’t list it (${JSON.stringify(d)})`);
    const c = await contentOf(page, ik);
    ok(Math.abs(c.w / c.h - 16 / 9) < 0.03, `the window takes the video’s shape (${c.w} × ${c.h})`);
    ok(await picMenu(page, ik) === 'Select file… | Paste link | — | Start over | Loop video | — | Remove video', `a video file’s menu, Loop video off at first (${await picMenu(page, ik)})`);
    // In its smallest window, the big Play sits clear of the bar's controls.
    const was = await page.evaluate(ik => Object.assign({}, window.__board21.state.insts.get(ik).rect), ik);
    await page.evaluate(ik => window.__board21.setRect(ik, { x: 20, y: 20, w: 50, h: 60 }), ik); await page.waitForTimeout(500);
    const clear = await f.locator('html').evaluate(() => {
      const r = id => document.getElementById(id).getBoundingClientRect(), b = r('bigplay'), bar = ['vpp', 'vseek', 'vsnd'].map(r).filter(x => x.width);
      return { size: innerWidth + ' × ' + innerHeight, big: [Math.round(b.top), Math.round(b.bottom)], bar: Math.round(Math.min(...bar.map(x => x.top))), inside: b.top >= -0.5,
        apart: bar.every(x => b.bottom <= x.top + 0.5 || b.top >= x.bottom - 0.5 || b.right <= x.left + 0.5 || b.left >= x.right - 0.5) };
    });
    ok(clear.apart && clear.inside, `the smallest window: the big Play clear of the bar’s controls (${JSON.stringify(clear)})`);
    await page.evaluate(([ik, r]) => window.__board21.setRect(ik, r), [ik, was]); await page.waitForTimeout(400);
    await f.locator('#bigplay').click();
    ok(await eventually(async () => { const x = await vfLook(page, ik); return !x.paused && x.t > 0.3 && !x.big; }), 'Play: it plays');
    await eventually(async () => (await vfLook(page, ik)).t > 1.2, 3000);
    await ytChoose(page, 'Start over', ik);
    ok(await eventually(async () => { const x = await vfLook(page, ik); return !x.paused && x.t < 1; }, 3000), 'Start over: it plays from the start');
    await ytChoose(page, 'Loop video', ik);
    ok((await vfLook(page, ik)).loop && ((await picConf(page, ik)) || {}).loopVideo === true && /✓ Loop video/.test(await picMenu(page, ik)), 'Loop video: on, and saved with the window’s settings');
    // Nothing of the video is stored: the board's records name it only, and this device's own list keeps one file handle.
    const kept = await page.evaluate(async () => {
      const open = n => new Promise((res, rej) => { const o = indexedDB.open(n); o.onsuccess = () => res(o.result); o.onerror = () => rej(o.error); });
      const all = (db, s) => new Promise(res => { const q = db.transaction(s).objectStore(s).getAll(); q.onsuccess = () => res(q.result); q.onerror = () => res([]); });
      const board = await open('21Board'), recs = await all(board, 'records');
      const bytes = recs.filter(r => JSON.stringify(r).length > 200000 || /blob:|data:video/.test(JSON.stringify(r))).length;
      const names = (await indexedDB.databases()).map(x => x.name), mine = names.includes('21Board files') ? await open('21Board files') : null;
      const handles = mine ? (await all(mine, 'handles')).map(h => Object.prototype.toString.call(h) + ' ' + h.name) : [];
      return { bytes, handles };
    });
    ok(!kept.bytes && JSON.stringify(kept.handles) === JSON.stringify(['[object FileSystemFileHandle] ' + NAME]), `no video bytes stored anywhere: only its file handle, on this device (${JSON.stringify(kept)})`);
    // A picture pasted while it is selected opens a new Player: the video stays.
    const n = (await picWins(page)).length;
    await page.evaluate(ik => window.__board21.focusWin(ik), ik);
    await sendFiles(page, page, 'paste', [picFile('Frog.png', await drawPic(page, 40, 30), 'image/png')]);
    ok(await eventually(async () => (await picWins(page)).length === n + 1) && ((await vfData(page, ik)) || {}).name === NAME, 'a picture pasted while it is selected opens a new Player, and the video stays');
    // After a reload Chrome asks again: its name and Play; one tap asks, then it plays from the file handle.
    await page.evaluate(() => localStorage.setItem('test-perm', 'prompt'));
    await page.reload(); await boardUp(page);
    ok(await eventually(async () => { const x = await vfLook(page, ik); return x.state && x.name === NAME && x.play && !x.vid; }), `after a reload: its name and Play (${JSON.stringify(await vfLook(page, ik))})`);
    await page.screenshot({ path: OUT + 'player-video-ask.png', clip: await page.locator(`.win[data-ikey="${ik}"]`).boundingBox() });
    await f.locator('#fplay').click();
    ok(await eventually(async () => { const x = await vfLook(page, ik); return x.vid && x.vw === 160 && /^blob:/.test(x.src) && x.loop && !x.paused; }), `one tap on Play asks, then it plays from the file handle kept on this device, still looping (${JSON.stringify(await vfLook(page, ik))})`);
    // Moved or deleted: a calm message, and Select file….
    await dropFile(page, NAME); await page.reload(); await boardUp(page);
    ok(await eventually(async () => { const x = await vfLook(page, ik); return x.state && x.msg === `Can’t find ${NAME}. It may have moved.` && x.select && !x.vid; }), `moved or deleted: “${(await vfLook(page, ik)).msg}”`);
    await page.screenshot({ path: OUT + 'player-video-missing.png', clip: await page.locator(`.win[data-ikey="${ik}"]`).boundingBox() });
    // The smallest window, in Русский: the message and Select file…, and after a reload with Chrome asking, the name
    // and Play, all in view, nothing scrolled.
    const inView = (k, ids) => ytWin(page, k).locator('html').evaluate((h, ids) => {
      const s = document.getElementById('fstate'), out = ids.filter(id => { const e = document.getElementById(id), b = e.getBoundingClientRect(); return e.hidden || !b.width || b.top < -0.5 || b.left < -0.5 || b.bottom > innerHeight + 0.5 || b.right > innerWidth + 0.5; });
      return { size: innerWidth + ' × ' + innerHeight, scrolls: s.scrollHeight > s.clientHeight + 1, out, msg: document.getElementById('fmsg').textContent };
    }, ids).catch(e => ({ out: ids, crashed: String(e) }));
    ok(await setLanguage(page, ik, 'ru'), 'the window switches to Русский');
    await page.evaluate(ik => window.__board21.setRect(ik, { x: 20, y: 20, w: 50, h: 60 }), ik); await page.waitForTimeout(600);
    let small = await inView(ik, ['fmsg', 'fselect']);
    ok(small.msg === RU.t('file.missing', { name: NAME }) && !small.scrolls && !small.out.length, `Русский, the smallest window: the message and Select file… in view (${JSON.stringify(small)})`);
    await putFile(page, NAME, VIDEO); await page.evaluate(() => localStorage.setItem('test-perm', 'prompt'));
    await page.reload(); await boardUp(page);
    await eventually(async () => (await vfLook(page, ik)).play);
    small = await inView(ik, ['fname', 'fplay']);
    ok(!small.scrolls && !small.out.length, `and Chrome asking there: the name and Play in view (${JSON.stringify(small)})`);
    ok(await setLanguage(page, ik, 'en'), 'back to English');
    // Another device, from a file: “… is on another device.”
    const full = await page.evaluate(() => window.__board21.buildExport('full'));
    await me.close();
    const ctx2 = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx2.addInitScript(PICKER);
    const p2 = await ctx2.newPage(); p2.on('pageerror', e => errors.push('[2] ' + e.message));
    await p2.goto(BASE); await boardUp(p2);
    await p2.evaluate(f => window.__board21.applyImport(f, 'replace'), full);
    ok(await eventually(async () => { const x = await vfLook(p2, ik); return x.state && x.msg === `${NAME} is on another device.` && x.select; }), `from another device: “${(await vfLook(p2, ik)).msg}”`);
    // Incognito or Guest mode (this context, off the record): it plays, and keeps playing on another page. Its file
    // handle isn't kept there (Chrome can't read one back), so after a reload the board is still running and asks for it.
    await putFile(p2, NAME, VIDEO); await pickNext(NAME, p2); await ytWin(p2, ik).locator('#fselect').click();
    ok(await eventually(async () => (await vfLook(p2, ik)).vw === 160), 'off the record: Select file… plays it');
    await p2.evaluate(() => window.__board21.pages.create({ end: true, name: 'Two' })); await p2.waitForTimeout(600);
    await p2.evaluate(() => window.__board21.pages.go(window.__board21.pages.ids()[0]));
    ok(await eventually(async () => { const x = await vfLook(p2, ik); return x.vid && x.vw === 160; }), `another page and back: it still plays (${JSON.stringify(await vfLook(p2, ik))})`);
    await p2.reload().catch(() => {});
    const up = await boardUp(p2).then(() => true, () => false);
    ok(up && browser.isConnected() && await eventually(async () => { const x = await vfLook(p2, ik); return x.msg === `Select ${NAME} again to play it.` && x.select; }),
      `after a reload the board is still running, and asks for the file again (${browser.isConnected() && JSON.stringify(await vfLook(p2, ik))})`);
    await ctx2.close();
    // A browser with no file handles (iPad Safari, Firefox): a window from another device says so; chosen here, the
    // video plays for this session only, and after a reload asks for the file again. A video dropped on the empty
    // Player plays too.
    const ctx3 = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx3.addInitScript(() => { window.showOpenFilePicker = undefined; });
    const p3 = await ctx3.newPage(); p3.on('pageerror', e => errors.push('[3] ' + e.message));
    await p3.goto(BASE); await boardUp(p3);
    await p3.evaluate(f => window.__board21.applyImport(f, 'replace'), full);
    ok(await eventually(async () => (await vfLook(p3, ik)).msg === `${NAME} is on another device.`), `no file handles, from another device: “${(await vfLook(p3, ik)).msg}”`);
    const [chooser] = await Promise.all([p3.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null), ytWin(p3, ik).locator('#fselect').click({ timeout: 3000 }).catch(() => {})]);
    if (chooser) await chooser.setFiles(picFile(NAME, VIDEO, 'video/webm'));
    ok(await eventually(async () => { const x = await vfLook(p3, ik); return x.vid && x.vw === 160 && /^blob:/.test(x.src); }), 'chosen here, it plays from the file, for this session');
    await p3.reload(); await boardUp(p3);
    ok(await eventually(async () => (await vfLook(p3, ik)).msg === `Select ${NAME} again to play it.`), 'after a reload it asks for the file again');
    await ytChoose(p3, 'Remove video', ik);
    ok(await eventually(async () => (await ytLook(p3, ik)).ask) && !(await vfData(p3, ik)), 'Remove video: the empty Player, and no file saved');
    await sendFiles(p3, ik, 'drop', [picFile(NAME, VIDEO, 'video/webm')]);
    ok(await eventually(async () => { const x = await vfLook(p3, ik); return x.vid && x.vw === 160; }) && ((await vfData(p3, ik)) || {}).name === NAME, `a video dropped on the empty Player plays (${JSON.stringify(await vfLook(p3, ik))})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx3.close();
  }],
  ['Player: Show captions at the top of the menu, on at first, for YouTube and Vimeo, in the window’s language, and a new Player takes the last choice', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const yt = await stubVideos(ctx);
    const errors = [];
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const ik = await addWin(page, 'youtube-player');
    const conf = (k = ik) => page.evaluate(k => window.__board21.state.conf.get(k) || null, k);
    const src = (p = page, k = ik) => ytLook(p, k).then(a => a.src);
    const put = d => page.evaluate(([k, d]) => window.__board21.state.wins.get(k).post('data', { data: d, reason: 'remote' }), [ik, d]);
    const top = async (k = ik) => ((await picMenu(page, k)) || '').split(' | — | ').slice(0, 2).join(' | — | ');
    const menuOpen = () => page.locator('#menu.open').count();

    // A YouTube video from a time, with no captions key saved: on, first in the menu, and the frame asks for English.
    await ytShow(page, `https://youtu.be/${VID}?t=90`, ik);
    ok(await eventually(async () => await src() === EMBED(VID, '&start=90')) && !('captions' in ((await conf()) || {})),
      `with nothing saved, captions are on: the frame asks YouTube for them in English (${await src()}, ${JSON.stringify(await conf())})`);
    ok(await top() === '✓ Show captions | — | Open in YouTube', `Show captions is the menu’s first row, checked, above Open in YouTube (${await picMenu(page, ik)})`);
    // Off: saved as false, the menu closes, and the video loads again from its start time without captions.
    const loads = yt.loads(/\/embed\//);
    await ytChoose(page, 'Show captions', ik);
    ok(await eventually(async () => await src() === EMBED(VID, '&start=90', '')) && ((await conf()) || {}).captions === false && !await menuOpen() && yt.loads(/\/embed\//) === loads + 1 && await top() === 'Show captions | — | Open in YouTube',
      `Show captions off: captions: false saved, the menu closes, and the video loads again from 1:30 with no captions asked for (${await src()}, ${JSON.stringify(await conf())})`);
    // Another tab follows the setting, as another device does.
    const B = await ctx.newPage(); B.on('pageerror', e => errors.push('[B] ' + e.message));
    await B.goto(BASE); await boardUp(B);
    ok(await eventually(async () => await src(B) === EMBED(VID, '&start=90', '')), `another tab shows it with captions off (${await src(B)})`);
    await ytChoose(page, 'Show captions', ik);
    ok(await eventually(async () => await src() === EMBED(VID, '&start=90') && await src(B) === EMBED(VID, '&start=90')) && ((await conf()) || {}).captions === true,
      `on again: captions: true saved, and both tabs ask for captions (${await src()}, ${await src(B)})`);
    await B.close();

    // Locked, with no Open in YouTube: the row stays, with one line after it.
    await lockBoard(page);
    ok(await eventually(async () => await top() === '✓ Show captions | — | Remove video'), `locked: Show captions, then Remove video (${await picMenu(page, ik)})`);
    await unlockBoard(page);

    // Vimeo: an unlisted video, from a time, and one with neither. texttrack comes before the time.
    await ytChoose(page, 'Remove video', ik); await ytShow(page, `https://vimeo.com/${V2}/${VH}#t=90`, ik);
    ok(await eventually(async () => await src() === VIMEO_EMBED(V2, VH, 90)) && await top() === '✓ Show captions | — | Open in Vimeo',
      `Vimeo, unlisted, from 1:30: texttrack=en before the time, and Show captions first (${await src()}, ${await picMenu(page, ik)})`);
    await ytChoose(page, 'Remove video', ik); await ytShow(page, `https://vimeo.com/${V1}`, ik);
    ok(await eventually(async () => await src() === VIMEO_EMBED(V1)), `Vimeo with no hash or time (${await src()})`);
    await ytChoose(page, 'Show captions', ik);
    ok(await eventually(async () => await src() === VIMEO_EMBED(V1, '', 0, '')), `off, Vimeo asks for no captions (${await src()})`);
    await ytChoose(page, 'Show captions', ik);

    // In each language, the window’s: YouTube and Vimeo ask for captions in it. Off asks for none.
    for (const lang of ['es', 'ru', 'uk']) {
      ok(await setLanguage(page, ik, lang), `(the window in ${lang})`);
      ok(await eventually(async () => await src() === VIMEO_EMBED(V1, '', 0, lang)), `${lang}: Vimeo asks for ${lang} captions (${await src()})`);
      await ytChoose(page, 'Remove video', ik); await ytShow(page, `https://youtu.be/${VID}?t=90`, ik);
      ok(await eventually(async () => await src() === EMBED(VID, '&start=90', lang)), `${lang}: YouTube asks for ${lang} captions (${await src()})`);
      await ytChoose(page, 'Remove video', ik); await ytShow(page, `https://vimeo.com/${V1}`, ik);
    }
    await ytChoose(page, 'Show captions', ik);
    ok(await eventually(async () => await src() === VIMEO_EMBED(V1, '', 0, '')), `uk, off: no captions asked for (${await src()})`);
    ok(await setLanguage(page, ik, 'en'), '(back in English)');

    // No row for anything else: Slides, a Google file, a Drive link, a picture, a video file, a PDF, or the empty window.
    const DOT = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const none = { videoId: null, videoUrl: '' }, rows = [];
    for (const [what, d] of [['Slides', { source: 'slides', videoId: S1, videoUrl: `https://docs.google.com/presentation/d/${S1}/edit` }],
      ['a Google file', { source: 'drive', videoId: D1, kind: 'doc', videoUrl: `https://docs.google.com/document/d/${D1}/edit` }],
      ['a Drive link', { source: 'drive', videoId: D1, videoUrl: `https://drive.google.com/file/d/${D1}/view` }],
      ['a picture', Object.assign({ picture: { src: DOT, w: 1, h: 1, name: 'dot.png', bytes: 70 } }, none)],
      ['a video file', Object.assign({ file: { name: 'clip.mp4', size: 1000, w: 640, h: 360 } }, none)],
      ['a PDF', Object.assign({ pdf: { name: 'plan.pdf', bytes: 20000000, pages: 3, w: 612, h: 792 } }, none)], ['the empty window', none]]) {
      await put(d); await page.waitForTimeout(500);
      const m = (await picMenu(page, ik)) || '';
      rows.push(`${what}: ${m.includes('Show captions') ? 'a row' : 'none'} (${m.split(' | ').slice(0, 2).join(' | ')})`);
    }
    ok(rows.every(r => r.includes(': none')), `no Show captions row for Slides, a Google file, a Drive link, a picture, a video file, a PDF, or the empty window (${rows.join('; ')})`);

    // A new Player takes the choice of the Player changed last: off (the first one's, above), then on.
    ok(((await conf()) || {}).captions === false, '(captions off in the first Player)');
    const ik2 = await addWin(page, 'youtube-player');
    await ytShow(page, `https://youtu.be/${VID2}`, ik2);
    ok(((await conf(ik2)) || {}).captions === false && await eventually(async () => await src(page, ik2) === EMBED(VID2, '', '')) && await top(ik2) === 'Show captions | — | Open in YouTube',
      `a new Player starts with captions off, as the Player changed last (${JSON.stringify(await conf(ik2))}, ${await src(page, ik2)})`);
    await ytChoose(page, 'Show captions', ik2);
    const ik3 = await addWin(page, 'youtube-player');
    await ytShow(page, `https://youtu.be/${VID}`, ik3);
    ok(((await conf(ik3)) || {}).captions !== false && await eventually(async () => await src(page, ik3) === EMBED(VID)), `and on again, after the newer one turned them on (${JSON.stringify(await conf(ik3))}, ${await src(page, ik3)})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ];
};
