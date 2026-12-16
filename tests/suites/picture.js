// Pictures in the Player: opened, pasted, and dropped, and saved Picture windows that open as Players.
'use strict';
module.exports = T => {
  const {
    http, fs, path, ROOT, OUT, ok, freeBoard, openSettings, lockBoard, unlockBoard, deliver, linkFolder, syncNow,
    addNote, noteOf, addWin, winList, ikOf, syncDev, exchange, ownJSON, eventually, release, stamped, STAMPED,
    boardUp, ytChoose, picWin, picLook, picData, picConf, picMenu, picOpen, picFile, FIXTURE, picWins, drawPic, PMSG,
    padGif, padWebp, pngHeader, apng, alphaAt, sendFiles, copyPic, copyText, contentOf, contrast, rgbOf, wordsOf, setLanguage,
    frameNamed, stubVideos, ytShow, ytHistory, ytPick, ytData, ytLook, VID, S1, VMSG, BASE,
    makePdf, pdfLook, pdfData, setTheme, PICKER, ownProfile, putFile, dropFile, hear
  } = T;
  return [
  // ---- Board Sync suites ----
  ['Player: pictures (no Picture tile, Select file… in an empty Player, PNG, JPEG, GIF, WebP and AVIF, animations kept, files turned away kindly, sizes and downscaling, the window takes the picture’s shape, Whole picture and Crop to fill, the menu with a picture, Remove picture, a video and a picture in each other’s place, History never lists a picture, reload, Reset, delete, light and dark, the widget dev window)', async (browser) => {
    const file = path.join(ROOT, 'widgets', 'youtube-player', 'index.html'), src = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    ok(!!src && !/localStorage|XMLHttpRequest|sessionStorage/.test(src) && (src.match(/\bindexedDB\b/g) || []).length === 1, 'the Player’s page stores nothing itself, but a video file’s handle in IndexedDB');

    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(() => { window.showOpenFilePicker = undefined; });   // (Select file… then uses its file input, whose dialog a test can answer)
    await stubVideos(ctx);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const P = 'youtube-player:1';

    // No Picture tile; the Player's tile opens an empty Player, with Select file….
    await page.click('.picker-btn.left'); await page.waitForTimeout(250);
    const tiles = await page.evaluate(() => Array.from(document.querySelectorAll('#panel .widget-tile'), t => [t.dataset.widget || '', t.textContent.trim()]));
    ok(!tiles.some(([id, n]) => id === 'image' || /Picture/.test(n)) && tiles.some(([id]) => id === 'youtube-player'), `the Widget Picker has no Picture tile (${tiles.map(t => t[1]).join(', ')})`);
    const tile = page.locator('[data-widget="youtube-player"]');
    if (await tile.count()) await tile.click();
    ok(await eventually(() => page.evaluate(P => { const w = window.__board21.state.wins.get(P); return !!w && w.connected; }, P)), 'the Player’s tile opens a window, which connects');
    let L = await picLook(page);
    ok(L.ask && !L.pic && L.paste === 'Paste link' && L.select === 'Select file…' && !L.err, `an empty Player: Paste link and Select file… (${JSON.stringify([L.paste, L.select, L.err])})`);
    ok(await picMenu(page) === '', `no window menu items of its own while it is empty (${await picMenu(page)})`);
    ok(await picWin(page).locator('html').evaluate(() => document.activeElement === document.body).catch(() => false), 'nothing in it takes the focus by itself (no keyboard popping up)');
    ok(!!L.font && L.buttonFont === L.font, `Select file… is in the board’s font (${L.buttonFont})`);

    // Select file… shows the file dialog, for the five kinds, SVG, and video files; a small PNG is kept exactly as it is.
    const [chooser] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null), picWin(page).locator('#select').click({ timeout: 3000 }).catch(() => {})]);
    const accept = chooser ? await chooser.element().getAttribute('accept') : '';
    ok(!!chooser && !chooser.isMultiple() && ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif', 'image/svg+xml', 'video/mp4', 'video/webm', 'video/quicktime'].every(t => accept.includes(t)) && !/heic/i.test(accept),
      `Select file… shows the file dialog, for PNG, JPEG, GIF, WebP, AVIF, and SVG, and MP4, WebM, and MOV videos (${accept})`);
    const small = await drawPic(page, 64, 48, 'image/png');
    if (chooser) await chooser.setFiles(picFile('Field trip.png', small, 'image/png'));
    ok(await eventually(async () => (await picLook(page)).pic), 'the picture shows');
    let d = await picData(page);
    ok(!!d && d.src === 'data:image/png;base64,' + small.toString('base64') && d.w === 64 && d.h === 48 && d.name === 'Field trip.png' && d.bytes === small.length && Object.keys(d).sort().join() === 'bytes,h,name,src,w',
      `a small PNG is kept exactly as it is, saved as the Player’s picture, { src, w, h, name, bytes } (${d && JSON.stringify(Object.assign({}, d, { src: String(d.src).slice(0, 30) }))})`);
    const all0 = await ytData(page);
    ok(!!all0 && all0.videoId === null && !all0.source && Array.isArray(all0.history) && !all0.history.length, `and no video with it, and an empty History (${JSON.stringify(Object.assign({}, all0, { picture: '…' }))})`);
    L = await picLook(page);
    ok(L.alt === 'Field trip' && L.nw === 64 && L.nh === 48, `its alt text is its name without the extension (${L.alt})`);
    let c = await contentOf(page, P);
    ok(Math.abs(c.w - 360) <= 2 && Math.abs(c.h - 270) <= 2, `the window takes the picture’s shape, a small picture at 360 on its long side (${c.w} × ${c.h})`);
    ok(await page.evaluate(P => !window.__board21.state.wins.get(P).rt.ratio, P), 'with no shape lock left on it');

    // Whole picture (the default) and Crop to fill, in a window of another shape.
    const fits = L => { const b = L.box || {}; return { inside: b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= L.vw + 0.5 && b.y + b.h <= L.vh + 0.5, touches: Math.abs(b.w - L.vw) < 1 || Math.abs(b.h - L.vh) < 1,
      covers: b.x <= 0.5 && b.y <= 0.5 && b.x + b.w >= L.vw - 0.5 && b.y + b.h >= L.vh - 0.5, ratio: b.w / b.h }; };
    await page.evaluate(P => window.__board21.setRect(P, Object.assign({}, window.__board21.state.insts.get(P).rect, { w: 600, h: 280 })), P); await page.waitForTimeout(400);
    L = await picLook(page); let f = fits(L);
    ok(f.inside && f.touches && !f.covers && Math.abs(f.ratio - 64 / 48) < 0.02, `Whole picture: all of it shows, as large as fits, in its own shape (${JSON.stringify(L.box)} in ${L.vw} × ${L.vh})`);
    ok(L.behind === 'rgba(0, 0, 0, 0)' && L.around === 'rgb(255, 255, 255)', `nothing behind the picture: the window’s own color shows behind it and around it (${L.behind} / ${L.around})`);
    ok(await picMenu(page) === 'Select file… | Paste link | — | ✓ Whole picture | Crop to fill | — | Remove picture', `the window menu: Select file…, Paste link, Whole picture checked, Crop to fill, and Remove picture (${await picMenu(page)})`);
    await ytChoose(page, 'Crop to fill', P);
    L = await picLook(page); f = fits(L);
    ok(f.covers && Math.abs(f.ratio - 64 / 48) < 0.02 && (await picConf(page) || {}).fit === 'fill', `Crop to fill: the picture covers the window in its own shape, saved as a setting (${JSON.stringify(await picConf(page))})`);
    ok(await picMenu(page) === 'Select file… | Paste link | — | Whole picture | ✓ Crop to fill | — | Remove picture', `and the menu shows it (${await picMenu(page)})`);
    await ytChoose(page, 'Whole picture', P);
    ok(fits(await picLook(page)).inside && (await picConf(page) || {}).fit === 'whole', 'Whole picture again');
    // Select file… in the window menu shows the file dialog too.
    const [chooser2] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null), ytChoose(page, 'Select file…', P).catch(() => {})]);
    ok(!!chooser2, 'Select file… in the window menu shows the file dialog');
    if (chooser2) await chooser2.setFiles(picFile('Field trip.png', small, 'image/png'));
    await page.waitForTimeout(500);

    // Each kind of picture, in a window of its own: small ones kept byte for byte, and animations too.
    const kinds = [
      ['Map.jpg', await drawPic(page, 80, 60, 'image/jpeg', { q: 0.8 }), 'image/jpeg', 80, 60],
      ['Leaf.webp', await drawPic(page, 60, 80, 'image/webp', { q: 0.8 }), 'image/webp', 60, 80],
      ['Dance.gif', FIXTURE('picture-animated.gif'), 'image/gif', 32, 24],
      ['Still.gif', FIXTURE('picture-still.gif'), 'image/gif', 32, 24],
      ['Spin.webp', FIXTURE('picture-animated.webp'), 'image/webp', 32, 24],
      ['Sky.avif', FIXTURE('picture.avif'), 'image/avif', 32, 24],
      ['Twirl.avif', FIXTURE('picture-animated.avif'), 'image/avif', 32, 24]];
    const ik2 = await addWin(page, 'youtube-player');
    for (const [name, buf, type, w, h] of kinds) {
      await picOpen(page, picFile(name, buf), ik2);   // (no type given: its first bytes say what it is)
      const d2 = await picData(page, ik2), L2 = await picLook(page, ik2);
      ok(!!d2 && d2.src === `data:${type};base64,${buf.toString('base64')}` && d2.w === w && d2.h === h && L2.pic && L2.nw === w && L2.nh === h && !L2.err,
        `${name} opens and shows, kept as it is (${d2 && String(d2.src).slice(0, 24)}…, ${L2.nw} × ${L2.nh}${L2.err ? ', ' + L2.err : ''})`);
    }
    for (const [name, buf, type, w] of [['Big dance.gif', padGif(FIXTURE('picture-animated.gif'), 1.5e6), 'image/gif', 32], ['Big spin.webp', padWebp(FIXTURE('picture-animated.webp'), 1.5e6), 'image/webp', 32],
      ['Blink.png', apng(40, 30, false), 'image/png', 40], ['Big blink.png', apng(800, 800, true), 'image/png', 800]]) {
      await picOpen(page, picFile(name, buf, type), ik2);
      const d2 = await picData(page, ik2), L2 = await picLook(page, ik2);
      ok(!!d2 && d2.src === `data:${type};base64,${buf.toString('base64')}` && d2.bytes === buf.length && L2.nw === w, `an animation (${name}, ${(buf.length / 1e6).toFixed(2)} MB) is kept byte for byte, so it still moves (${d2 && String(d2.src).slice(0, 22)}, ${d2 && d2.w} × ${d2 && d2.h})`);
    }

    // Files turned away, kindly, in an empty window: nothing is saved. Then a good one shows and the message goes.
    const ik3 = await addWin(page, 'youtube-player');
    const turned = [
      ['notes.png', Buffer.from('These are my notes, not a picture.'), 'image/png', PMSG.type],
      ['IMG_0042.HEIC', Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypheic\0\0\0\0mif1heic', 'latin1'), Buffer.alloc(64)]), 'image/heic', PMSG.heic],
      ['huge.png', Buffer.concat([small, Buffer.alloc(27e6 - small.length)]), 'image/png', PMSG.big],
      ['scan.bmp', Buffer.concat([Buffer.from('BM'), Buffer.alloc(60)]), 'image/bmp', PMSG.type],
      ['poster.png', pngHeader(10000, 6000), 'image/png', PMSG.pixels],
      ['long dance.gif', padGif(FIXTURE('picture-animated.gif'), 5.3e6), 'image/gif', PMSG.anim],
      ['broken.jpg', Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300, 7)]), 'image/jpeg', PMSG.broken]];
    for (const [name, buf, type, say] of turned) {
      await picOpen(page, picFile(name, buf, type), ik3, say);
      const L3 = await picLook(page, ik3);
      ok(L3.ask && !L3.pic && L3.err === say && await picData(page, ik3) === null, `${name} is turned away: “${L3.err}”, and nothing is saved`);
    }
    await picOpen(page, picFile('ok.png', small, 'image/png'), ik3);
    L = await picLook(page, ik3);
    ok(L.pic && !L.err, 'a good picture after that shows, and the message goes');

    // Sizes: a big photo is drawn again at 2560 px as a WebP; with transparency too; a small file wider than
    // 3840 px is drawn again too. Its window takes its shape, at most 720 × 540.
    const ik4 = await addWin(page, 'youtube-player');
    const photo = await drawPic(page, 4200, 2800, 'image/jpeg', { noise: 63, q: 0.92 });
    await picOpen(page, picFile('Class photo.jpg', photo, 'image/jpeg'), ik4);
    d = await picData(page, ik4);
    ok(!!d && /^data:image\/webp;base64,/.test(d.src) && d.w === 2560 && d.h === 1707 && d.bytes < photo.length && d.bytes === Buffer.from(String(d.src).split(',')[1] || '', 'base64').length,
      `a ${(photo.length / 1e6).toFixed(1)} MB photo, 4200 × 2800, is drawn again at 2560 × 1707 as a WebP of ${d && (d.bytes / 1e6).toFixed(2)} MB`);
    c = await contentOf(page, ik4);
    ok(Math.abs(c.w - 720) <= 2 && Math.abs(c.h - 480) <= 2, `its window takes its shape, at most 720 × 540 (${c.w} × ${c.h})`);
    const logo = await drawPic(page, 3200, 1600, 'image/png', { noise: 63, alpha: true });
    await picOpen(page, picFile('Logo.png', logo, 'image/png'), ik4);
    d = await picData(page, ik4);
    ok(!!d && /^data:image\/webp;base64,/.test(d.src) && d.w === 2560 && d.h === 1280, `a ${(logo.length / 1e6).toFixed(1)} MB PNG with transparency is drawn again at 2560 as a WebP, which keeps the transparency (${d && String(d.src).slice(0, 22)}, ${d && d.w + ' × ' + d.h})`);
    c = await contentOf(page, ik4);
    ok(Math.abs(c.w - 720) <= 2 && Math.abs(c.h - 360) <= 2, `and the window takes the new picture’s shape (${c.w} × ${c.h})`);
    // A WebP still over 1.2 MB is made again at a lower quality, as a JPEG is.
    const confetti = await drawPic(page, 2560, 1280, 'image/png', { noise: 255, alpha: true });
    await picOpen(page, picFile('Confetti.png', confetti, 'image/png'), ik4);
    d = await picData(page, ik4);
    const webp9 = await page.evaluate(async b64 => {
      const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), x => x.charCodeAt(0))], { type: 'image/png' }));
      const cv = document.createElement('canvas'); cv.width = 2560; cv.height = 1280;
      const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, 2560, 1280);
      return (await new Promise(r => cv.toBlob(r, 'image/webp', 0.9))).size;
    }, confetti.toString('base64'));
    ok(!!d && d.name === 'Confetti.png' && /^data:image\/webp/.test(d.src) && webp9 > 1.2e6 && d.bytes < webp9 * 0.9, `with transparency, a picture still over 1.2 MB is saved at a lower quality (${d && (d.bytes / 1e6).toFixed(2)} MB, not ${(webp9 / 1e6).toFixed(2)} MB)`);
    // Transparency only at the edges, a few pixels of a large picture: rounded corners, a thin clear border. Kept clear.
    for (const [name, w, h, o] of [['Card.png', 2400, 1600, { noise: 31, round: 24 }], ['Sticker.png', 1600, 1200, { noise: 31, margin: 4 }]]) {
      const buf = await drawPic(page, w, h, 'image/png', o);
      await picOpen(page, picFile(name, buf, 'image/png'), ik4);
      d = await picData(page, ik4);
      const a = d && d.src ? await alphaAt(page, d.src, 1, 1) : 255;
      ok(!!d && d.name === name && !/^data:image\/jpeg/.test(d.src) && a < 128, `a ${(buf.length / 1e6).toFixed(1)} MB PNG clear only at its edges (${o.round ? 'rounded corners' : 'a 4 px border'}) stays clear there (${d && String(d.src).slice(0, 22)}, corner alpha ${a})`);
    }
    // Far taller or wider than the window's box: the window stays within 720 × 540, at its least size across, and the
    // whole picture shows inside it.
    for (const [name, w, h] of [['Timeline.png', 300, 2400], ['Banner.png', 3000, 200]]) {
      await picOpen(page, picFile(name, await drawPic(page, w, h, 'image/png'), 'image/png'), ik4);
      c = await contentOf(page, ik4); L = await picLook(page, ik4);
      ok(((await picData(page, ik4)) || {}).name === name && c.w <= 722 && c.h <= 542 && (Math.abs(c.w - 160) <= 2 || Math.abs(c.h - 120) <= 2) && fits(L).inside && fits(L).touches,
        `a ${w} × ${h} picture: its window stays within 720 × 540 (${c.w} × ${c.h}), the whole picture inside it`);
    }
    const banner = await drawPic(page, 4000, 300, 'image/jpeg', { q: 0.7 });
    await picOpen(page, picFile('Banner.jpg', banner, 'image/jpeg'), ik4);
    d = await picData(page, ik4);
    ok(!!d && banner.length <= 1048576 && d.w === 2560 && d.h === 192, `a small file (${Math.round(banner.length / 1e3)} KB) wider than 3840 px is drawn again at 2560 (${d && d.w + ' × ' + d.h})`);
    await page.evaluate(ik => window.__board21.setMaximized(ik, true), ik4); await page.waitForTimeout(400);
    await picOpen(page, picFile('Map.jpg', kinds[0][1], 'image/jpeg'), ik4);
    ok((await contentOf(page, ik4)).max, 'a picture opened in a window that fills the board leaves it filling the board');
    await page.evaluate(ik => window.__board21.setMaximized(ik, false), ik4); await page.waitForTimeout(400);
    await page.screenshot({ path: OUT + 'picture-kinds.png' });

    // Reload: the same pictures, the same setting.
    await ytChoose(page, 'Crop to fill', ik2);
    const before2 = (await picData(page, ik2)).src;
    await page.reload(); await boardUp(page);
    ok(await eventually(async () => (await picLook(page, ik2)).src === before2 && (await picLook(page, ik2)).pic), 'a reload shows the same picture');
    ok((await picConf(page, ik2) || {}).fit === 'fill' && fits(await picLook(page, ik2)).covers, 'and keeps Crop to fill');

    // A file it can't show, in Русский: the message in the window's language.
    const RU = wordsOf('youtube-player', 'ru'), ik7 = await addWin(page, 'youtube-player');
    ok(await setLanguage(page, ik7, 'ru'), 'a Player switches to Русский from its menu');
    await picOpen(page, picFile('notes.png', Buffer.from('These are my notes, not a picture.'), 'image/png'), ik7, RU.t('pic.type'));
    ok((await picLook(page, ik7)).err === RU.t('pic.type'), `Русский: “${RU.t('pic.type')}”`);
    // A picture that takes a while says so in Русский. Its menu stays English, and with a picture showing, a file it can't
    // show is a toast on the board, in English.
    await picWin(page, ik7).locator('html').evaluate(() => { const make = window.createImageBitmap; window.createImageBitmap = (...a) => new Promise(r => setTimeout(r, 1500)).then(() => make.apply(window, a)); });
    await picWin(page, ik7).locator('#file').setInputFiles(picFile('Slow.png', small, 'image/png'));
    ok(await eventually(async () => await picWin(page, ik7).locator('#wait').textContent() === RU.t('pic.wait'), 1300), `while a picture takes a while, the window says “${RU.t('pic.wait')}”`);
    ok(await eventually(async () => (await picLook(page, ik7)).pic) && await picMenu(page, ik7) === 'Select file… | Paste link | — | ✓ Whole picture | Crop to fill | — | Remove picture', `then the picture shows, and its menu stays English (${await picMenu(page, ik7)})`);
    await picWin(page, ik7).locator('#file').setInputFiles(picFile('notes.png', Buffer.from('These are my notes, not a picture.'), 'image/png'));
    ok(await eventually(async () => await page.locator('.toast', { hasText: PMSG.type }).count() > 0) && (await picLook(page, ik7)).pic && (await picData(page, ik7) || {}).name === 'Slow.png',
      'with a picture showing, a file it can’t show is a toast on the board, in English, and the picture stays');
    // A picture that takes a while to open: after a moment the window says so, with no buttons showing first.
    const ik6 = await addWin(page, 'youtube-player');
    await picWin(page, ik6).locator('html').evaluate(() => { const make = window.createImageBitmap; window.createImageBitmap = (...a) => new Promise(r => setTimeout(r, 1500)).then(() => make.apply(window, a)); });
    await picWin(page, ik6).locator('#file').setInputFiles(picFile('Slow.png', small, 'image/png'));
    const waiting = () => picWin(page, ik6).locator('html').evaluate(() => { const w = document.getElementById('wait'), box = document.querySelector('#ask .box'); return { text: w ? w.textContent : null, shown: !!w && w.offsetHeight > 0, role: w && w.getAttribute('role'), box: getComputedStyle(box).visibility }; }).catch(() => ({}));
    await page.waitForTimeout(150);
    const soon = await waiting();
    ok(await eventually(async () => { const x = await waiting(); return x.text === 'Opening…' && x.shown && x.role === 'status' && x.box === 'hidden'; }, 1300) && !soon.shown && soon.box === 'hidden',
      `while a picture takes a while, the window says “Opening…” after a moment, with no buttons showing (at first: ${JSON.stringify(soon)})`);
    ok(await eventually(async () => (await picLook(page, ik6)).pic) && (await waiting()).text === '', 'then the picture shows, and “Opening…” goes');

    // Dark: the empty window and the space around and behind a picture follow the theme.
    await openSettings(page); await page.click('#settings [data-act="theme"][data-val="dark"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    const ik5 = await addWin(page, 'youtube-player');
    L = await picLook(page, ik5);
    ok(L.ask && L.around === 'rgb(30, 30, 30)', `dark: an empty window is dark (${L.around})`);
    await ytChoose(page, 'Whole picture', ik2);
    L = await picLook(page, ik2);
    ok(L.around === 'rgb(30, 30, 30)' && L.behind === 'rgba(0, 0, 0, 0)', `dark: around a picture is dark, and nothing is behind it: the window’s color shows through (${L.around} / ${L.behind})`);
    await page.screenshot({ path: OUT + 'picture-dark.png' });
    await openSettings(page); await page.click('#settings [data-act="theme"][data-val="light"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);

    // A video and a picture take each other's place. History keeps videos and slides only, never a picture.
    await page.evaluate(P => window.__board21.focusWin(P), P); await page.waitForTimeout(200);
    await ytChoose(page, 'Remove picture', P);
    L = await picLook(page); d = await ytData(page);
    ok(L.ask && !L.pic && L.paste === 'Paste link' && !!d && d.videoId === null && !d.picture && await picMenu(page) === '',
      `Remove picture: the empty window comes back, saved with no picture (${JSON.stringify(d)})`);
    await ytShow(page, `https://youtu.be/${VID}`, P);
    ok(await eventually(async () => (await ytLook(page, P)).player), 'a video in its place shows');
    await picOpen(page, picFile('Map.jpg', kinds[0][1], 'image/jpeg'), P);
    d = await ytData(page);
    ok((await picLook(page)).pic && !!d && d.videoId === null && !d.source && d.picture && d.picture.name === 'Map.jpg' && (await ytLook(page, P)).frames === 0,
      `a picture over the video: the picture shows, the video goes, and nothing plays behind it (${JSON.stringify(Object.assign({}, d, { picture: d && d.picture && d.picture.name }))})`);
    let hist = await ytHistory(page, P);
    ok(!!hist && hist.length === 1 && !hist[0].startsWith('✓') && d.history.length === 1 && d.history[0].videoId === VID, `History lists the video, unchecked, and no picture (${JSON.stringify(hist)})`);
    ok(await ytPick(page, hist[0], P) && await eventually(async () => (await ytLook(page, P)).player) && !(await picData(page)) && !(await picLook(page)).pic, 'the video from History takes the picture’s place');
    await ytChoose(page, 'Remove video', P);
    await ytShow(page, `https://docs.google.com/presentation/d/${S1}/edit`, P);
    ok(await eventually(async () => (await ytLook(page, P)).player) && await page.evaluate(P => Math.abs((window.__board21.state.wins.get(P).rt.ratio || 0) - 16 / 9) < 0.01, P), 'slides lock the window to 16:9');
    await picOpen(page, picFile('Map.jpg', kinds[0][1], 'image/jpeg'), P);
    hist = await ytHistory(page, P);
    ok((await picLook(page)).pic && await page.evaluate(P => !window.__board21.state.wins.get(P).rt.ratio, P) && !/Lock 16:9 shape/.test(await picMenu(page)) && hist.length === 2 && hist.every(h => !h.startsWith('✓')),
      `a picture over the slides: no 16:9 lock, no Lock 16:9 shape, and History still lists just the video and the slides (${JSON.stringify(hist)})`);
    await picOpen(page, picFile('Field trip.png', small, 'image/png'), P);
    ok((await ytHistory(page, P)).length === 2 && ((await ytData(page)).history || []).length === 2, 'another picture: History still has two');

    // Reset: empty, nothing saved. Delete: the records go.
    await page.evaluate(ik => window.__board21.resetWin(ik), ik2); await page.waitForTimeout(800);
    ok(await eventually(async () => (await picLook(page, ik2)).ask) && await ytData(page, ik2) === null && await picConf(page, ik2) === null, 'Reset: the window is empty, and its picture and setting are gone');
    await page.evaluate(ik => window.__board21.deleteInstance(ik, { history: false }), ik3); await page.waitForTimeout(800);
    const keys = await page.evaluate(async ik => (await window.__board21.store.getAll()).map(r => r.key).filter(k => k.endsWith(':' + ik)), ik3);
    ok(!keys.length, `deleting a window deletes its picture (${keys.join(', ')})`);

    // The widget dev window: the page opened on its own runs in a real board window, and a picture opens there.
    const dev = await ctx.newPage(); dev.on('pageerror', e => errors.push('[dev] ' + e.message));
    await dev.goto(BASE + 'widgets/youtube-player/index.html'); await dev.waitForTimeout(3000);
    const devBoard = dev.mainFrame().childFrames()[0], devPic = devBoard && devBoard.childFrames()[0];
    ok(!!devPic && await devPic.evaluate(() => document.getElementById('paste').textContent === 'Paste link' && Board21.context.host === 'dev').catch(() => false), 'in the widget dev window, it runs in a real board window');
    if (devPic) await devPic.locator('#file').setInputFiles(picFile('Dev.png', small, 'image/png')).catch(() => {});
    ok(!!devPic && await eventually(() => devPic.evaluate(() => !document.getElementById('pic').hidden && document.getElementById('img').naturalWidth === 64).catch(() => false)), 'and a picture opened there shows');
    await dev.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Player: SVG drawings, drawn as a picture (Picture…, Paste, pasted and dropped on the board and on a window; no script runs and nothing is fetched; 2560 px on the long side from its size, its viewBox or neither; text in a foreignObject; too big, broken, SVGZ)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['clipboard-read', 'clipboard-write'] });
    const asked = []; ctx.on('request', r => asked.push(r.url()));
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    // A drawing as an app saves one: a blue left half and a yellow circle on nothing, with what must never run or load
    // (a script, onload, a stylesheet and pictures from elsewhere).
    const PROBE = BASE + '__svg-probe/';
    const drawing = (size, more = '') => Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ${size} onload="top.__svgRan = (top.__svgRan || 0) + 1">
