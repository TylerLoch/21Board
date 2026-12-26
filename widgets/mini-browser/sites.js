// What the Mini Browser knows about websites: which ones refuse to open in a window, a good name for a bookmark, and
// the address made for windows where a site has one, such as a YouTube video's. Plain data and functions, with no page
// and no words shown: self.B21Sites in the page, module.exports in Node (tests/mini-browser-engine.js).
// A page can't tell a refusal from a site that opened. So the ones that refuse are listed here, from what each sends
// (X-Frame-Options and frame-ancestors), checked December 24, 2026. A site not listed shows the browser's gray page.
(function () {
  'use strict';
  // "host name", one to a line. A host is itself and its www. With *. in front, all its others too. With a path, only
  // the addresses under it. The longest match counts.
  const read = text => text.trim().split('\n').map(l => { const m = /^(\S+)\s*(.*)$/.exec(l.trim()); return { key: m[1], name: m[2] }; });
  const REFUSE = read(`
    *.pbskids.org PBS Kids
    *.pbslearningmedia.org PBS LearningMedia
    *.khanacademy.org Khan Academy
    ixl.com IXL
    zearn.org Zearn
    *.prodigygame.com Prodigy
    getepic.com Epic
    *.newsela.com Newsela
    raz-kids.com Raz-Kids
    readworks.org ReadWorks
    *.starfall.com Starfall
    abcya.com ABCya
    gonoodle.com GoNoodle
    mysteryscience.com Mystery Science
    canva.com Canva
    *.classdojo.com ClassDojo
    classroomscreen.com Classroomscreen
    gimkit.com Gimkit
    kahoot.com Kahoot!
    create.kahoot.it Kahoot!
    typing.com Typing.com
    typingclub.com TypingClub
    edclub.com edclub
    nitrotype.com Nitro Type
    tinkercad.com Tinkercad
    tynker.com Tynker
    studio.code.org Code.org
    scratch.mit.edu Scratch
    *.nasa.gov NASA
    noaa.gov NOAA
    loc.gov Library of Congress
    si.edu Smithsonian
    isbe.net ISBE
    phet.colorado.edu PhET
    wordwall.net Wordwall
    mathplayground.com Math Playground
    math-drills.com Math-Drills
    splashlearn.com SplashLearn
    boddlelearning.com Boddle
    education.com Education.com
    storyboardthat.com Storyboard That
    generationgenius.com Generation Genius
    edpuzzle.com Edpuzzle
    nearpod.com Nearpod
    duolingo.com Duolingo
    freerice.com Freerice
    vocabulary.com Vocabulary.com
    merriam-webster.com Merriam-Webster
    kids.britannica.com Britannica Kids
    readwritethink.org ReadWriteThink
    sesamestreet.org Sesame Street
    turtlediary.com Turtle Diary
    online-stopwatch.com Online Stopwatch
    jigsawplanet.com Jigsaw Planet
    lego.com LEGO
    pixabay.com Pixabay
    chess.com Chess.com
    sciencebuddies.org Science Buddies
    sheddaquarium.org Shedd Aquarium
    msichicago.org Griffin MSI
    griffinmsi.org Griffin MSI
    montereybayaquarium.org Monterey Bay Aquarium
    kids.sandiegozoo.org San Diego Zoo Kids
    sdzwildlifeexplorers.org San Diego Zoo Kids
    dogonews.com DOGOnews
    cnn.com CNN
    nytimes.com The New York Times
    mlb.com MLB
    netflix.com Netflix
    teacherspayteachers.com Teachers Pay Teachers
    pinterest.com Pinterest
    instagram.com Instagram
    facebook.com Facebook
    x.com X
    bing.com Bing
    duckduckgo.com DuckDuckGo
    office.com Microsoft 365
    outlook.office.com Outlook
    google.com Google
    accounts.google.com Google
    classroom.google.com Google Classroom
    earth.google.com Google Earth
    sites.google.com Google Sites
    keep.google.com Google Keep
    translate.google.com Google Translate
    books.google.com Google Books
    artsandculture.google.com Google Arts & Culture
    *.youtube.com YouTube
    *.vimeo.com Vimeo
  `);
  const OPEN = read(`
    phet.colorado.edu/sims/html/ PhET
    scratch.mit.edu/projects/embed/ Scratch
    canva.com/education Canva
    google.com/maps/embed Google Maps
    youtube.com/embed/ YouTube
    player.vimeo.com Vimeo
  `);
  // Sites that open, named as they name themselves.
  const NAMES = read(`
    desmos.com Desmos
    geogebra.org GeoGebra
    toytheater.com Toy Theater
    *.mathlearningcenter.org Math Learning Center
    kiddle.co Kiddle
    kids.nationalgeographic.com Nat Geo Kids
    *.brainpop.com BrainPOP
    storylineonline.net Storyline Online
    scholastic.com Scholastic
    musiclab.chromeexperiments.com Chrome Music Lab
    code.org Code.org
    wheelofnames.com Wheel of Names
    wakelet.com Wakelet
    weather.gov Weather.gov
    timeforkids.com TIME for Kids
    kahoot.it Kahoot!
    wayground.com Wayground
    app.nearpod.com Nearpod
    app.peardeck.com Pear Deck
    *.seesaw.me Seesaw
    blooket.com Blooket
    quizlet.com Quizlet
    coolmathgames.com Coolmath Games
    funbrain.com Funbrain
    illinoisreportcard.com Illinois Report Card
    nps.gov National Park Service
    chicagozoo.org Brookfield Zoo
    fieldmuseum.org Field Museum
    kidsa-z.com Kids A-Z
    uniteforliteracy.com Unite for Literacy
    poetry4kids.com Poetry4kids
    switchzoo.com Switch Zoo
    earthcam.com EarthCam
    explore.org explore.org
    excalidraw.com Excalidraw
    padlet.com Padlet
    docs.google.com Google Docs
    drive.google.com Google Drive
  `);
  const parse = url => { try { const u = new URL(url); return u.protocol === 'https:' ? u : null; } catch (e) { return null; } };
  // The best match for a host and path: its key's length, or 0.
  function hit(e, host, path) {
    const i = e.key.indexOf('/'), all = e.key.startsWith('*.'), h = (i < 0 ? e.key : e.key.slice(0, i)).replace(/^\*\./, ''), p = i < 0 ? '' : e.key.slice(i);
    return (host === h || (all && host.endsWith('.' + h))) && path.startsWith(p) ? h.length + p.length : 0;
  }
  function best(list, u) {
    const host = u.hostname.replace(/^www\./, '');
    let at = null, n = 0;
    for (const e of list) { const k = hit(e, host, u.pathname); if (k > n) { n = k; at = e; } }
    return { e: at, n };
  }
  // Its name when a site refuses to open in a window, else ''.
  function refuses(url) {
    const u = parse(url);
    if (!u) return '';
    if (/(^|\.)google\.com$/.test(u.hostname) && u.pathname.startsWith('/maps') && u.searchParams.get('output') === 'embed') return '';
    if (/^\/projects\/\d+\/embed\/?$/.test(u.pathname) && u.hostname === 'scratch.mit.edu') return '';
    const no = best(REFUSE, u), yes = best(OPEN, u);
    return no.e && no.n > yes.n ? no.e.name : '';
  }
  // A first name for a bookmark: the site's own, or a Wikipedia article's title. '' for one we don't know.
  function nameOf(url) {
    const u = parse(url);
    if (!u) return '';
    const wiki = /(^|\.)wikipedia\.org$/.test(u.hostname) && /^\/wiki\/([^/]+)/.exec(u.pathname);
    if (wiki) { try { return decodeURIComponent(wiki[1]).replace(/_/g, ' ').trim(); } catch (e) { /* not a title */ } }
    const e = [REFUSE, OPEN, NAMES].map(l => best(l, u)).sort((a, b) => b.n - a.n)[0];
    return e.e ? e.e.name : '';
  }
  // The address to open for a link. A page link that refuses, for a site that has one made for windows, gives that one:
  // YouTube, Vimeo, Google Drive, Docs, Sheets, and Slides, through the Player's own link reader (links), and Google
  // Maps and Scratch. Any other link is its own.
  function windowed(url, links) {
    const u = parse(url);
    if (!u) return url;
    const host = u.hostname.replace(/^www\./, ''), path = u.pathname;
    if (host === 'google.com' && /^\/maps(\/|$)/.test(path) && !path.startsWith('/maps/embed') && u.searchParams.get('output') !== 'embed') {
      const at = /\/@(-?[\d.]+),(-?[\d.]+)(?:,([\d.]+)z)?/.exec(path), place = /^\/maps\/(?:place|search)\/([^/@]+)/.exec(path), q = new URLSearchParams();
      if (place) q.set('q', decodeURIComponent(place[1].replace(/\+/g, ' '))); else if (u.searchParams.get('q')) q.set('q', u.searchParams.get('q'));
      if (at) { q.set('ll', at[1] + ',' + at[2]); if (at[3]) q.set('z', String(Math.round(+at[3]))); }
      q.set('output', 'embed');
      return 'https://www.google.com/maps?' + q;
    }
    const scratch = host === 'scratch.mit.edu' && /^\/projects\/(\d+)\/?(fullscreen\/?)?$/.exec(path);
    if (scratch) return `https://scratch.mit.edu/projects/${scratch[1]}/embed`;
    const v = links && !/^\/(embed|preview)(\/|$)/.test(path) && /(^|\.)(youtube\.com|youtu\.be|vimeo\.com|(drive|docs)\.google\.com)$/.test(host) ? (links.readText(url) || {}).video : null;
    if (!v) return url;
    if (v.source === 'youtube') return `https://www.youtube-nocookie.com/embed/${v.id}?rel=0&playsinline=1${v.start ? '&start=' + v.start : ''}`;
    if (v.source === 'vimeo') return `https://player.vimeo.com/video/${v.id}?${v.hash ? 'h=' + v.hash + '&' : ''}dnt=1${v.start ? '#t=' + v.start + 's' : ''}`;
    if (v.source === 'slides') return `https://docs.google.com/presentation/d/${v.published ? 'e/' : ''}${v.id}/embed${v.slide ? '?slide=' + v.slide : ''}`;
    if (v.source === 'forms') return `https://docs.google.com/forms/d/e/${v.id}/viewform?embedded=true`;
    if (v.source === 'drive') return v.published ? url : `https://drive.google.com/file/d/${v.id}/preview${v.resourceKey ? '?resourcekey=' + v.resourceKey : ''}`;
    return url;
  }
  // A PDF by its address. Chrome shows none in a window like ours, only a gray page.
  const isPdf = url => { const u = parse(url); return !!u && /\.pdf$/i.test(u.pathname); };
  const Sites = { refuses, nameOf, windowed, isPdf };
  if (typeof module === 'object' && module.exports) module.exports = Sites;
  else self.B21Sites = Sites;
})();