<script>top.__svgRan = (top.__svgRan || 0) + 1; parent.postMessage({ b21: 1, type: 'toast', text: 'The SVG ran' }, '*');</script>
<style>@import url("${PROBE}style.css"); rect { fill: #2563eb; }</style>
<rect x="0" y="0" width="50%" height="100%"/><circle cx="50%" cy="50%" r="20%" fill="#fde68a"/>
<image href="${PROBE}photo.png" xlink:href="${PROBE}photo2.png" x="0" y="0" width="10%" height="10%"/>${more}
</svg>`);
    // One pixel of a saved picture (a data: URL), at a fraction of its width and height: [r, g, b, a].
    const pixel = (src, fx, fy) => page.evaluate(async ([src, fx, fy]) => {
      const i = new Image(); i.src = src; await i.decode();
      const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
      return Array.from(g.getImageData(Math.floor(fx * c.width), Math.floor(fy * c.height), 1, 1).data);
    }, [src, fx, fy]);
    const near = (px, rgb) => !!px && px[3] > 240 && rgb.every((v, k) => Math.abs(px[k] - v) <= 12);
    const raster = s => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(s || '');
    const ran = async ik => (await page.evaluate(() => window.__svgRan || 0)) + (await picWin(page, ik).locator('html').evaluate(() => window.__svgRan || 0).catch(() => 0));
    const fetched = () => asked.filter(u => u.includes('__svg-probe'));

    // Picture… takes SVG.
    const ik = await addWin(page, 'youtube-player');
    const accept = await picWin(page, ik).locator('#file').getAttribute('accept');
    ok(/image\/svg\+xml/.test(accept) && /\.svg\b/.test(accept) && !/heic|svgz/i.test(accept), `Picture… lists SVG drawings, with the five kinds of picture (${accept})`);
    const svg1 = drawing('width="400" height="300"');
    await picOpen(page, picFile('Water cycle.svg', svg1, 'image/svg+xml'), ik);
    let d = await picData(page, ik), L = await picLook(page, ik);
    ok(!!d && raster(d.src) && d.w === 2560 && d.h === 1920 && L.pic && L.nw === 2560 && L.nh === 1920 && !L.err,
      `Picture…: a 400 × 300 SVG opens as a picture, drawn at 2560 × 1920 and saved as one, never as SVG (${d && String(d.src).slice(0, 23)}, ${d && d.w} × ${d && d.h}${L.err ? ', ' + L.err : ''})`);
    ok(!!d && d.name === 'Water cycle.svg' && L.alt === 'Water cycle' && d.bytes === Buffer.from(String(d.src).split(',')[1] || '', 'base64').length, `its name and alt text come from the file’s name (${d && d.name}, “${L.alt}”)`);
    const [mid, left, right] = d ? [await pixel(d.src, 0.5, 0.5), await pixel(d.src, 0.1, 0.5), await pixel(d.src, 0.9, 0.5)] : [];
    ok(near(mid, [253, 230, 138]) && near(left, [37, 99, 235]) && !!right && right[3] < 10 && /^data:image\/(webp|png)/.test(d.src),
      `it is the drawing: the yellow circle in the middle, blue on the left, and see-through where it draws nothing, so saved as a WebP, or a PNG where WebP can’t be made (${JSON.stringify([mid, left, right])})`);
    ok(await ran(ik) === 0 && await page.locator('.toast', { hasText: 'The SVG ran' }).count() === 0 && !fetched().length,
      `nothing in it ran (its script and onload) and nothing was fetched (its stylesheet and pictures from elsewhere: ${fetched().join(', ') || 'none'})`);

    // Its size: width and height, else its viewBox (also where they're percentages), else 300 × 150. Always 2560 on its long side.
    for (const [size, w, h, what] of [
      ['viewBox="0 0 30 60"', 1280, 2560, 'a viewBox and no size'],
      ['width="100%" height="100%" viewBox="0 0 400 100"', 2560, 640, 'a size in percent, and a viewBox'],
      ['width="10cm" height="5cm"', 2560, 1280, 'a size in centimetres'],
      ['width="200" viewBox="0 0 100 50"', 2560, 1280, 'a width and a viewBox'],
      ['width="16" height="16"', 2560, 2560, 'a 16 × 16 icon'],
      ['', 2560, 1280, 'no size and no viewBox (taken as 300 × 150)'],
      ['viewBox="0 0 10000 10"', 2560, 3, 'a viewBox 1000 times wider than tall']]) {
      await picOpen(page, picFile('Shape.svg', drawing(size), 'image/svg+xml'), ik);
      d = await picData(page, ik); L = await picLook(page, ik);
      const c = await contentOf(page, ik);
      ok(!!d && raster(d.src) && d.w === w && d.h === h && !L.err && c.w <= 722 && c.h <= 542 && c.w >= 158 && c.h >= 118,
        `${what}: drawn at ${w} × ${h} (${d && d.w} × ${d && d.h}${L.err ? ', ' + L.err : ''}), its window within 720 × 540 (${c.w} × ${c.h})`);
    }
    // Text in a foreignObject, as diagram apps write it.
    await picOpen(page, picFile('Diagram.svg', drawing('width="300" height="200"', '<foreignObject x="0" y="0" width="100%" height="40%"><div xmlns="http://www.w3.org/1999/xhtml" style="font: 30px sans-serif">Evaporation</div></foreignObject>'), 'image/svg+xml'), ik);
    d = await picData(page, ik); L = await picLook(page, ik);
    ok(!!d && d.name === 'Diagram.svg' && raster(d.src) && d.w === 2560 && !L.err, `a drawing with text in a foreignObject (as diagram apps make) opens too (${d && d.name}${L.err ? ', ' + L.err : ''})`);
    // Saved as UTF-16 with its byte order mark (Windows' "Unicode"), accents and all; known by its content too.
    const utf16 = (buf, be) => {
      const b = Buffer.from(buf.toString('utf8').replace('encoding="UTF-8"', 'encoding="UTF-16"'), 'utf16le');
      if (be) b.swap16();
      return Buffer.concat([Buffer.from(be ? [0xfe, 0xff] : [0xff, 0xfe]), b]);
    };
    const accents = drawing('width="400" height="300"', '<text x="10" y="290" font-size="12">Été à l’école</text>');
    for (const [name, buf, type, what] of [['Été.svg', utf16(accents), 'image/svg+xml', 'UTF-16, little-endian'], ['École.svg', utf16(accents, true), 'image/svg+xml', 'UTF-16, big-endian'],
      ['Diagram', utf16(accents), '', 'UTF-16, with no .svg in its name and no type']]) {
      await picOpen(page, picFile(name, buf, type), ik);
      d = await picData(page, ik); L = await picLook(page, ik);
      const [m2, l2] = d ? [await pixel(d.src, 0.5, 0.5), await pixel(d.src, 0.1, 0.5)] : [];
      ok(!!d && d.name === name && raster(d.src) && d.w === 2560 && d.h === 1920 && near(m2, [253, 230, 138]) && near(l2, [37, 99, 235]) && !L.err,
        `an SVG saved as ${what} opens, drawn (${d && d.name}, ${d && d.w} × ${d && d.h}${L.err ? ', ' + L.err : ''}${(await page.locator('.toast').allTextContents()).map(t => '; ' + t).join('')})`);
    }

    // Too big, broken, compressed (SVGZ): turned away kindly in an empty window, nothing saved. Then a good one.
    const ik2 = await addWin(page, 'youtube-player');
    for (const [name, buf, say] of [
      ['Huge.svg', drawing('width="400" height="300"', '<!--' + 'x'.repeat(5.3e6) + '-->'), PMSG.svgBig],
      ['Broken.svg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect></svg>'), PMSG.svgBroken],
      ['Water cycle.svgz', require('zlib').gzipSync(svg1), PMSG.svgBroken]]) {
      await picOpen(page, picFile(name, buf, 'image/svg+xml'), ik2, say);
      L = await picLook(page, ik2);
      ok(L.ask && !L.pic && L.err === say && await picData(page, ik2) === null, `${name} (${(buf.length / 1e6).toFixed(2)} MB): “${L.err}”, and nothing is saved`);
    }
    await picOpen(page, picFile('Water cycle.svg', svg1, 'image/svg+xml'), ik2);
    ok((await picLook(page, ik2)).pic && !(await picLook(page, ik2)).err, 'a good drawing after that shows, and the message goes');

    // Pasted on the board (Ctrl+V), dropped on the board and on a Player showing a picture, and Paste in its menu.
    const count = async () => (await picWins(page)).length, newest = async () => (await picWins(page)).slice(-1)[0].ik;
    let n = await count();
    await page.mouse.click(30, 330);
    await sendFiles(page, page, 'paste', [picFile('', svg1, 'image/svg+xml')]);
    ok(await eventually(async () => await count() === n + 1 && raster(((await picData(page, await newest())) || {}).src)), 'Ctrl+V on the board with an SVG opens a Player with it drawn');
    d = await picData(page, await newest());
    ok(!!d && d.w === 2560 && d.h === 1920 && d.name === '' && (await picLook(page, await newest())).alt === 'Picture', `a pasted drawing has no name of its own (“${(await picLook(page, await newest())).alt}”)`);
    n = await count();
    await sendFiles(page, page, 'drop', [picFile('Map.svg', drawing('viewBox="0 0 30 60"'), 'image/svg+xml')], { x: 700, y: 400 });
    ok(await eventually(async () => await count() === n + 1 && ((await picData(page, await newest())) || {}).h === 2560), 'an SVG dropped on the board opens in a Player, drawn');
    await sendFiles(page, ik2, 'drop', [picFile('Leaf.svg', drawing('width="16" height="16"'), 'image/svg+xml')], { x: 20, y: 20 });
    ok(await eventually(async () => ((await picData(page, ik2)) || {}).name === 'Leaf.svg' && raster(((await picData(page, ik2)) || {}).src)), 'an SVG dropped on a Player showing a picture goes into that window, drawn');
    const copied = await page.evaluate(async svg => { await navigator.clipboard.write([new ClipboardItem({ 'image/svg+xml': new Blob([svg], { type: 'image/svg+xml' }) })]); return (await navigator.clipboard.read()).map(i => i.types.join(' ')).join(', '); }, svg1.toString()).catch(e => 'not written: ' + e.message);
    await ytChoose(page, 'Paste link', ik2).catch(() => page.keyboard.press('Escape'));
    ok(/image\/svg\+xml/.test(copied) && await eventually(async () => raster(((await picData(page, ik2)) || {}).src) && ((await picData(page, ik2)) || {}).w === 2560 && ((await picData(page, ik2)) || {}).name === ''),
      `with only an SVG on the clipboard (${copied}), Paste in the menu draws it (${(await picLook(page, ik2)).err || 'no message'})`);
    ok(await ran(ik2) === 0 && await page.locator('.toast', { hasText: 'The SVG ran' }).count() === 0 && !fetched().length, `and still nothing ran or was fetched (${fetched().join(', ') || 'none'})`);
    await page.screenshot({ path: OUT + 'picture-svg.png' });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Player: pictures saved as WebP (smaller than the JPEG before, a second smaller try, JPEG where WebP can’t be made; see-through pictures as before), and see-through pictures on the window’s own color, light and dark', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const ik = await addWin(page, 'youtube-player');
    // A still drawn again at w × h as the release before saved it: opaque, a JPEG at 0.85, or the smaller of that and
    // 0.72 where it was over 1.2 MB; see-through, a WebP at 0.9 or 0.75. Or at one type and quality (q).
    const encode = (buf, w, h, type, q, clear) => page.evaluate(async ([b64, w, h, type, q, clear]) => {
      const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), x => x.charCodeAt(0))]));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: clear }); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, w, h);
      const enc = q => new Promise(r => c.toBlob(r, type, q));
      if (q) return (await enc(q)).size;
      const hi = type === 'image/jpeg' ? 0.85 : 0.9, lo = type === 'image/jpeg' ? 0.72 : 0.75;
      const a = await enc(hi); if (a.size <= 1200000) return a.size;
      const b = await enc(lo); return Math.min(a.size, b.size);
    }, [buf.toString('base64'), w, h, type, q || 0, !!clear]);
    const kb = n => Math.round(n / 1e3) + ' KB';

    // A photo: WebP, smaller than the JPEG the release before made from it.
    const photo = await drawPic(page, 4200, 2800, 'image/jpeg', { noise: 15, q: 0.92 });
    await picOpen(page, picFile('Class photo.jpg', photo, 'image/jpeg'), ik);
    let d = await picData(page, ik);
    const jpegBefore = await encode(photo, 2560, 1707, 'image/jpeg');
    ok(!!d && /^data:image\/webp;base64,/.test(d.src) && d.w === 2560 && d.h === 1707 && d.bytes < jpegBefore && d.bytes === Buffer.from(String(d.src).split(',')[1] || '', 'base64').length,
      `a ${(photo.length / 1e6).toFixed(1)} MB photo, 4200 × 2800, is saved as a WebP at 2560 × 1707: ${d && kb(d.bytes)}, where the JPEG before was ${kb(jpegBefore)} (${d && String(d.src).slice(0, 23)})`);
    console.log(`  (the photo: WebP ${d && kb(d.bytes)}, JPEG before ${kb(jpegBefore)}: ${d && Math.round(100 - 100 * d.bytes / jpegBefore)}% smaller)`);
    ok(!!d && d.bytes === await encode(photo, 2560, 1707, 'image/webp', 0.85), `at quality 0.85 (${d && kb(d.bytes)})`);
    // Still over 1.2 MB at 0.85: made again at 0.72, as the JPEG was.
    const grain = await drawPic(page, 4200, 2800, 'image/jpeg', { noise: 255, q: 0.9 });
    await picOpen(page, picFile('Sand.jpg', grain, 'image/jpeg'), ik);
    d = await picData(page, ik);
    const w85 = await encode(grain, 2560, 1707, 'image/webp', 0.85), w72 = await encode(grain, 2560, 1707, 'image/webp', 0.72);
    ok(!!d && d.name === 'Sand.jpg' && /^data:image\/webp/.test(d.src) && w85 > 1.2e6 && d.bytes === Math.min(w85, w72) && d.bytes < w85,
      `a photo still over 1.2 MB as a WebP at 0.85 (${kb(w85)}) is made again at 0.72 (${d && kb(d.bytes)})`);
    // See-through: as before, a WebP at 0.9.
    const logo = await drawPic(page, 3200, 1600, 'image/png', { noise: 63, alpha: true });
    await picOpen(page, picFile('Logo.png', logo, 'image/png'), ik);
    d = await picData(page, ik);
    const logoBefore = await encode(logo, 2560, 1280, 'image/webp', 0, true);
    ok(!!d && d.name === 'Logo.png' && /^data:image\/webp/.test(d.src) && d.bytes === logoBefore && await alphaAt(page, d.src, 10, 10) < 10,
      `a see-through picture is saved as before: a WebP at 0.9, still clear where it was (${d && kb(d.bytes)}, before ${kb(logoBefore)})`);

    // A browser that can't make a WebP (it gives a PNG instead): the photo is a JPEG as before, a see-through picture a PNG.
    await picWin(page, ik).locator('html').evaluate(() => { const tb = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (cb, type, q) { return tb.call(this, cb, type === 'image/webp' ? 'image/png' : type, q); }; });
    await picOpen(page, picFile('Class photo.jpg', photo, 'image/jpeg'), ik);
    d = await picData(page, ik);
    ok(!!d && /^data:image\/jpeg;base64,/.test(d.src) && d.w === 2560 && d.bytes === jpegBefore, `where WebP can’t be made, a photo is a JPEG, as before (${d && String(d.src).slice(0, 23)}, ${d && kb(d.bytes)})`);
    await picOpen(page, picFile('Logo.png', logo, 'image/png'), ik);
    d = await picData(page, ik);
    ok(!!d && d.name === 'Logo.png' && /^data:image\/png;base64,/.test(d.src) && await alphaAt(page, d.src, 10, 10) < 10, `and a see-through picture a PNG (${d && String(d.src).slice(0, 22)})`);

    // A see-through picture shows the window's own color behind it, light and dark: no white backing.
    const clear = await drawPic(page, 240, 180, 'image/png', { alpha: true });   // (its top-left quarter clear)
    const ik2 = await addWin(page, 'youtube-player');
    await picOpen(page, picFile('Clip art.png', clear, 'image/png'), ik2);
    // One pixel of the screen.
    const screenPx = async (x, y) => page.evaluate(async b64 => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return Array.from(g.getImageData(0, 0, 1, 1).data).slice(0, 3); },
      (await page.screenshot({ clip: { x: Math.round(x), y: Math.round(y), width: 1, height: 1 } })).toString('base64'));
    for (const theme of ['light', 'dark']) {
      await openSettings(page); await page.click(`#settings [data-act="theme"][data-val="${theme}"]`); await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      await page.evaluate(ik => window.__board21.focusWin(ik), ik2); await page.waitForTimeout(200);
      const L = await picLook(page, ik2), fr = await page.locator(`.win[data-ikey="${ik2}"] iframe`).boundingBox();
      const px = await screenPx(fr.x + L.box.x + L.box.w * 0.2, fr.y + L.box.y + L.box.h * 0.2), win = (L.around.match(/\d+/g) || []).slice(0, 3).map(Number);
      ok(L.behind === 'rgba(0, 0, 0, 0)' && px.every((v, k) => Math.abs(v - win[k]) <= 2) && (theme === 'light' || px.some(v => v < 200)),
        `${theme}: where the picture is see-through, the window’s own color shows (${JSON.stringify(px)}, the window ${L.around}; behind the picture ${L.behind})`);
      await page.screenshot({ path: OUT + `picture-see-through-${theme}.png` });
    }
    await openSettings(page); await page.click('#settings [data-act="theme"][data-val="light"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Player: pictures pasted and dropped on the board (Ctrl+V, after tapping a widget, Notes keeps its paste, an empty Player, text, Paste link in the menu, locked windows, drops on the board and on windows, kiosk, offline)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['clipboard-read', 'clipboard-write'] });
    await ctx.addInitScript(() => { window.showOpenFilePicker = undefined; });   // (Select file… then uses its file input, whose dialog a test can answer)
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const small = await drawPic(page, 90, 60, 'image/png'), tall = await drawPic(page, 60, 90, 'image/png');
    const count = async () => (await picWins(page)).length;
    const board = () => page.evaluate(() => window.__board21.boundsRect());
    const centre = ik => page.evaluate(ik => { const r = window.__board21.state.insts.get(ik).rect; return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }, ik);
    const newest = async () => { const w = await picWins(page); return w.length ? w[w.length - 1].ik : null; };
    const tapBoard = () => page.mouse.click(30, 330);   // (the empty board, at its left edge)
    // A new, empty Player (never one closed earlier, which has its picture).
    const freshPic = p => p.evaluate(async () => { const ik = window.__board21.openWidget('youtube-player', { fresh: true }); await new Promise(r => setTimeout(r, 900)); return ik; });
    const P = 'youtube-player:1';

    // Ctrl+V on the board: a new Player, in the middle of the board, in front and selected.
    await copyPic(page, small);
    await tapBoard();
    await page.keyboard.press('Control+V');
    ok(await eventually(async () => ((await picData(page, P)) || {}).w === 90), 'Ctrl+V on the board opens a Player with the picture copied');
    await page.waitForTimeout(300);
    let L = await picLook(page);
    const b = await board(), m = await centre(P), c1 = await contentOf(page, P);
    ok(L.pic && L.nw === 90 && L.alt === 'Picture' && ((await picData(page)) || {}).name === '', `it shows, named “Picture” for a screen reader (a pasted picture has no name of its own: ${L.alt})`);
    ok(Math.abs(m.x - (b.x + b.w / 2)) < 40 && Math.abs(m.y - (b.y + b.h * 0.42)) < 40 && Math.abs(c1.w - 360) <= 2 && Math.abs(c1.h - 240) <= 2 && await page.evaluate(() => window.__board21.state.focused) === 'youtube-player:1',
      `in the middle of the board, where new windows open, in the picture’s shape, in front and selected (${Math.round(m.x)}, ${Math.round(m.y)} on ${b.w} × ${b.h}; ${c1.w} × ${c1.h})`);
    await page.screenshot({ path: OUT + 'picture-pasted.png' });
    // Again: another new window. A closed Player isn't used: it keeps its own picture.
    await tapBoard(); await page.keyboard.press('Control+V');
    ok(await eventually(async () => await count() === 2), 'pasting again opens a second window');
    await page.evaluate(P => window.__board21.closeWin(P, { quiet: true }), P); await page.waitForTimeout(400);
    await copyPic(page, tall);
    await tapBoard(); await page.keyboard.press('Control+V');
    ok(await eventually(async () => await count() === 3), 'with a Player closed, a paste still opens a new one');
    ok(await eventually(async () => ((await picData(page, await newest())) || {}).w === 60), 'the new one has the new picture');
    const shut = (await picWins(page)).find(w => w.ik === P);
    ok(shut && !shut.open && ((await picData(page, P)) || {}).w === 90, 'the closed one keeps its own picture');

    // After tapping a widget (the keyboard goes to its window): Ctrl+V still opens a Player. In Notes, the
    // paste is the note's.
    const timer = await addWin(page, 'timer');
    await page.frameLocator(`.win[data-ikey="${timer}"] iframe`).locator('body').click({ position: { x: 5, y: 5 } }).catch(() => {});
    let n = await count();
    await page.keyboard.press('Control+V');
    ok(await eventually(async () => await count() === n + 1), 'after tapping a Timer, Ctrl+V opens a Player (the widget passes the paste to the board)');
    const note = await addNote(page, 'Spelling words');
    n = await count();
    const nf = page.frame({ name: 'b21-board:' + note });
    if (await nf.isVisible('#view')) await nf.click('#view');
    await nf.focus('#t');
    await page.keyboard.press('Control+V'); await page.waitForTimeout(1200);
    ok(await count() === n && await noteOf(page, note) === 'Spelling words', 'in Notes, Ctrl+V is the note’s: no Player');
    // An empty Player that has the keyboard takes the picture itself; one with a picture leaves it to the board.
    const empty = await freshPic(page);
    await picWin(page, empty).locator('body').click({ position: { x: 5, y: 5 } }).catch(() => {});
    n = await count();
    await page.keyboard.press('Control+V');
    ok(await eventually(async () => ((await picData(page, empty)) || {}).w === 60) && await count() === n, 'in an empty Player, the picture goes into that window');
    await picWin(page, empty).locator('body').click({ position: { x: 5, y: 5 } }).catch(() => {});
    await page.keyboard.press('Control+V');
    ok(await eventually(async () => await count() === n + 1), 'in a Player with a picture, Ctrl+V opens a new one');
    // An empty Player tapped on its title bar takes a picture pasted then, and one dropped on that title bar.
    const onBar = async ik => { const r = await page.locator(`.win[data-ikey="${ik}"] .win-title`).boundingBox(); return { x: Math.round(r.x + r.width * 0.7), y: Math.round(r.y + r.height / 2) }; };
    for (const how of ['paste', 'drop']) {
      const e = await freshPic(page), at = await onBar(e);
      n = await count();
      if (how === 'paste') { await page.mouse.click(at.x, at.y); await page.keyboard.press('Control+V'); } else await sendFiles(page, page, 'drop', [picFile('Frog.png', small, 'image/png')], at);
      ok(await eventually(async () => ((await picData(page, e)) || {}).w === (how === 'paste' ? 60 : 90)) && await count() === n, `an empty Player: a picture ${how === 'paste' ? 'pasted after tapping its title bar' : 'dropped on its title bar'} goes into it (${await count() - n} new)`);
    }
    // Words on the clipboard: nothing new. (A video link opens a Player: its own suite.)
    await copyText(page, 'Spelling words');
    n = await count();
    await tapBoard(); await page.keyboard.press('Control+V'); await page.waitForTimeout(1000);
    ok(await count() === n, 'pasting text on the board opens nothing');

    // On a touch screen, the Player's tile brings back a closed Player with its picture. Paste link in its menu puts the
    // clipboard's picture in place of the old one, or says what to do.
    await copyPic(page, tall);
    await page.click('.picker-btn.left'); await page.waitForTimeout(250); await page.click('[data-widget="youtube-player"]');
    ok(await eventually(async () => (await picLook(page, P)).pic) && ((await picData(page, P)) || {}).w === 90, 'the Player’s tile brings back the closed Player, with its picture');
    const menuPaste = (ik = P) => ytChoose(page, 'Paste link', ik).catch(() => page.keyboard.press('Escape'));
    await menuPaste();
    ok(await eventually(async () => ((await picData(page, P)) || {}).w === 60), 'Paste link in the menu puts the clipboard’s picture in its place');
    await copyText(page, 'Spelling words');
    await menuPaste();
    ok(await eventually(async () => await page.locator('.toast', { hasText: VMSG.none }).count() > 0) && ((await picData(page, P)) || {}).w === 60, 'with words on the clipboard, it says what to copy, and the picture stays');
    await ctx.clearPermissions();
    await page.locator('.toast').evaluateAll(ts => ts.forEach(t => t.remove())).catch(() => {});
    await menuPaste();
    ok(await eventually(async () => await page.locator('.toast', { hasText: PMSG.blocked }).count() > 0, 4000), 'when the browser won’t let 21Board see the clipboard, it says so');
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    // An SVG and a PNG on the clipboard, as a drawing app may copy: Paste uses the PNG.
    const both = await page.evaluate(async b64 => {
      const png = new Blob([Uint8Array.from(atob(b64), x => x.charCodeAt(0))], { type: 'image/png' }), svg = new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="90" height="60"/>'], { type: 'image/svg+xml' });
      await navigator.clipboard.write([new ClipboardItem({ 'image/svg+xml': svg, 'image/png': png })]);
      return (await navigator.clipboard.read()).map(i => i.types.join(' ')).join(', ');
    }, small.toString('base64')).catch(e => 'not written: ' + e.message);
    await menuPaste();
    ok(/image\/svg\+xml/.test(both) && await eventually(async () => ((await picData(page, P)) || {}).w === 90 && /^data:image\/png/.test(((await picData(page, P)) || {}).src)),
      `with an SVG and a PNG on the clipboard (${both}), Paste uses the PNG`);

    // Locked: no new window, and the board says it's locked.
    await lockBoard(page, 'widgets');
    n = await count();
    await copyPic(page, small);
    await tapBoard(); await page.keyboard.press('Control+V'); await page.waitForTimeout(800);
    ok(await count() === n && await page.locator('.toast', { hasText: 'The board is locked.' }).count() > 0, 'locked: a paste opens nothing, and the board says it’s locked');
    n = await count();
    await sendFiles(page, page, 'drop', [picFile('Frog.png', small, 'image/png')], { x: 300, y: 300 }); await page.waitForTimeout(800);
    ok(await count() === n, 'nor does a drop');
    await unlockBoard(page);

    // Drops on the board: a window for each picture, where they were dropped. A file that isn't one opens nothing.
    // (The left half of the board is cleared first: the Timer and the note move to the right.)
    for (const k of (await picWins(page)).filter(w => w.open).map(w => w.ik)) await page.evaluate(ik => window.__board21.closeWin(ik, { quiet: true }), k);
    await page.evaluate(iks => { const B = window.__board21, v = B.boundsRect(); iks.forEach((ik, j) => { const r = B.state.insts.get(ik).rect; B.setRect(ik, Object.assign({}, r, { x: v.x + v.w - r.w - 40, y: v.y + 40 + j * (v.h / 2) })); }); }, [timer, note]);
    await page.waitForTimeout(400);
    n = await count();
    const took = await sendFiles(page, page, 'drop', [picFile('Frog.png', small, 'image/png'), picFile('Dance.gif', FIXTURE('picture-animated.gif'), 'image/gif'), picFile('list.txt', Buffer.from('words'), 'text/plain')], { x: 260, y: 260 });
    ok(took && await eventually(async () => await count() === n + 2), `dropping two pictures and a text file on the board opens two Players (${await count() - n})`);
    const dropped = (await picWins(page)).slice(-2).map(w => w.ik), bb = await board();
    ok(await eventually(async () => ((await picData(page, dropped[0])) || {}).name === 'Frog.png' && ((await picData(page, dropped[1])) || {}).name === 'Dance.gif'), 'each with its picture');
    await page.waitForTimeout(300);
    const at = await page.evaluate(() => { const Z = window.__board21.zoom; return { x: (260 - Z.ox) / Z.s, y: (260 - Z.oy) / Z.s }; });
    const rs = await page.evaluate(iks => iks.map(ik => window.__board21.state.insts.get(ik).rect), dropped), cs = rs.map(r => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 }));
    const apart = rs[0].x + rs[0].w <= rs[1].x || rs[1].x + rs[1].w <= rs[0].x || rs[0].y + rs[0].h <= rs[1].y || rs[1].y + rs[1].h <= rs[0].y;
    ok(Math.hypot(cs[0].x - at.x, cs[0].y - at.y) < 40 && apart && Math.hypot(cs[1].x - at.x, cs[1].y - at.y) < 600 && cs.every(q => q.x < bb.x + bb.w / 2),
      `where they were dropped, in their pictures’ shapes: the first there, the next beside it (${cs.map(q => Math.round(q.x) + ',' + Math.round(q.y)).join(' ')}; dropped at ${Math.round(at.x)},${Math.round(at.y)})`);
    await sendFiles(page, page, 'drop', [picFile('drawing.svg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="90" height="60"><rect width="45" height="60" fill="#2563eb"/></svg>'), 'image/svg+xml')], { x: 900, y: 500 });
    ok(await eventually(async () => /^data:image\/(webp|png);base64,/.test(((await picData(page, await newest())) || {}).src) && ((await picData(page, await newest())) || {}).w === 2560), 'an SVG dropped on the board opens in a window, drawn as a picture');
    // On a window: a Player showing a picture takes it; any other keeps its page, and the board opens the picture beside it.
    n = await count();
    const onPic = await sendFiles(page, dropped[0], 'drop', [picFile('Tall.png', tall, 'image/png')], { x: 20, y: 20 });
    ok(onPic && await eventually(async () => ((await picData(page, dropped[0])) || {}).name === 'Tall.png') && await count() === n, 'dropped on a Player showing a picture, the picture goes into that window');
    const onNote = await sendFiles(page, note, 'drop', [picFile('Frog.png', small, 'image/png')], { x: 20, y: 20 });
    ok(onNote && await eventually(async () => await count() === n + 1), 'dropped on a Notes window, the board opens a Player for it');
    ok(await page.frame({ name: 'b21-board:' + note }).evaluate(() => /widgets\/notes\/index\.html$/.test(location.pathname)).catch(() => false) && await noteOf(page, note) === 'Spelling words', 'and the note stays as it was (the browser doesn’t open the file in its place)');
    // A .21board file dropped on a window: the board asks how to import it, as when it is dropped on the board.
    const file21 = Buffer.from(JSON.stringify(await page.evaluate(() => window.__board21.buildExport('template'))));
    await sendFiles(page, note, 'drop', [picFile('Class.21board', file21, '')], { x: 20, y: 20 });
    ok(await eventually(async () => /Import “Class”/.test(await page.locator('#modal.open').innerText().catch(() => ''))), 'a .21board file dropped on a window asks how to import it, as on the board');
    await page.locator('#modal.open .btn', { hasText: 'Cancel' }).click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(300);
    // Several pictures dropped on a Player: a window for each, as on the board. That window keeps its own.
    n = await count();
    const three = await sendFiles(page, dropped[0], 'drop', [picFile('a.png', small, 'image/png'), picFile('b.png', tall, 'image/png'), picFile('c.png', small, 'image/png')], { x: 20, y: 20 });
    ok(three && await eventually(async () => await count() === n + 3) && ((await picData(page, dropped[0])) || {}).name === 'Tall.png', `three pictures dropped on a Player open a window each (${await count() - n}), and it keeps its own picture`);
    ok(await eventually(async () => (await Promise.all((await picWins(page)).slice(-3).map(async w => ((await picData(page, w.ik)) || {}).name))).join() === 'a.png,b.png,c.png'), 'each with its picture');
    // More than 10 pictures at once, on the board or on a window: 10 open, and the board says to drop the rest again.
    for (const [where, label] of [[page, 'on the board'], [note, 'on a window']]) {
      for (const w of (await picWins(page)).filter(w => w.open)) await page.evaluate(ik => window.__board21.deleteInstance(ik, { history: false }), w.ik);
      await page.locator('.toast').evaluateAll(ts => ts.forEach(t => t.remove())).catch(() => {});
      n = await count();
      await sendFiles(page, where, 'drop', Array.from({ length: 12 }, (_, i) => picFile(`p${i + 1}.png`, small, 'image/png')), { x: where === page ? 500 : 20, y: where === page ? 400 : 20 });
      ok(await eventually(async () => await count() === n + 10) && await eventually(async () => await page.locator('.toast', { hasText: 'Opened 10 files. Drop the rest again.' }).count() > 0),
        `12 pictures dropped ${label}: 10 open, and the board says “Opened 10 files. Drop the rest again.” (${await count() - n})`);
    }
    for (const w of (await picWins(page)).filter(w => w.open)) await page.evaluate(ik => window.__board21.deleteInstance(ik, { history: false }), w.ik);

    // A widget uploaded in Developer mode is sealed off: a paste in it isn't passed on.
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]');
    fs.writeFileSync(OUT + 'picture-sealed.html', '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Sealed</title><script type="application/json" id="board21-widget">{"id":"sealed","name":"Sealed","window":{"width":300,"height":200}}</script></head><body style="height:100vh;margin:0">sealed</body></html>');
    await page.setInputFiles('#widget-input', OUT + 'picture-sealed.html');
    ok(await eventually(() => page.evaluate(() => { const w = window.__board21.state.wins.get('dev-sealed:1'); return !!w && w.connected; })), 'a widget file uploaded in Developer mode opens');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await copyPic(page, small);
    n = await count();
    await page.frameLocator('.win[data-ikey="dev-sealed:1"] iframe').locator('body').click({ position: { x: 20, y: 20 } }).catch(() => {});
    await page.keyboard.press('Control+V'); await page.waitForTimeout(1200);
    ok(await count() === n, 'a paste in a widget uploaded in Developer mode isn’t passed on: no Player');

    // Kiosk mode: Select file… and Ctrl+V work there too.
    const k = await ctx.newPage(); k.on('pageerror', e => errors.push('[kiosk] ' + e.message));
    await k.goto(BASE + '?kiosk=yes'); await boardUp(k);
    const kk = await freshPic(k);
    const [kc] = await Promise.all([k.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null), picWin(k, kk).locator('#select').click({ timeout: 3000 }).catch(() => {})]);
    ok(!!kc, 'kiosk: Select file… shows the file dialog (ChromeOS’s Files)');
    if (kc) await kc.setFiles(picFile('Kiosk.png', small, 'image/png'));
    ok(await eventually(async () => (await picLook(k, kk)).pic), 'and the picture shows');
    n = (await picWins(k)).length;
    await copyPic(k, tall); await k.mouse.click(30, 330); await k.keyboard.press('Control+V');
    ok(await eventually(async () => (await picWins(k)).length === n + 1), 'kiosk: Ctrl+V opens a Player');
    await k.close();

    // Offline: a picture still opens and pastes.
    if (stamped()) {
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 }).catch(() => {});
      await ctx.setOffline(true);
      await page.reload(); await boardUp(page);
      n = await count();
      await copyPic(page, small); await tapBoard(); await page.keyboard.press('Control+V');
      ok(await eventually(async () => await count() === n + 1 && (await picLook(page, await newest())).pic), 'offline: a pasted picture opens and shows');
      await ctx.setOffline(false);
    } else ok(false, STAMPED);
    // With Settings › Classroom › Default widget language on Русский, a picture pasted on the board opens in Русский.
    await openSettings(page, ['widget-language']); await page.click('#settings [data-act="widget-language"][data-val="ru"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    n = await count();
    await copyPic(page, small); await tapBoard(); await page.keyboard.press('Control+V');
    ok(await eventually(async () => await count() === n + 1 && (await picLook(page, await newest())).pic), 'Русский as the default: a pasted picture opens');
    const ruPic = await newest(), ruFrame = frameNamed(page, ruPic), ruAlt = (await picLook(page, ruPic)).alt;
    ok(!!ruFrame && ruFrame.name() === `b21-board:${ruPic};ru` && ruAlt === wordsOf('youtube-player', 'ru').t('pic.alt'), `and its window is in Русский, the picture named ${ruAlt} (${ruFrame && ruFrame.name()})`);
    await openSettings(page, ['widget-language']); await page.click('#settings [data-act="widget-language"][data-val="en"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Player: pictures in two tabs, export and import, Board history (each picture kept once: what one version costs), going back and putting back', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const a = await ctx.newPage(), b = await ctx.newPage();
    const errors = []; a.on('pageerror', e => errors.push('[A] ' + e.message)); b.on('pageerror', e => errors.push('[B] ' + e.message));
    await a.goto(BASE); await boardUp(a); await b.goto(BASE); await boardUp(b);
    const ik = await addWin(a, 'youtube-player');
    const photo = await drawPic(a, 1400, 1000, 'image/jpeg', { noise: 15, q: 0.85 });
    await picOpen(a, picFile('Volcano.jpg', photo, 'image/jpeg'), ik);
    const pic = ((await picData(a, ik)) || {}).src || '';
    ok(pic.length > 1000 && await eventually(async () => (await picLook(b, ik)).src === pic), `the other tab shows the same picture (${Math.round(pic.length / 1e3)} KB as content)`);
    const rect = p => p.evaluate(ik => JSON.stringify(window.__board21.state.insts.get(ik).rect), ik);
    ok(await eventually(async () => await rect(a) === await rect(b)), 'and the window has the picture’s shape there too');
    await ytChoose(b, 'Crop to fill', ik);
    ok(await eventually(async () => ((await picConf(a, ik)) || {}).fit === 'fill'), 'Crop to fill in one tab is Crop to fill in the other');
    await ytChoose(b, 'Remove picture', ik);
    ok(await eventually(async () => (await picLook(a, ik)).ask), 'Remove picture in one tab empties the window in the other');
    await picOpen(a, picFile('Volcano.jpg', photo, 'image/jpeg'), ik);
    ok(await eventually(async () => (await picLook(b, ik)).src === pic), 'a picture opened again shows in both');

    // Export and import: a full backup carries the picture, a template leaves it out (Crop to fill stays).
    const full = await a.evaluate(() => window.__board21.buildExport('full')), tpl = await a.evaluate(() => window.__board21.buildExport('template'));
    const fi = full.instances.find(i => i.widgetId === 'youtube-player'), ti = tpl.instances.find(i => i.widgetId === 'youtube-player');
    ok(!!fi && fi.data && fi.data.picture && fi.data.picture.src === pic && fi.data.picture.name === 'Volcano.jpg' && (fi.config || {}).fit === 'fill', 'a full export carries the picture in the window’s content');
    ok(!!ti && ti.data === null && (ti.config || {}).fit === 'fill', 'a template leaves the picture out (a picture may show the class), and keeps Crop to fill');
    fs.writeFileSync(OUT + 'picture-board.21board', JSON.stringify(full));
    const ctx2 = await browser.newContext({ viewport: { width: 1366, height: 768 } }), c = await ctx2.newPage();
    c.on('pageerror', e => errors.push('[C] ' + e.message));
    await c.goto(BASE); await boardUp(c);
    await c.setInputFiles('#import-input', OUT + 'picture-board.21board');
    await c.locator('#modal.open .btn', { hasText: 'Replace this page' }).click({ timeout: 5000 }).catch(() => {});
    ok(await eventually(async () => (await picLook(c, ik)).src === pic && (await picLook(c, ik)).pic), 'importing it on another device shows the picture');
    await ctx2.close();

    // Board history: each picture is kept once. One version costs what the page costs without its pictures.
    const H = () => a.evaluate(async () => {
      const BH = window.__board21.history, all = s => BH.tx([s], 'readonly', (o, set) => { const q = o[s].getAll(); q.onsuccess = () => set(q.result); });
      const metas = await all('meta'), photos = await all('photo'), bodies = await all('body');
      return { metas: metas.map(m => ({ id: m.id, bytes: m.bytes, pics: m.pics || null, wins: m.wins })), pics: photos.filter(p => /^pic-/.test(p.key)).map(p => ({ key: p.key, size: (p.data || '').length })),
        bodies: bodies.map(x => ({ id: x.id, size: JSON.stringify(x.exp).length, src: ((x.exp.instances.find(i => i.widgetId === 'youtube-player') || { data: null }).data || {}).picture || null })) };
    });
    const v1 = await a.evaluate(() => window.__board21.history.save('With the volcano'));
    await a.evaluate(ik => window.__board21.setRect(ik, Object.assign({}, window.__board21.state.insts.get(ik).rect, { x: 60, y: 60 })), ik); await a.waitForTimeout(600);
    const v2 = await a.evaluate(() => window.__board21.history.save('Moved'));
    let h = await H();
    const m1 = h.metas.find(x => x.id === v1), m2 = h.metas.find(x => x.id === v2), b1 = h.bodies.find(x => x.id === v1);
    ok(!!v1 && !!v2 && v1 !== v2 && h.pics.length === 1 && h.pics[0].size === pic.length && m1 && m2 && m1.bytes < 20000 && m2.bytes < 20000 && JSON.stringify(m1.pics) === JSON.stringify([h.pics[0].key]),
      `Board history keeps the picture once (${Math.round(pic.length / 1e3)} KB), however many versions show it; each version costs ${m1 && m1.bytes} and ${m2 && m2.bytes} bytes`);
    console.log(`  (Board history: one version of this page costs ${m1 && m1.bytes} bytes, its ${Math.round(pic.length / 1e3)} KB picture once: ${h.pics.length} kept)`);
    ok(!!b1 && b1.size < 20000 && b1.src && b1.src.src && b1.src.src.b21pic === (h.pics[0] || {}).key, `a version names its picture ({ "b21pic": key }) instead of holding it (${b1 && JSON.stringify(b1.src).slice(0, 80)})`);
    ok((m1 && m1.wins[ik] && m1.wins[ik][5]) === 'Volcano.jpg', `the version’s list of windows shows the picture’s name, not its data (${m1 && m1.wins[ik] && m1.wins[ik][5]})`);
    const back = await a.evaluate(id => window.__board21.history.get(id).then(r => r.body.exp.instances.find(i => i.widgetId === 'youtube-player').data.picture.src), v1);
    ok(back === pic, 'reading a version gives its picture back whole');
    // Tidying board history (2 s after each version) reads no picture: their sizes are in their keys.
    const read = await a.evaluate(async () => {
      const got = [], getAll = IDBObjectStore.prototype.getAll, get = IDBObjectStore.prototype.get;
      const watch = (r, store) => { if (store === 'photo') r.addEventListener('success', () => [].concat(r.result || []).forEach(x => { if (x && /^pic-/.test(x.key)) got.push(x.key); })); return r; };
      IDBObjectStore.prototype.getAll = function (...x) { return watch(getAll.apply(this, x), this.name); };
      IDBObjectStore.prototype.get = function (...x) { return watch(get.apply(this, x), this.name); };
      try { await window.__board21.history.prune(); } finally { IDBObjectStore.prototype.getAll = getAll; IDBObjectStore.prototype.get = get; }
      return got;
    });
    h = await H();
    ok(read.length === 0 && h.pics.length === 1, `tidying board history reads no picture (${read.length} read), and keeps the one its versions name (${h.pics.length})`);
    // Going back after Remove picture, and putting back a deleted window.
    await ytChoose(a, 'Remove picture', ik);
    await a.evaluate(id => window.__board21.history.restore(id), v1);
    ok(await eventually(async () => (await picLook(a, ik)).src === pic && (await picLook(b, ik)).src === pic), 'going back to a version brings the picture back, in both tabs');
    await a.evaluate(ik => window.__board21.deleteInstance(ik, { history: false }), ik); await a.waitForTimeout(600);
    await a.evaluate(([id, ik]) => window.__board21.history.putBack(id, ik), [v1, ik]);
    ok(await eventually(async () => (await picLook(a, ik)).src === pic), 'putting back a deleted window brings its picture');
    // Versions deleted: the picture goes with the last one that named it.
    await a.evaluate(() => window.__board21.history.clearBoard());
    h = await H();
    ok(h.pics.length === 0, `deleting the page’s versions deletes the picture they kept (${h.pics.length} left)`);
    // A wide picture's window, shorter than a video's 200 px, keeps its size: closed and opened again, and in a file.
    const strip = await addWin(a, 'youtube-player');
    await picOpen(a, picFile('Strip.png', await drawPic(a, 1600, 400, 'image/png'), 'image/png'), strip);
    const sizeOf = () => a.evaluate(() => { const B = window.__board21, k = Array.from(B.state.insts.keys()).find(k => ((B.state.data.get(k) || {}).picture || {}).name === 'Strip.png'), r = k && B.state.insts.get(k).rect; return r ? [Math.round(r.w), Math.round(r.h)] : null; });
    const s0 = await sizeOf();
    await a.evaluate(ik => window.__board21.closeWin(ik, { quiet: true }), strip); await a.waitForTimeout(400);
    await a.evaluate(() => window.__board21.openWidget('youtube-player')); await a.waitForTimeout(1200);
    const s1 = await sizeOf();
    await a.evaluate(f => window.__board21.applyImport(f, 'replace'), await a.evaluate(() => window.__board21.buildExport('full'))); await a.waitForTimeout(1500);
    const s2 = await sizeOf();
    ok(!!s0 && s0[1] - 40 < 200 && JSON.stringify(s1) === JSON.stringify(s0) && JSON.stringify(s2) === JSON.stringify(s0),
      `a wide picture’s window, under 200 px tall, keeps its size closed and opened again, and in a file (${JSON.stringify([s0, s1, s2])})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Player: pictures in Board Sync on two devices (a picture added on the laptop shows on the smartboard, changed on both: the later one wins, Crop to fill, Remove picture, the picture inside the device file)', async (browser) => {
    const errors = [];
    const A = await syncDev(browser, 'the laptop', errors), B = await syncDev(browser, 'the smartboard', errors);
    const ik = await addWin(A.p, 'youtube-player');
    const one = await drawPic(A.p, 120, 90, 'image/png'), two = await drawPic(A.p, 90, 120, 'image/jpeg', { q: 0.8 }), three = FIXTURE('picture-animated.gif');
    const url = (buf, type) => `data:${type};base64,${buf.toString('base64')}`;
    await picOpen(A.p, picFile('One.png', one, 'image/png'), ik);
    await linkFolder(A.p); await deliver(A.p, B.p); await linkFolder(B.p); await exchange(A, B);
    const wid = await A.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik), ikB = await ikOf(B.p, wid);
    ok(!!ikB && await eventually(async () => (await picLook(B.p, ikB)).src === url(one, 'image/png')), 'the smartboard shows the picture added on the laptop');
    const own = await ownJSON(A.p), inFile = own && JSON.stringify(own).includes(url(one, 'image/png'));
    ok(inFile, `a picture under 32 KB as content travels inside the laptop’s file in the folder (${own ? Math.round(JSON.stringify(own).length / 1e3) + ' KB' : 'no file'})`);
    // Changed on both before they synced: the later one wins, on both, with no copy.
    await picOpen(B.p, picFile('Two.jpg', two, 'image/jpeg'), ikB); await syncNow(B.p); await B.p.waitForTimeout(1500);
    await picOpen(A.p, picFile('Three.gif', three, 'image/gif'), ik); await A.p.waitForTimeout(300); await syncNow(A.p);
    await exchange(A, B); await A.p.waitForTimeout(800);
    const wins = async d => (await winList(d.p)).filter(x => x.widgetId === 'youtube-player');
    const sa = await picLook(A.p, ik), sb = await picLook(B.p, ikB);
    ok(sa.src === url(three, 'image/gif') && sb.src === url(three, 'image/gif') && (await wins(A)).length === 1 && (await wins(B)).length === 1,
      `a picture changed on both devices: the later one shows on both, and no copy is kept (laptop ${sa.src.slice(0, 20)}, smartboard ${sb.src.slice(0, 20)})`);
    await ytChoose(B.p, 'Crop to fill', ikB); await B.p.waitForTimeout(300); await syncNow(B.p); await exchange(A, B);
    ok(await eventually(async () => ((await picConf(A.p, ik)) || {}).fit === 'fill'), 'Crop to fill reaches the other device');
    await ytChoose(A.p, 'Remove picture', ik); await A.p.waitForTimeout(300); await syncNow(A.p); await exchange(A, B);
    ok(await eventually(async () => (await picLook(B.p, ikB)).ask), 'Remove picture reaches the other device');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await A.c.close(); await B.c.close();
  }],
  ['Player: a saved Picture window opens as a Player (a board at start, on two pages, open, closed and filling the board, a pin and its window; a file, Replace and Add, and a pin in it; a template; Board history’s list, Go back and Put back; nothing named image after a start; no Old Picture, in Developer mode too; one Board Sync brings mid-session)', async (browser) => {
    const errors = [];
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const url = buf => 'data:image/png;base64,' + buf.toString('base64');
    const one = await drawPic(page, 120, 90, 'image/png'), two = await drawPic(page, 90, 120, 'image/png');
    const PIC = (buf, name) => ({ src: url(buf), w: 120, h: 90, name, bytes: buf.length });
    const players = p => p.evaluate(() => Array.from(window.__board21.state.insts.entries()).filter(([k]) => k.startsWith('youtube-player:')).map(([k, i]) => Object.assign({ k }, i)));
    const picOf = (p, ik) => p.evaluate(ik => { const d = window.__board21.state.data.get(ik); return d && d.picture ? d.picture.src : null; }, ik);
    const near = (r, x, y, w, h) => !!r && Math.abs(r.x - x) <= 1 && Math.abs(r.y - y) <= 1 && Math.abs(r.w - w) <= 1 && Math.abs(r.h - h) <= 1;

    // Records as an older release saved them, put in before the board starts again: on page 1 a Player already there,
    // an open Picture window in Español, Crop to fill, and a pinned one; on page 2 a closed one that fills the board.
    const b1 = await page.evaluate(() => window.__board21.state.boardId);
    await page.evaluate(() => window.__board21.pages.create({ end: true, name: 'Two' })); await page.waitForTimeout(800);
    const b2 = await page.evaluate(() => window.__board21.state.boardId);
    await page.evaluate(b => window.__board21.pages.go(b), b1); await page.waitForTimeout(800);
    const C1 = 1794460416170, C2 = C1 + 1000, C3 = C1 + 2000;
    const rec = (key, value) => ({ key, type: key.split(':')[0], rev: Date.now(), updatedAt: Date.now(), by: 'older', value });
    await page.goto(BASE + 'sw.js');   // (the board closed, so nothing of it writes meanwhile)
    await page.evaluate(recs => new Promise((res, rej) => {
      const o = indexedDB.open('21Board');
      o.onerror = () => rej(o.error);
      o.onsuccess = () => { const t = o.result.transaction('records', 'readwrite'), s = t.objectStore('records'); for (const r of recs) s.put(r); t.oncomplete = () => { o.result.close(); res(); }; t.onerror = () => rej(t.error); };
    }), [
      rec(`inst:${b1}:youtube-player:1`, { widgetId: 'youtube-player', n: 1, open: true, rect: { x: 100, y: 100, w: 480, h: 310 }, z: 2, maximized: false, createdAt: 1, wid: 'youtube-player@1' }),
      rec(`inst:${b1}:image:1`, { widgetId: 'image', n: 1, open: true, rect: { x: 900, y: 300, w: 400, h: 340 }, z: 9, maximized: false, createdAt: C1, wid: `image@${C1}`, language: 'es' }),
      rec(`data:${b1}:image:1`, PIC(one, 'Volcano.png')), rec(`conf:${b1}:image:1`, { fit: 'fill' }),
      rec(`inst:${b2}:image:1`, { widgetId: 'image', n: 1, open: false, rect: { x: 200, y: 200, w: 300, h: 265 }, z: 1, maximized: true, createdAt: C2, wid: `image@${C2}` }),
      rec(`data:${b2}:image:1`, PIC(two, '')),
      rec('pin:image:1', { widgetId: 'image', n: 1, wid: `image@${C3}`, name: 'Field trip', rect: { x: 0, y: 0, w: 360, h: 310 }, open: false, z: 0, maximized: false, createdAt: C3 }),
      rec('pdata:image:1', PIC(two, 'Trip.png')), rec('pconf:image:1', { fit: 'whole' }),
      rec(`inst:${b1}:image:1000`, { widgetId: 'image', n: 1000, open: true, rect: { x: 1500, y: 150, w: 360, h: 310 }, z: 5, maximized: false, createdAt: C3 + 1, wid: `image@${C3 + 1}`, pin: `image@${C3}` })
    ]);
    await page.goto(BASE); await boardUp(page);

    await part('A board at start', async () => {
      const recs = await page.evaluate(async () => Object.fromEntries((await window.__board21.store.getAll()).map(r => [r.key, r.value])));
      const p2 = recs[`inst:${b1}:youtube-player:2`], d2 = recs[`data:${b1}:youtube-player:2`], c2 = recs[`conf:${b1}:youtube-player:2`], q1 = recs[`inst:${b2}:youtube-player:1`];
      ok(!!p2 && p2.open && p2.wid === `youtube-player@${C1}.image` && near(p2.rect, 900, 300, 400, 340) && p2.z === 9 && p2.language === 'es' && !!d2 && d2.picture && d2.picture.src === url(one) &&
        d2.picture.name === 'Volcano.png' && d2.videoId === null && !!c2 && c2.fit === 'fill',
        `after the start, the open Picture window is a Player in its place, at its size, in Español, the next number free, with its wid made by the rule, its picture, and Crop to fill (${JSON.stringify([p2, c2])})`);
      ok(!!q1 && !q1.open && q1.maximized && q1.wid === `youtube-player@${C2}.image` && ((recs[`data:${b2}:youtube-player:1`] || {}).picture || {}).src === url(two),
        `on page 2, the closed one is a closed Player, filling the board as it did, with its picture (${JSON.stringify(q1)})`);
      const pinKey = Object.keys(recs).find(k => /^pin:youtube-player:/.test(k)), pin = pinKey && recs[pinKey], pw = Object.entries(recs).find(([k, v]) => k.startsWith(`inst:${b1}:youtube-player:`) && v.pin);
      ok(!!pin && pin.wid === `youtube-player@${C3}.image` && pin.name === 'Field trip' && ((recs['p' + pinKey.replace('pin:', 'data:')] || {}).picture || {}).src === url(two) &&
        (recs['p' + pinKey.replace('pin:', 'conf:')] || {}).fit === 'whole' && !!pw && pw[1].pin === pin.wid && pw[1].n >= 1000 && pw[1].open,
        `the Picture pin is a Player pin with the same name and picture, and its window shows it (${JSON.stringify([pinKey, pin, pw])})`);
      const left = Object.keys(recs).filter(k => /^(inst|data|conf):\d+:image:|^p(in|data|conf):image:/.test(k));
      ok(!left.length, `nothing is left with the image id (${left.join(', ')})`);
      ok(await eventually(async () => (await picLook(page, 'youtube-player:2')).src === url(one)), 'the Player shows the picture');
      const L = await picLook(page, 'youtube-player:2'), b = L.box || {};
      ok(b.x <= 0.5 && b.y <= 0.5 && b.x + b.w >= L.vw - 0.5 && b.y + b.h >= L.vh - 0.5 && frameNamed(page, 'youtube-player:2').name().endsWith(';es'), `cropped to fill, in Español (${JSON.stringify(b)} in ${L.vw} × ${L.vh})`);
      const r = await page.evaluate(() => window.__board21.state.insts.get('youtube-player:2').rect);
      ok(near(r, 900, 300, 400, 340), `and it keeps its place and size once its page has started (${JSON.stringify(r)})`);
      await page.screenshot({ path: OUT + 'picture-converted.png' });
      await page.click('.picker-btn.left'); await page.waitForTimeout(300);
      const tile = await page.evaluate(() => Array.from(document.querySelectorAll('#panel .widget-tile')).map(t => t.textContent.trim()).filter(n => /Field trip/.test(n)));
      ok(tile.length === 1, `the pin’s tile is in the Widget Picker (${tile.join(', ')})`);
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    });

    const PICW = (o = {}) => Object.assign({ widgetId: 'image', instance: 1, open: true, maximized: false, z: 20, rect: { x: 1500, y: 600, w: 360, h: 310 }, config: { fit: 'fill' }, data: PIC(one, 'Map.png'), createdAt: C1 + 5, wid: `image@${C1 + 5}` }, o);
    await part('A file, with a pin', async () => {
      const file = await page.evaluate(() => window.__board21.buildExport('full'));
      file.instances = file.instances.filter(i => i.widgetId !== 'youtube-player').concat([PICW(), PICW({ instance: 2, wid: 'image@77', createdAt: 77, data: null, config: null, pin: 'image@76', rect: { x: 100, y: 600, w: 300, h: 265 } })]);
      file.pinned = { instances: [{ widgetId: 'image', instance: 1, wid: 'image@76', name: 'Map pin', rect: { x: 0, y: 0, w: 300, h: 265 }, createdAt: 76, data: PIC(two, 'Pin.png'), config: { fit: 'fill' } }] };
      await page.evaluate(f => window.__board21.applyImport(f, 'replace'), file); await page.waitForTimeout(1500);
      let ps = await players(page);
      const t = ps.find(i => i.wid === `youtube-player@${C1 + 5}.image`), pw = ps.find(i => i.pin === 'youtube-player@76.image');
      ok(!!t && near(t.rect, 1500, 600, 360, 310) && await picOf(page, t.k) === url(one) && ((await picConf(page, t.k)) || {}).fit === 'fill' && !(await page.evaluate(() => Array.from(window.__board21.state.insts.values()).some(i => i.widgetId === 'image'))),
        `Replace this page with a file holding a Picture window: a Player in its place, with that wid, its picture, and Crop to fill (${JSON.stringify(t)})`);
      ok(!!pw && await eventually(async () => (await picLook(page, pw.k)).src === url(two)) && await page.evaluate(() => Array.from(window.__board21.pins.all ? window.__board21.pins.all() : []).some(p => p.inst.name === 'Map pin' && p.inst.widgetId === 'youtube-player')),
        `and its Picture pin is a Player pin, Map pin, whose window shows its picture (${JSON.stringify(pw)})`);
      const n0 = ps.length;
      await page.evaluate(f => window.__board21.applyImport(f, 'add'), { format: '21board', formatVersion: 1, kind: 'full', viewport: file.viewport, board: file.board, instances: [PICW({ rect: { x: 100, y: 100, w: 360, h: 310 } })] }); await page.waitForTimeout(1500);
      ps = await players(page);
      ok(ps.length === n0 + 1 && new Set(ps.map(i => i.wid)).size === ps.length && await picOf(page, ps[ps.length - 1].k) === url(one), `Add to this page adds a Player beside what's there, with a new wid and its picture (${ps.map(i => i.wid).join(', ')})`);
    });

    await part('A template', async () => {
      const tpl = await page.evaluate(() => window.__board21.buildExport('template'));
      tpl.instances = tpl.instances.filter(i => i.widgetId !== 'youtube-player').concat([PICW({ data: null })]);
      await page.evaluate(f => window.__board21.applyImport(f, 'replace'), tpl); await page.waitForTimeout(1500);
      const t = (await players(page)).find(i => near(i.rect, 1500, 600, 360, 310));
      ok(!!t && !t.pin && await picOf(page, t.k) === null && ((await picConf(page, t.k)) || {}).fit === 'fill' && await eventually(async () => (await picLook(page, t.k)).ask),
        `a template with a Picture window: an empty Player in its place, keeping Crop to fill (${JSON.stringify(t)})`);
    });

    await part('Board history', async () => {
      const exp = await page.evaluate(() => window.__board21.buildExport('full'));
      exp.instances = exp.instances.filter(i => i.widgetId !== 'youtube-player').concat([PICW({ wid: 'image@42', createdAt: 42 })]);
      await page.evaluate(exp => window.__board21.history.restore({ exp }), exp); await page.waitForTimeout(2500);
      let ps = await players(page);
      const g = ps.find(i => i.wid === 'youtube-player@42.image');
      ok(!!g && near(g.rect, 1500, 600, 360, 310) && await picOf(page, g.k) === url(one) && !(await page.evaluate(() => Array.from(window.__board21.state.insts.values()).some(i => i.widgetId === 'image'))),
        `going back to a version with a Picture window gives a Player with its picture (${ps.map(i => i.wid).join(', ')})`);
      // The same version as an older release kept it: its list of windows names the Picture window.
      const vid = await page.evaluate(async exp => {
        const B = window.__board21, H = B.history, b = B.state.boardId, at = Date.now() - 3600000, id = `${b}:${String(at).padStart(13, '0')}:older`;
        const meta = { v: 1, id, b, at, kind: 'manual', reason: null, label: 'Older', sig: 'older', uid: B.state.board.uid || null, name: B.state.board.name, bytes: 1, photo: null,
          thumb: H.thumbOf(exp), wins: H.winsOf(exp), target: null, beforeBig: false, keepUntil: 0, manual: true, folder: null, tab: 'older' };
        await H.tx(['meta', 'body'], 'readwrite', o => { o.meta.put(meta); o.body.put({ id, exp }); });
        await H.reload(); return id;
      }, exp);
      await openSettings(page);
      await page.click('#settings [data-act="hist-open"]'); await page.waitForSelector('#history.open .hist-row');
      await page.locator(`#history .hist-row[data-val="${vid}"]`).click(); await page.waitForSelector('#history-detail.open .inst');
      const rows = await page.$$eval('#history-detail.open .inst', els => els.map(e => [e.querySelector('b').textContent, e.querySelector('.meta span').textContent, e.querySelector('.pill').textContent]));
      ok(rows.some(([n, x, s]) => /^Player( \d+)?$/.test(n) && x === 'Map.png' && s !== 'Not on the board now') && !rows.some(([n, x]) => /Picture/.test(n) || x === 'Widget not installed'),
        `Board history lists the version’s Picture window as a Player, with its picture’s name, matched to the one on the board (${rows.map(r => r.join(' · ')).join(' | ')})`);
      const map = await page.$$eval('#history-detail.open .minimap g', gs => gs.map(g => [(g.querySelector('text') || {}).textContent || '', g.querySelector('rect').getAttribute('stroke')]));
      const pc = await page.evaluate(() => window.__board21.catalog().find(w => w.id === 'youtube-player').color);
      ok(map.some(([t, c]) => /^Player( \d+)?$/.test(t) && c === pc) && !map.some(([t]) => /image|Picture/.test(t)), `and its picture of the board draws it as a Player, in the Player’s color (${JSON.stringify(map)})`);
      for (let k = 0; k < 4 && await page.locator('#settings.open, #history.open, #history-detail.open').count(); k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
      // Put back: the Player gone, then put back from that version.
      await page.evaluate(ik => window.__board21.deleteInstance(ik, { history: false }), g.k); await page.waitForTimeout(600);
      await page.evaluate(([id, ik]) => window.__board21.history.putBack(id, ik), [vid, 'image:1']); await page.waitForTimeout(1500);
      ps = await players(page);
      const back = ps.find(i => i.wid === 'youtube-player@42.image');
      ok(!!back && await picOf(page, back.k) === url(one) && await eventually(async () => (await picLook(page, back.k)).src === url(one)), `Put back brings back that Picture window as a Player, with its picture (${ps.map(i => i.wid).join(', ')})`);
    });

    // Old Picture is gone, in Developer mode too: no tile, no widget, and no file of it kept for offline use.
    await part('No Old Picture', async () => {
      const files = (/const FILES = (\{[^}]*\})/.exec(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')) || [])[1] || '';
      ok(files.includes("'widgets/youtube-player/index.html'") && !files.includes("'widgets/image/"), `sw.js lists no file of Old Picture (${(files.match(/'widgets\/image\/[^']*'/g) || []).join(', ')})`);
      await openSettings(page, ['advanced']); await page.click('#settings [data-act="devmode"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      await page.click('.picker-btn.left'); await page.waitForTimeout(300);
      const got = await page.evaluate(() => ({ dev: window.__board21.state.settings.devMode === true, ids: window.__board21.catalog().map(w => w.id),
        tiles: Array.from(document.querySelectorAll('#panel .widget-tile'), t => [t.dataset.widget || '', t.textContent.trim()]) }));
      ok(got.dev && got.tiles.some(([id]) => id === 'youtube-player') && !got.tiles.some(([id, n]) => id === 'image' || /Old Picture/.test(n)) && !got.ids.includes('image'),
        `in Developer mode, the Widget Picker has no Old Picture tile, and the board has no image widget (${got.tiles.map(t => t[1]).join(', ')})`);
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    });

    // A Picture window that Board Sync brings mid-session, from a device on an older release (its records as a merge
    // writes them, another device's): it waits unseen with its records, as a 21Timer window does, and is a Player with
    // its picture and fit after the next start. Meanwhile Board Sync keeps its later change, as its Player's, and Board
    // history names it as its Player.
    await part('Board Sync brings one mid-session', async () => {
      const b = await page.evaluate(() => window.__board21.state.boardId), C = C1 + 9000, ik = 'image:1', was = errors.length, asked = [];
      page.on('request', r => { if (r.url().includes('/widgets/image/')) asked.push(r.url()); });
      const before = await page.evaluate(() => window.__board21.history.save('Before'));
      const keys = [`inst:${b}:${ik}`, `data:${b}:${ik}`, `conf:${b}:${ik}`];
      const vals = [{ widgetId: 'image', n: 1, open: true, rect: { x: 400, y: 150, w: 360, h: 310 }, z: 30, maximized: false, createdAt: C, wid: `image@${C}` }, PIC(one, 'Volcano.png'), { fit: 'fill' }];
      await page.evaluate(([keys, vals]) => {
        const B = window.__board21;
        return B.store.tx('readwrite', s => keys.forEach((key, i) => s.put({ key, type: key.split(':')[0], rev: Date.now() + 5, updatedAt: Date.now(), by: 'x', m: 1, value: vals[i] })))
          .then(() => B.store.getMany(keys)).then(r => B.applyMerged(keys, r));
      }, [keys, vals]);
      // (and a Board history version saved meanwhile names its picture, as it will its Player)
      const mid = await page.evaluate(async ([ik, keys]) => { const B = window.__board21, r = await B.store.getMany(keys), row = B.history.winsOf(await B.buildExport('full'))[ik];
        return { kept: r.every(x => x && x.value), held: B.state.insts.has(ik), shown: B.state.wins.has(ik) || !!document.querySelector(`.win[data-ikey="${ik}"]`), line: row ? row[5] : null,
          later: typeof B.laterOf === 'function' ? [B.laterOf('image'), B.laterOf('21timer')] : null }; }, [ik, keys]);
      await openSettings(page);
      await page.click('#settings [data-act="hist-open"]'); await page.waitForSelector('#history.open .hist-row');
      await page.locator(`#history .hist-row[data-val="${before}"]`).click(); await page.waitForSelector('#history-detail.open .hist-sum');
      const sum = await page.$$eval('#history-detail.open .hist-sum p', els => els.map(e => e.textContent.trim()));
      ok(sum.some(t => /^Compared with now: .*Player added/.test(t)) && !sum.some(t => /image|Picture/.test(t)), `meanwhile Board history names it as a Player (${sum.join(' | ')})`);
      for (let k = 0; k < 4 && await page.locator('#settings.open, #history.open, #history-detail.open').count(); k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
      await page.goto(BASE + 'sw.js'); await page.goto(BASE); await boardUp(page);   // (the next start)
      const recs = await page.evaluate(async () => Object.fromEntries((await window.__board21.store.getAll()).map(r => [r.key, r.value])));
      const p = (await players(page)).find(i => i.wid === `youtube-player@${C}.image`), d = p && recs[`data:${b}:${p.k}`], c = p && recs[`conf:${b}:${p.k}`];
      ok(errors.length === was && mid.kept && mid.held && !mid.shown && mid.line === 'Volcano.png' && !!mid.later && mid.later[0] === true && mid.later[1] === false && !asked.length &&
        !!p && !!d && !!d.picture && d.picture.src === url(one) && d.picture.name === 'Volcano.png' && !!c && c.fit === 'fill',
        `a Picture window Board Sync brings mid-session waits unseen, with its records, no page error, its picture’s name in Board history, and its Player’s later change; after the next start it is a Player with its picture and Crop to fill (${JSON.stringify({ mid, asked, p, fit: c, errors: errors.slice(was) })})`);
    });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  // ---- PDFs and Google files: the mock review's checks ----
  ['Player: PDFs (on the board and in a window: Select file…, dropped, and pasted; the PDFs icon and the chooser’s types; pages turned with ‹ and ›, the keys, the wheel, and a swipe; Whole page, Fit width, Show page toolbar, and Back to page 1, each closing the menu; the window’s shape; a full 1920 × 1080 board zoomed in; every message; the page saved in config; Widgets still work, Lock everything, and kiosk; Русский; History; light and dark; offline)', async (browser) => {
    const WATER = FIXTURE('water-cycle.pdf'), RU = wordsOf('youtube-player', 'ru'), errors = [], away = [];
    const ctx = await browser.newContext({ viewport: { width: 1408, height: 860 }, permissions: ['clipboard-read', 'clipboard-write'] });
    // (The device's chooser keeps what it was asked for, then is cancelled. Files come through the file input.)
    await ctx.addInitScript(() => { window.showOpenFilePicker = async o => { (top.__picks = top.__picks || []).push(JSON.stringify(o || {})); throw new DOMException('The user aborted a request.', 'AbortError'); }; });
    const page = await ctx.newPage(), origin = new URL(BASE).origin;
    page.on('pageerror', e => errors.push(e.message));
    // (Every request a Player or its PDF worker makes that leaves 21Board's own address.)
    page.on('request', r => { let fr = null; try { fr = r.frame(); } catch (e) { /* a worker */ } const u = r.url(); if (/^https?:/.test(u) && !u.startsWith(origin) && (!fr || /youtube-player/.test(fr.url()))) away.push(u); });
    await page.goto(BASE); await boardUp(page);
    const pdfFile = (name, buf = WATER) => picFile(name, buf, 'application/pdf');
    const shows = (ik, count, p = page) => eventually(async () => { const L = await pdfLook(p, ik); return L.count === count && L.drawn; }, 20000);
    const count = async (ik = k) => (await pdfLook(page, ik)).count;

    // ---- On the board: a PDF dropped, and one pasted, each opens a Player.
    let n = (await picWins(page)).length;
    await sendFiles(page, page, 'drop', [pdfFile('Water cycle.pdf')], { x: 700, y: 500 });
    ok(await eventually(async () => (await picWins(page)).length === n + 1, 10000), 'a PDF dropped on the board opens a Player');
    let k = (await picWins(page)).pop().ik;
    ok(await shows(k, '1 of 3') && ((await pdfData(page, k)) || {}).name === 'Water cycle.pdf', 'it shows page 1 of 3, and keeps the file’s name');
    await page.evaluate(ik => window.__board21.deleteInstance(ik, { history: false }), k); await page.mouse.click(700, 500);
    n = (await picWins(page)).length;
    await sendFiles(page, page, 'paste', [pdfFile('Water cycle.pdf')]);
    ok(await eventually(async () => (await picWins(page)).length === n + 1, 10000) && await shows((await picWins(page)).pop().ik, '1 of 3'), 'a PDF pasted on the board opens a Player');
    for (const w of await picWins(page)) await page.evaluate(ik => window.__board21.deleteInstance(ik, { history: false }), w.ik);

    // ---- In a window. The empty window names PDFs under Select file…, and its chooser and file input take them.
    k = await addWin(page, 'youtube-player');
    const f = picWin(page, k);
    const icons = await f.locator('#fileSrcs .src').evaluateAll(es => es.map(e => e.textContent.trim()));
    await f.locator('#select').click(); await page.waitForTimeout(300);
    const asked = JSON.parse((await page.evaluate(() => window.__picks || []))[0] || '{}'), types = JSON.stringify(asked.types || []), accept = await f.locator('#file').getAttribute('accept');
    ok(icons.join() === 'Pictures,Videos,PDFs' && /"application\/pdf":\[".pdf"\]/.test(types) && /application\/pdf/.test(accept) && /\.pdf\b/.test(accept), `the empty window names Pictures, Videos, and PDFs, and Select file… takes PDFs (${icons.join(', ')}; ${types})`);
    ok(await sendFiles(page, k, 'paste', [pdfFile('Water cycle.pdf')]) && await shows(k, '1 of 3') && ((await pdfData(page, k)) || {}).name === '',
      'Ctrl+V with a PDF on the empty window shows it there, with no name of its own');
    await f.locator('#file').setInputFiles(pdfFile('Water cycle.pdf'));
    ok(await eventually(async () => ((await pdfData(page, k)) || {}).name === 'Water cycle.pdf') && await shows(k, '1 of 3'), 'Select file…: page 1 of 3');
    let d = await pdfData(page, k);
    ok(!!d && d.name === 'Water cycle.pdf' && d.bytes === WATER.length && d.pages === 3 && d.src === 28 + 4 * Math.ceil(WATER.length / 3), `saved with the board, as a picture is (${JSON.stringify(d)})`);
    let L = await pdfLook(page, k), c = await contentOf(page, k);
    ok(Math.abs(L.page.w - L.area.w) < 2 && Math.abs(L.page.h - L.area.h) < 2 && Math.abs(Math.max(c.w / 720, c.h / 540) - 1) < 0.02 && L.bar,
      `the window takes the first page’s shape within 720 × 540, with the page toolbar under it (${c.w} × ${c.h}; page ${Math.round(L.page.w)} × ${Math.round(L.page.h)} in ${Math.round(L.area.w)} × ${Math.round(L.area.h)})`);
    ok(L.name === 'Water cycle' && L.alt === 'Page 1 of 3' && await f.locator('#pprev').getAttribute('aria-label') === 'Previous page' && await f.locator('#pnext').getAttribute('aria-label') === 'Next page',
      `screen readers hear the file’s name, “Page 1 of 3”, “Previous page”, and “Next page” (${L.name}, ${L.alt})`);
    ok(await picMenu(page, k) === 'Select file… | Paste link | — | Back to page 1 | — | ✓ Whole page | Fit width | — | ✓ Show page toolbar | — | Remove PDF' && await ytHistory(page, k) === null && !(await ytData(page, k)).history.length,
      `its menu, and History never lists a PDF (${await picMenu(page, k)})`);
    // Dropped on the window, and pasted there: it takes the place of the PDF showing.
    await sendFiles(page, k, 'drop', [pdfFile('Rain.pdf', makePdf(0, 'Rain', { pages: 2 }))]);
    ok(await shows(k, '1 of 2') && ((await pdfData(page, k)) || {}).name === 'Rain.pdf', 'a PDF dropped on the window takes its place');
    await f.locator('#file').setInputFiles(pdfFile('Water cycle.pdf')); await shows(k, '1 of 3');

    // ---- Turning pages. The page is saved in the window's settings: the PDF isn't saved again.
    await f.locator('html').evaluate(() => { window.__saves = 0; const real = Board21.save; Board21.save = function () { window.__saves++; return real.apply(this, arguments); }; });
    L = await pdfLook(page, k);
    ok(L.prevOff && !L.nextOff, '‹ is greyed out on the first page');
    await f.locator('#pnext').click(); await f.locator('#pnext').click();
    L = await pdfLook(page, k);
    ok(L.count === '3 of 3' && L.nextOff && !L.prevOff && L.alt === 'Page 3 of 3' && await eventually(async () => ((await picConf(page, k)) || {}).page === 3, 3000),
      `› twice: 3 of 3, › greyed out, and the page saved in config (${L.count}, ${L.nextOff}, ${L.prevOff}, ${L.alt}, ${JSON.stringify(await picConf(page, k))})`);
    await f.locator('#pprev').click();
    ok(await count() === '2 of 3', '‹: back to 2 of 3');
    await f.locator('#pcount').click();
    const press = async key => { await page.keyboard.press(key); await page.waitForTimeout(150); return (await count()).split(' ')[0]; };
    const keys = []; for (const key of ['ArrowRight', 'ArrowLeft', 'End', 'Home', 'PageDown', 'PageUp', 'Space']) keys.push(await press(key));
    ok(keys.join() === '3,2,3,1,2,1,2', `with the window selected, →, ←, End, Home, Page Down, Page Up, and Space turn pages (${keys.join(', ')})`);
    const mid = async sel => { const b = await f.locator(sel).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width }; };
    let m = await mid('#pg');
    await page.mouse.move(m.x, m.y); await page.mouse.wheel(0, 150); await page.waitForTimeout(400);
    const w1 = await count(); await page.mouse.wheel(0, -150); await page.waitForTimeout(400);
    ok(w1 === '3 of 3' && await count() === '2 of 3', `the wheel turns one page per turn of it (${w1})`);
    const swipe = async dx => { const b = await mid('#pg'); await page.mouse.move(b.x - dx / 2, b.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 4 }); await page.mouse.move(b.x + dx / 2, b.y, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(350); return count(); };
    const sw = [await swipe(-0.6 * m.w), await swipe(0.6 * m.w)];
    ok(sw.join() === '3 of 3,2 of 3', `a swipe left turns to the next page, and right to the one before (${sw.join(', ')})`);
    const saves = await f.locator('html').evaluate(() => window.__saves);
    ok(saves === 0, `turning pages saves the window’s settings, never the PDF again (${saves} saves)`);

    // ---- Whole page and Fit width, Show page toolbar, and Back to page 1. Each closes the menu.
    await f.locator('html').evaluate(() => Board21.window.setSize(640, 360)); await page.waitForTimeout(700);
    L = await pdfLook(page, k);
    ok(Math.abs(L.page.h - L.area.h) < 2 && L.page.w < L.area.w - 20, `in a wide window, Whole page shows all of it, on the window’s own color (${Math.round(L.page.w)} × ${Math.round(L.page.h)} in ${Math.round(L.area.w)} × ${Math.round(L.area.h)})`);
    const choose = async label => { await ytChoose(page, label, k); return !await page.locator('#menu.open').count(); };
    let closed = await choose('Fit width');
    L = await pdfLook(page, k);
    ok(closed && Math.abs(L.page.w - L.area.w) < 2 && L.page.h > L.area.h + 20 && ((await picConf(page, k)) || {}).pageFit === 'width' && /✓ Fit width/.test(await picMenu(page, k)), 'Fit width: the page fills the window’s width, and the menu closes');
    m = await mid('#pgarea'); await page.mouse.move(m.x, m.y); await page.mouse.wheel(0, 120); await page.waitForTimeout(400);
    const down = await pdfLook(page, k);
    ok(down.count === '2 of 3' && down.page.y < L.page.y - 20, `the wheel moves down the page before it turns one (${Math.round(L.page.y)} → ${Math.round(down.page.y)})`);
    closed = await choose('Whole page');
    ok(closed && ((await picConf(page, k)) || {}).pageFit !== 'width' && Math.abs((await pdfLook(page, k)).page.h - (await pdfLook(page, k)).area.h) < 2, 'Whole page again, and the menu closes');
    closed = await choose('Show page toolbar');
    L = await pdfLook(page, k);
    ok(closed && !L.bar && L.pdf && ((await picConf(page, k)) || {}).pageBar === false && !/✓ Show page toolbar/.test(await picMenu(page, k)), 'Show page toolbar off: no toolbar, and the menu closes');
    await choose('Show page toolbar');
    ok((await pdfLook(page, k)).bar, 'and on again');
    closed = await choose('Back to page 1');
    const row = await page.evaluate(ik => window.__board21.state.wins.get(ik).menuItems.find(i => i.label === 'Back to page 1'), k);
    ok(closed && await count() === '1 of 3' && row && row.disabled, 'Back to page 1: page 1, the menu closes, and the row is greyed out there');

    // ---- A full 1920 × 1080 board, the window filling it, Fit width zoomed in to 400%: the part in view is sharp, one
    // pixel drawn for each on the screen, and no canvas is over 16,777,216 pixels, iPadOS's limit. At devicePixelRatio 2
    // the whole page would pass it, so only the part in view is drawn sharp, and again once the page moves.
    const sharpness = (p, ik) => picWin(p, ik).locator('html').evaluate(() => {
      const z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1, box = id => document.getElementById(id).getBoundingClientRect();
      const a = box('pgarea'), pr = box('pg'), v = { l: Math.max(a.left, pr.left), t: Math.max(a.top, pr.top), r: Math.min(a.right, pr.right), b: Math.min(a.bottom, pr.bottom) };
      const cvs = [...document.querySelectorAll('#pgarea canvas')].filter(c => !c.hidden && c.width > 1), r = c => c.getBoundingClientRect();
      const over = cvs.filter(c => r(c).left <= v.l + 1 && r(c).top <= v.t + 1 && r(c).right >= v.r - 1 && r(c).bottom >= v.b - 1);
      return { sharp: Math.round(100 * Math.max(0, ...over.map(c => c.width / (r(c).width * devicePixelRatio * z)))) / 100, px: Math.max(0, ...cvs.map(c => c.width * c.height)), zoom: Math.round(pr.width / a.width * 10) / 10, dpr: devicePixelRatio };
    });
    const zoomIn = async (p, ik, at) => { await p.mouse.move(at.x, at.y); for (let i = 0; i < 6; i++) { await p.keyboard.down('Control'); await p.mouse.wheel(0, -400); await p.keyboard.up('Control'); await p.waitForTimeout(80); } };
    const sharpOk = s => s.sharp >= 0.97 && s.sharp <= 1.03 && s.px <= 16777216 && s.zoom >= 3.5;
    await choose('Fit width');
    await page.setViewportSize({ width: 1920, height: 1080 }); await page.evaluate(ik => window.__board21.setMaximized(ik, true), k); await page.waitForTimeout(900);
    await zoomIn(page, k, await mid('#pgarea'));
    let sharp = [];
    await eventually(async () => sharpOk(sharp[0] = await sharpness(page, k)), 8000);
    {
      const ctx2 = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
      await ctx2.addInitScript(() => { window.showOpenFilePicker = undefined; });
      const p2 = await ctx2.newPage(); p2.on('pageerror', e => errors.push('[dpr 2] ' + e.message));
      await p2.goto(BASE); await boardUp(p2);
      const k2 = await addWin(p2, 'youtube-player');
      await picWin(p2, k2).locator('#file').setInputFiles(pdfFile('Water cycle.pdf'));
      await shows(k2, '1 of 3', p2);
      await ytChoose(p2, 'Fit width', k2);
      await p2.evaluate(ik => window.__board21.setMaximized(ik, true), k2); await p2.waitForTimeout(900);
      const b = await picWin(p2, k2).locator('#pgarea').boundingBox(), at = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      await zoomIn(p2, k2, at);
      await eventually(async () => sharpOk(sharp[1] = await sharpness(p2, k2)), 10000);
      await p2.mouse.wheel(0, 500); await p2.waitForTimeout(100);
      await eventually(async () => sharpOk(sharp[2] = await sharpness(p2, k2)), 10000);
      await ctx2.close();
    }
    ok(sharp.length === 3 && sharp.every(sharpOk), `zoomed in on a full board, the page in view is sharp, and no canvas passes 16,777,216 pixels: at devicePixelRatio 1, and at 2 before and after it moves (${JSON.stringify(sharp)})`);
    await page.evaluate(ik => window.__board21.setMaximized(ik, false), k); await page.setViewportSize({ width: 1408, height: 860 }); await page.waitForTimeout(700); await choose('Whole page');

    // ---- Every message, in the empty window.
    const km = await addWin(page, 'youtube-player'), fm = picWin(page, km);
    const said = async (name, buf, type = 'application/pdf') => { await fm.locator('#file').setInputFiles(picFile(name, buf, type)); await eventually(async () => !!(await picLook(page, km)).err, 20000); const e = (await picLook(page, km)).err; await fm.locator('html').evaluate(() => { document.getElementById('err').hidden = true; }); return e; };
    const msgs = [await said('Water cycle.pdf', FIXTURE('water-cycle-password.pdf')), await said('Broken.pdf', FIXTURE('broken.pdf')), await said('Frog.pdf', await drawPic(page, 40, 30)),
      await said('Report.docx', Buffer.from('PK\x03\x04 not really'), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')];
    // (A new window, before it loads PDF.js, as where WebAssembly is off or below the floor.)
    const ko = await addWin(page, 'youtube-player');
    await picWin(page, ko).locator('html').evaluate(() => { window.WebAssembly = undefined; });
    await picWin(page, ko).locator('#file').setInputFiles(pdfFile('Water cycle.pdf'));
    await eventually(async () => !!(await picLook(page, ko)).err, 20000);
    msgs.push((await picLook(page, ko)).err);
    await page.evaluate(ik => window.__board21.deleteInstance(ik, { history: false }), ko);
    ok(JSON.stringify(msgs) === JSON.stringify(['That PDF needs a password. Save a copy without one.', 'Couldn’t open that PDF. Try another one.', 'Couldn’t open that PDF. Try another one.',
      'Can’t open that file here. Put it in Drive and paste its link.', 'This device can’t show PDFs. Put the PDF in Drive and paste its link.']) && !await pdfData(page, km),
      `a password, a broken PDF, a picture named .pdf, a Word file, and PDF.js off each say what to do, and nothing is saved (${msgs.join(' | ')})`);

    // ---- Русский: the count, the names a screen reader hears, and a message.
    await page.evaluate(ik => window.__board21.focusWin(ik), k); await page.waitForTimeout(200);   // (the message window, km, may sit over its title bar)
    ok(await setLanguage(page, k, 'ru') && await shows(k, RU.t('pdf.pages', { n: '1', total: '3' })), 'a PDF window in Русский');
    L = await pdfLook(page, k);
    ok(RU.t('pdf.prev') !== 'Previous page' && L.alt === RU.t('pdf.alt', { n: '1', total: '3' }) && await f.locator('#pprev').getAttribute('aria-label') === RU.t('pdf.prev') && await f.locator('#pnext').getAttribute('aria-label') === RU.t('pdf.next'),
      `its count and the names a screen reader hears are Russian, the numbers as in English (${L.count}, ${L.alt})`);
    await f.locator('#pnext').click();
    ok(await count() === RU.t('pdf.pages', { n: '2', total: '3' }), `and › still turns it (${await count()})`);
    await f.locator('#pprev').click();
    ok(await setLanguage(page, km, 'ru') && RU.t('pdf.password') !== 'That PDF needs a password. Save a copy without one.' && await said('Water cycle.pdf', FIXTURE('water-cycle-password.pdf')) === RU.t('pdf.password'), `a message in Русский (${RU.t('pdf.password')})`);
    await page.evaluate(ik => window.__board21.deleteInstance(ik, { history: false }), km); await page.waitForTimeout(200);   // (done with it: it sat on top)
    await setLanguage(page, k, 'en');

    // ---- Light and dark: the page is never inverted.
    const corner = async () => {   // (once the page is drawn: a new language loads the window again)
      let px = [];
      await eventually(async () => (px = await f.locator('#pg').evaluate(cv => Array.from(cv.getContext('2d').getImageData(3, 3, 1, 1).data)))[3] === 255, 5000);
      return px.slice(0, 3);
    };
    const light = await corner();
    await setTheme(page, 'dark'); await page.waitForTimeout(600);
    const dark = await corner(), filters = [await f.locator('#pg').evaluate(e => getComputedStyle(e).filter), await page.locator(`.win[data-ikey="${k}"] iframe`).evaluate(e => getComputedStyle(e).filter)];
    ok(light.every(v => v > 230) && JSON.stringify(dark) === JSON.stringify(light) && filters.every(x => x === 'none'), `dark: the page is never inverted (${light} → ${dark}, ${filters.join(', ')})`);
    await setTheme(page, 'light');

    // ---- Widgets still work: pages turn. Lock everything: they don't. Kiosk: as anywhere else.
    await lockBoard(page, 'widgets');
    await f.locator('#pnext').click();
    ok(await count() === '2 of 3', 'Widgets still work: › turns the page');
    await unlockBoard(page); await lockBoard(page, 'all');
    m = await mid('#pnext'); await page.mouse.click(m.x, m.y); await page.waitForTimeout(400);
    ok(await count() === '2 of 3', 'Lock everything: a tap on › does nothing');
    await unlockBoard(page);
    const kp = await ctx.newPage(); kp.on('pageerror', e => errors.push('[kiosk] ' + e.message));
    await kp.goto(BASE + '?kiosk=yes'); await boardUp(kp);
    ok(await shows(k, '2 of 3', kp), 'kiosk: the PDF shows on its page');
    await picWin(kp, k).locator('#pnext').click();
    ok(await shows(k, '3 of 3', kp), 'and › turns it');
    // (The other tab follows before the kiosk tab closes, so its page reached the board. The checks below start there.)
    ok(await shows(k, '3 of 3'), `and the board’s other tab turns with it (${(await pdfLook(page, k)).count})`);
    await kp.close();
    ok(!away.length, `nothing a Player or PDF.js asked for left 21Board’s own address (${away.slice(0, 3).join(', ')})`);
    // Ctrl+V on a window showing a PDF: as with a picture, the board opens a new window for it.
    const had = (await picWins(page)).length, kept = await sendFiles(page, k, 'paste', [pdfFile('Rain.pdf', makePdf(0, 'Rain', { pages: 2 }))]);
    const opened = await eventually(async () => (await picWins(page)).length === had + 1, 10000), stays = await shows(k, '3 of 3');
    ok(!kept && opened && stays, `Ctrl+V on a window showing a PDF leaves it to the board, which opens a new window, as for a picture (taken by the window: ${kept}, windows ${had} → ${(await picWins(page)).length}, the PDF on ${(await pdfLook(page, k)).count})`);
    for (const w of await picWins(page)) if (w.ik !== k && w.ik !== km) await page.evaluate(ik => window.__board21.deleteInstance(ik, { history: false }), w.ik);

    // ---- Offline, once loaded: the PDF still shows, and turns.
    if (stamped()) {
      await page.reload(); await boardUp(page);
      ok(await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 20000 }).then(() => true, () => false), 'the offline copy is ready');
      await ctx.setOffline(true);
      await page.reload(); await boardUp(page);
      ok(await shows(k, '3 of 3'), 'offline: the PDF shows, on the page it was on');
      await f.locator('#pprev').click();
      ok(await count() === '2 of 3', 'and turns');
      await ctx.setOffline(false);
    } else ok(true, STAMPED);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Player: PDFs over 10 MB (opened like a video file: shown from where it is and never copied; 10 MB and one byte; its file handle kept on this device and one tap after a reload; moved; Chrome told no; another device; no file handles; Board history and an export carry no bytes)', async (browser) => {
    const BIG = makePdf(10485761, 'Big', { pages: 3 }), NAME = 'Big scan.pdf', errors = [];
    // A device with a profile of its own, where Select file… gets file handles from the stand-in chooser (PICKER).
    const me = await ownProfile(), page = me.page;
    page.on('pageerror', e => errors.push(e.message));
    await me.ctx.addInitScript(PICKER);
    await page.goto(BASE); await boardUp(page);
    await putFile(page, NAME, BIG);
    const ik = await addWin(page, 'youtube-player'), f = picWin(page, ik);
    const shows = (count, p = page) => eventually(async () => { const L = await pdfLook(p, ik); return L.count === count && L.drawn; }, 30000);
    await page.evaluate(n => localStorage.setItem('test-pick', n), NAME); await f.locator('#select').click();
    ok(await shows('1 of 3'), `a PDF of 10 MB and one byte (${BIG.length.toLocaleString('en-US')} bytes) opens from where it is`);
    let d = await pdfData(page, ik);
    ok(!!d && d.src === -1 && Object.keys(d).sort().join() === 'bytes,h,name,pages,src,w' && d.name === NAME && d.bytes === BIG.length && d.pages === 3 && d.w === 612 && d.h === 792,
      `only its name, size, pages, and first page’s shape are saved, with no src: on this device only (${JSON.stringify(d)})`);
    await f.locator('#pnext').click();
    ok(await shows('2 of 3'), 'it turns pages');
    ok(await picMenu(page, ik) === 'Select file… | Paste link | — | Back to page 1 | — | ✓ Whole page | Fit width | — | ✓ Show page toolbar | — | Remove PDF', `its menu is a PDF’s (${await picMenu(page, ik)})`);
    // With it selected, a picture pasted on the board opens a new Player, as with a small PDF: this one isn't empty.
    const had = (await picWins(page)).length;
    await page.evaluate(ik => window.__board21.focusWin(ik), ik); await page.waitForTimeout(200);
    await sendFiles(page, page, 'paste', [picFile('', await drawPic(page, 320, 240), 'image/png')]);
    const wins = await eventually(async () => (await picWins(page)).length === had + 1, 8000) && await picWins(page);
    d = await pdfData(page, ik);
    ok(!!wins && !!d && d.name === NAME && d.src === -1 && await shows('2 of 3'), `with it selected, Ctrl+V of a picture opens a new Player and leaves the PDF (${wins ? wins.length : had} Players; ${JSON.stringify(d)})`);
    for (const w of wins || []) if (w.ik !== ik) await page.evaluate(k => window.__board21.deleteInstance(k, { history: false }), w.ik);
    const kept = await page.evaluate(async () => {
      const open = n => new Promise((res, rej) => { const o = indexedDB.open(n); o.onsuccess = () => res(o.result); o.onerror = () => rej(o.error); });
      const all = (db, s) => new Promise(res => { const q = db.transaction(s).objectStore(s).getAll(); q.onsuccess = () => res(q.result); q.onerror = () => res([]); });
      const recs = await all(await open('21Board'), 'records'), names = (await indexedDB.databases()).map(x => x.name), mine = names.includes('21Board files') ? await open('21Board files') : null;
      return { big: recs.filter(r => JSON.stringify(r).length > 200000 || /data:application\/pdf/.test(JSON.stringify(r))).length, handles: mine ? (await all(mine, 'handles')).map(h => Object.prototype.toString.call(h) + ' ' + h.name) : [] };
    });
    ok(!kept.big && JSON.stringify(kept.handles) === JSON.stringify(['[object FileSystemFileHandle] ' + NAME]), `no PDF bytes stored: only its file handle, on this device (${JSON.stringify(kept)})`);
    // Board history and an export name it, and carry none of its bytes.
    const v = await page.evaluate(() => window.__board21.history.save('With the big scan'));
    const hist = await page.evaluate(async id => {
      const BH = window.__board21.history, all = s => BH.tx([s], 'readonly', (o, set) => { const q = o[s].getAll(); q.onsuccess = () => set(q.result); });
      const body = (await all('body')).find(x => x.id === id), photos = await all('photo');
      return { size: body ? JSON.stringify(body.exp).length : -1, pdf: body ? ((body.exp.instances.find(i => i.widgetId === 'youtube-player') || { data: {} }).data || {}).pdf || null : null, pics: photos.length };
    }, v);
    ok(!!v && hist.size > 0 && hist.size < 100000 && !!hist.pdf && !('src' in hist.pdf) && hist.pdf.name === NAME && !hist.pics, `Board history keeps its name, not its bytes (${JSON.stringify(hist)})`);
    const full = await page.evaluate(() => window.__board21.buildExport('full'));
    const xp = (full.instances.find(i => i.widgetId === 'youtube-player') || { data: {} }).data.pdf || null;
    ok(!!xp && !('src' in xp) && xp.name === NAME && JSON.stringify(full).length < 200000, `an export names it, and carries no bytes (${JSON.stringify(full).length} characters)`);
    // After a reload Chrome asks again: its name and Show; one tap asks, then it shows, on the page it was on.
    await page.evaluate(() => localStorage.setItem('test-perm', 'prompt'));
    await page.reload(); await boardUp(page);
    ok(await eventually(async () => { const L = await pdfLook(page, ik); return L.state && L.fname === NAME && L.fplay && !L.pdf; }), `after a reload: its name and Show (${JSON.stringify(await pdfLook(page, ik))})`);
    ok(await f.locator('#fplay').getAttribute('aria-label') === 'Show' && !(await f.locator('#fplay svg').innerHTML()).includes('M8 5.2v13.6L19 12z'), 'a screen reader hears “Show”, and the button has no ▶, which would promise something that plays');
    await f.locator('#fplay').click();
    ok(await shows('2 of 3'), 'one tap asks, then it shows from the file handle, on page 2');
    // Chrome told no: it says so, with Select file….
    await page.evaluate(() => { localStorage.setItem('test-perm', 'prompt'); localStorage.setItem('test-grant', 'denied'); });
    await page.reload(); await boardUp(page);
    await eventually(async () => (await pdfLook(page, ik)).fplay);
    await f.locator('#fplay').click();
    ok(await eventually(async () => { const L = await pdfLook(page, ik); return L.fmsg === `21Board needs to see ${NAME} to show it.` && L.fselect; }), `Chrome told no: “${(await pdfLook(page, ik)).fmsg}”`);
    await page.evaluate(() => { localStorage.removeItem('test-perm'); localStorage.removeItem('test-grant'); });
    // Moved or deleted: a calm message, and Select file….
    await dropFile(page, NAME); await page.reload(); await boardUp(page);
    ok(await eventually(async () => { const L = await pdfLook(page, ik); return L.fmsg === `Can’t find ${NAME}. It may have moved.` && L.fselect && !L.pdf; }), `moved or deleted: “${(await pdfLook(page, ik)).fmsg}”`);
    await me.close();
    // Another device, with no file handles (as an iPad): it says so. Chosen there, it shows for this session, and after a
    // reload it asks for the file again.
    const ctx3 = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx3.addInitScript(() => { window.showOpenFilePicker = undefined; });
    const p3 = await ctx3.newPage(); p3.on('pageerror', e => errors.push('[3] ' + e.message));
    await p3.goto(BASE); await boardUp(p3);
    await p3.evaluate(x => window.__board21.applyImport(x, 'replace'), full);
    ok(await eventually(async () => { const L = await pdfLook(p3, ik); return L.fmsg === `${NAME} is on another device.` && L.fselect; }), `from another device: “${(await pdfLook(p3, ik)).fmsg}”`);
    const [chooser] = await Promise.all([p3.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null), picWin(p3, ik).locator('#fselect').click({ timeout: 3000 }).catch(() => {})]);
    if (chooser) await chooser.setFiles(picFile(NAME, BIG, 'application/pdf'));
    ok(await shows('2 of 3', p3) && ((await pdfData(p3, ik)) || {}).src === -1, 'chosen here, it shows from the file, still with no src');
    await p3.reload(); await boardUp(p3);
    ok(await eventually(async () => (await pdfLook(p3, ik)).fmsg === `Select ${NAME} again to show it.`), `after a reload it asks for the file again: “${(await pdfLook(p3, ik)).fmsg}”`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx3.close();
  }],
  ['Player: PDFs and Google files at their edges (PDFs of 6.5 MB and 10 MB less a byte saved and still there after a reload, a page over 14,400 points, a save the board can’t take, the page buttons 44 px on the screen, PDF.js that couldn’t load once, a Form on the window’s color)', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1408, height: 860 }, serviceWorkers: 'block' });   // (PDF.js from the network: see the blip below)
    await ctx.addInitScript(() => { window.showOpenFilePicker = undefined; });   // (Select file… uses its file input)
    await stubVideos(ctx);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page);
    const pdfOf = ik => page.evaluate(ik => { const d = window.__board21.state.data.get(ik); return d && d.pdf ? { name: d.pdf.name, bytes: d.pdf.bytes, len: d.pdf.src.length, w: d.pdf.w, h: d.pdf.h } : null; }, ik);
    const look = ik => picWin(page, ik).locator('html').evaluate(() => {
      const $ = id => document.getElementById(id), on = id => !!$(id) && !$(id).hidden && getComputedStyle($(id)).display !== 'none';
      return { pdf: on('pdfv'), ask: on('ask'), err: on('err') ? $('err').textContent : '', count: on('pcount') ? $('pcount').textContent : '', msg: on('pgmsg') ? $('pgmsg').textContent : '' };
    }).catch(() => ({}));
    const choosePdf = async (ik, name, buffer) => { await picWin(page, ik).locator('#file').setInputFiles({ name, mimeType: 'application/pdf', buffer }); };

    // Big PDFs save, and a page over 14,400 points, and each is still there after a reload.
    const cases = [['Scan 6.5 MB.pdf', makePdf(Math.round(6.5 * 1048576), 'Six and a half')], ['Scan 10 MB.pdf', makePdf(10485759, 'Ten less a byte')], ['Poster.pdf', makePdf(0, 'Poster', { w: 20000, h: 20000 })]];
    const iks = [];
    for (const [name, buf] of cases) {
      const ik = await addWin(page, 'youtube-player');
      iks.push(ik);
      await choosePdf(ik, name, buf);
      const shown = await eventually(async () => (await look(ik)).count === '1 of 1' && !!(await pdfOf(ik)), 30000);
      const d = await pdfOf(ik), L = await look(ik);
      ok(shown && d.bytes === buf.length && d.len === 28 + 4 * Math.ceil(buf.length / 3) && !L.err, `${name} (${buf.length.toLocaleString('en-US')} bytes) opens and is saved whole (${JSON.stringify([d && d.bytes, d && d.len, L.err, L.count])})`);
    }
    const d20 = await pdfOf(iks[2]);
    ok(!!d20 && d20.w === 20000 && d20.h === 20000, `a page of 20,000 × 20,000 points keeps its size (${d20 && [d20.w, d20.h]})`);
    await page.reload(); await boardUp(page);
    for (const [i, [name, buf]] of cases.entries()) {
      const back = await eventually(async () => { const L = await look(iks[i]); return L.pdf && L.count === '1 of 1' && !L.ask; }, 30000);
      const d = await pdfOf(iks[i]);
      ok(back && !!d && d.bytes === buf.length && d.name === name, `after a reload, ${name} still shows, not the empty window (${JSON.stringify(await look(iks[i]))})`);
    }
    for (const ik of iks) await page.evaluate(ik => window.__board21.deleteInstance(ik, { history: false }), ik);
    await page.waitForTimeout(400);

    // A save the board can't take: the window keeps what it had, says it couldn't open the PDF, and never shows it later.
    const water = fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'water-cycle.pdf'));
    let ik = await addWin(page, 'youtube-player');
    await picWin(page, ik).locator('html').evaluate(() => { const real = Board21.save; Board21.save = function () { Board21.save = real; throw new Error('stand-in: too big'); }; });
    await choosePdf(ik, 'Water cycle.pdf', water);
    await eventually(async () => !!(await look(ik)).err, 20000);
    let L = await look(ik);
    ok(L.ask && !L.pdf && L.err === 'Couldn’t open that PDF. Try another one.' && !await pdfOf(ik), `a PDF the board can’t save: the empty window stays, with “Couldn’t open that PDF. Try another one.” (${JSON.stringify(L)})`);
    await picWin(page, ik).locator('html').evaluate(() => { dispatchEvent(new Event('online')); });
    await page.waitForTimeout(600);
    L = await look(ik);
    ok(L.ask && !L.pdf && await picMenu(page, ik) === '', `and nothing brings that PDF up afterwards, such as going online (${JSON.stringify(L)}, menu ${await picMenu(page, ik)})`);
    // The same PDF then opens, and its page buttons are 44 px on the screen in the window it opens in.
    await choosePdf(ik, 'Water cycle.pdf', water);
    ok(await eventually(async () => (await look(ik)).count === '1 of 3', 20000), 'the same PDF then opens');
    await page.waitForTimeout(500);
    const box = async sel => picWin(page, ik).locator(sel).boundingBox();
    let prev = await box('#pprev'), next = await box('#pnext');
    ok(!!prev && !!next && Math.min(prev.width, prev.height, next.width, next.height) >= 43.5, `on a 1408 × 860 board, ‹ and › are 44 px on the screen in the window as it opens (${prev && prev.width.toFixed(1)} × ${prev && prev.height.toFixed(1)})`);
    await picWin(page, ik).locator('html').evaluate(() => Board21.window.setSize(160, 120)); await page.waitForTimeout(900);
    const fits = await picWin(page, ik).locator('html').evaluate(() => {
      const r = id => document.getElementById(id).getBoundingClientRect(), a = r('pprev'), b = r('pnext'), p = r('pgarea');
      return { inside: a.left >= 0 && b.right <= innerWidth + 0.5 && a.bottom <= innerHeight + 0.5, page: Math.round(p.height), count: getComputedStyle(document.getElementById('pcount')).display };
    });
    ok(fits.inside && fits.page > 0 && fits.count === 'none', `in a 160 × 120 window, ‹ and › stay whole, the count gives way, and the page keeps room (${JSON.stringify(fits)})`);

    // PDF.js that couldn't load once, as on a network blip before the offline copy is saved: the page's place doesn't
    // say this device can't show PDFs, and › tries again, with no reload.
    ik = await addWin(page, 'youtube-player');
    await choosePdf(ik, 'Water cycle.pdf', water);
    await eventually(async () => (await look(ik)).count === '1 of 3', 20000);
    await page.route('**/sdk/pdf.mjs', r => r.abort('internetdisconnected'));
    await page.reload(); await boardUp(page);
    await eventually(async () => !!(await look(ik)).msg, 15000);
    const blip = (await look(ik)).msg;
    await page.unroute('**/sdk/pdf.mjs');
    await picWin(page, ik).locator('#pnext').click();
    const back = await eventually(async () => { const L = await look(ik); return L.count === '2 of 3' && !L.msg && await picWin(page, ik).locator('#pg').evaluate(c => c.width > 1); }, 15000);
    ok(blip === 'Couldn’t show this page.' && back, `PDF.js that couldn’t load once: “${blip}”, then › shows page 2 with no reload (${JSON.stringify(await look(ik))})`);
    await page.evaluate(ik => window.__board21.deleteInstance(ik, { history: false }), ik);

    // A Form sits on the window's own color, light and dark, and its frame is light.
    const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSe1DMaYGBXDDk9PPZdcSWMuplI2WKM2vAMcC6m6_ExDpHG4DQ/viewform';
    ik = await addWin(page, 'youtube-player');
    await picWin(page, ik).locator('html').evaluate((html, t) => { const dt = new DataTransfer(); dt.setData('text/plain', t); document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, FORM);
    await eventually(async () => await picWin(page, ik).locator('#player iframe').count() > 0);
    for (const dark of [false, true]) {
      await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light' }); await page.waitForTimeout(500);
      const c = await picWin(page, ik).locator('html').evaluate(() => ({ player: getComputedStyle(document.getElementById('player')).backgroundColor, body: getComputedStyle(document.body).backgroundColor, scheme: getComputedStyle(document.querySelector('#player iframe')).colorScheme }));
      ok(c.player === c.body && c.player !== 'rgb(0, 0, 0)' && c.scheme === 'light', `${dark ? 'dark' : 'light'}: a Form sits on the window’s own color, not black, in a light frame (${JSON.stringify(c)})`);
    }
    await page.emulateMedia({ colorScheme: 'light' });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ];
};
