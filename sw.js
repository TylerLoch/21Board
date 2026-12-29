/*
 * 21Board service worker — makes the whole board work offline, one complete version at a time.
 *
 * On install it saves the board shell plus every file listed by every widget in widgets/registry.js:
 * a file the device already has comes from its copy, and the rest are downloaded. Each one is checked
 * against the fingerprint tools/release.js wrote below.
 * The offline copy is saved only if every file is right. After that, this version answers with
 * its own saved files and nothing else: they are never replaced one by one, so a board never runs
 * part old and part new. A new version arrives as a whole new copy and waits; teachers see
 * "Update" in 21Board, and it takes over by itself the next time 21Board starts.
 *
 * >>> Before you deploy: bump VERSION, then run `node tools/release.js`. <<<   (README, "Deploying")
 * If files change without that, the tests fail, and devices keep the version they have.
 */
const VERSION = '2026.12.29-3';
// Written by tools/release.js --urgent, never by hand: a device on a release older than this one installs this copy at
// the first quiet moment (board.js, section 15). '' for none. A normal stamp keeps it.
const URGENT_BELOW = '';
// Written by tools/release.js, never by hand. BUILD: one fingerprint for this file and everything in FILES.
// FILES: every file of the offline copy, with its own fingerprint.
const BUILD = '564ef961';
const FILES = {
  './': '12dd0c59fa50ad69',
  'index.html': '12dd0c59fa50ad69',
  'board.js': '6730ced7d5cdb596',
  'board-words.js': '345a2f05870a5141',
  'board-merge.js': '6b619e77146cb4a5',
  'sdk/board21.js': '67d642a0786bddd4',
  'sdk/board21-dev.js': '03ac02ba960d6a90',
  'sdk/dev/board-shell.js': 'eab0e029e79742b5',
  'sdk/lab.html': '0f64e592aad54c02',
  'widgets/registry.js': 'f716468db1d0fa42',
  'widgets/cards.js': 'a066798208563b2b',
  'widgets/ccsd21.js': '76d68de35734d70a',
  'widgets/pictures.js': 'f742e8d7a30e637e',
  'manifest.webmanifest': '31bc5d66238072ca',
  'icons/icon-192.png': '03358970ec7a0961',
  'icons/icon-512.png': '9dc3eedc618872bc',
  'icons/apple-touch-icon.png': '09b26d6d95e89484',
  'icons/gear-21.png': '1c2c1163ae6ee714',
  'icons/goat.png': 'c6072947ca83bc84',
  'LICENSE': 'cfc7749b96f63bd3',
  'LICENSE-DOCS': '9ba9550ad48438d0',
  'fonts/Inter-21Board.woff2': '9e8c7e3909a2d295',
  'fonts/Inter-OFL.txt': '5b9321a4298cfeb6',
  'sdk/app.js': '44d27c9a054a348c',
  'sdk/app-words.js': 'a686b76ad83ef2dd',
  'sdk/emoji/picker.js': 'b361ccf6931a8840',
  'sdk/emoji/emoji.json': '22c2fcf5c35db711',
  'sdk/emoji/school.json': 'e1a887d1897933bb',
  'sdk/emoji/words-en.json': '4522c2ed73e74b6b',
  'sdk/emoji/words-es.json': '5524f1192cec0921',
  'sdk/emoji/words-ru.json': 'a86cc23cc80af3b5',
  'sdk/emoji/words-uk.json': 'd5f39503e36aa0ad',
  'sdk/emoji/LICENSE.txt': '87f7126cca39a083',
  'sdk/pdf.mjs': '898bddca24592f53',
  'sdk/pdfjs/pdf.min.mjs': '3a88402882cfa3e7',
  'sdk/pdfjs/pdf.worker.min.mjs': '1e64c8240e54735e',
  'sdk/pdfjs/worker.mjs': '21f144522427f3a0',
  'sdk/pdfjs/shims.mjs': '3471dd7a8b1d45c8',
  'sdk/pdfjs/LICENSE': '0d542e0c8804e39a',
  'sdk/pdfjs/wasm/openjpeg.wasm': '7ea4b2b04613370a',
  'sdk/pdfjs/wasm/jbig2.wasm': '466f45c2a61a6981',
  'sdk/pdfjs/wasm/qcms_bg.wasm': '663d86126d5f5fcb',
  'sdk/pdfjs/wasm/LICENSE_OPENJPEG': 'a6af136f3e15038a',
  'sdk/pdfjs/wasm/LICENSE_JBIG2': '9e66b7f1b934a28b',
  'sdk/pdfjs/wasm/LICENSE_QCMS': '36d847ae882f6574',
  'sdk/pdfjs/wasm/LICENSE_PDFJS_OPENJPEG': '717fc62da03292db',
  'sdk/pdfjs/wasm/LICENSE_PDFJS_JBIG2': 'aad3cce09842e00e',
  'sdk/pdfjs/wasm/LICENSE_PDFJS_QCMS': '508a77d2e7b51d98',
  'sdk/pdfjs/iccs/CGATS001Compat-v2-micro.icc': '73e1ba37d2bad5ba',
  'sdk/pdfjs/iccs/LICENSE': '286e4fd7b447330b',
  'widgets/timer/index.html': '7ad7b8f2e29a03f8',
  'widgets/timer/words.js': 'eac14aa24ea7e82e',
  'widgets/stopwatch/index.html': '11bccf9e101dcc56',
  'widgets/stopwatch/words.js': '74b621582fffb52e',
  'widgets/task-timer/index.html': 'bb839de32e1ffd81',
  'widgets/task-timer/words.js': '72ffd03e052b8958',
  'widgets/calendar/index.html': '80a1a15927a2afec',
  'widgets/calendar/words.js': '219e0864ff0f892e',
  'widgets/calendar/cal-core.js': 'a4294a005c7669ae',
  'widgets/calendar/ics.js': 'a662e9ff0b8ae3c6',
  'widgets/calendar/links.js': 'd8b562d10649456c',
  'widgets/clock/index.html': 'ecc4ca07c2fd441b',
  'widgets/clock/words.js': 'c03de6a6bc97b3cd',
  'widgets/notes/index.html': 'adeea8ab82dd752c',
  'widgets/notes/words.js': '15b55d7b295606f5',
  'widgets/notes/fonts/CrayonLibre-21Board.woff2': '7456bd198b414e6c',
  'widgets/notes/fonts/CrayonLibre-LICENSE.txt': 'f4e7f373b9b99695',
  'widgets/notes/fonts/Excalifont-Regular.woff2': 'ee41ec4c06bfa072',
  'widgets/notes/fonts/Excalifont-OFL.txt': '862c615026e6b939',
  'widgets/todo/index.html': 'da7c015633388422',
  'widgets/todo/words.js': '5af45deb5e9f839a',
  'widgets/name-picker/index.html': 'c0144af7c277982f',
  'widgets/name-picker/style-bigname.js': '5086b3551d76937d',
  'widgets/name-picker/style-wheel.js': '65d3afe6a1f5cff3',
  'widgets/name-picker/style-spotlight.js': '608e451fb912f7cb',
  'widgets/name-picker/style-lotto.js': 'a1d625b79ca31935',
  'widgets/name-picker/style-versus.js': 'e79c319f82f2f47d',
  'widgets/name-picker/vs-lightning.js': '6d34946be8338ab8',
  'widgets/name-picker/vs-forged.js': '07556f56a9ccea89',
  'widgets/name-picker/vs-crest.js': '5215473e36a8b620',
  'widgets/name-picker/vs-comic.js': '282eeb9624080002',
  'widgets/name-picker/vs-flame.js': 'f7f0828ff757f68c',
  'widgets/name-picker/style-groups.js': '197797693e456b00',
  'widgets/name-picker/style-bracket.js': '40cf689a8dbbfdf2',
  'widgets/name-picker/words.js': 'fba3d4c0cbce8e57',
  'widgets/first-then-board/index.html': 'a20c5b676327e52e',
  'widgets/first-then-board/words.js': '49fbbf98f3c23060',
  'widgets/zones-check-in/index.html': 'dda6a7437d450a99',
  'widgets/zones-check-in/words.js': 'b38934b9de57ed2b',
  'widgets/this-or-that/index.html': '658854a002a3cf07',
  'widgets/this-or-that/words.js': '6d433736cea9a5f5',
  'widgets/carrots/index.html': '707f906163de796f',
  'widgets/carrots/words.js': 'cfb66a3208c52379',
  'widgets/carrots/list.js': '6e3171aa4c47e3c8',
  'widgets/carrots/carrots.js': '8cf6838a3d2092f5',
  'widgets/carrots/screens.js': 'f3cf25dac1ca4acb',
  'widgets/carrots/preview.html': '14d8f53612c93a61',
  'widgets/carrots/kit.js': '9578963ba06b5ec8',
  'widgets/carrots/modes/aquarium.js': 'd0ede0a5468649ab',
  'widgets/carrots/pics/aquarium.webp': '2d6487e4e81718dc',
  'widgets/carrots/modes/bedtime.js': '7c84b7e461c9ca7d',
  'widgets/carrots/pics/bedtime.webp': '8f8bd5f1813ea5be',
  'widgets/carrots/modes/big-sneeze.js': '3fa96c248037aaf7',
  'widgets/carrots/pics/big-sneeze.webp': '2c6170efadf36d83',
  'widgets/carrots/modes/boss-fight.js': 'fe4e3c77dd769963',
  'widgets/carrots/pics/boss-fight.webp': 'f3e198ac655db456',
  'widgets/carrots/modes/bridge.js': 'e1683595f0882e76',
  'widgets/carrots/pics/bridge.webp': '96c2bc4684ec009e',
  'widgets/carrots/modes/bubble-wrap.js': 'b473aadbbefcbb5f',
  'widgets/carrots/pics/bubble-wrap.webp': '2ebb118c12cd9a6b',
  'widgets/carrots/modes/bunny-hop.js': '66ceafab6df83ee2',
  'widgets/carrots/pics/bunny-hop.webp': '2c7099bf0e0a5a59',
  'widgets/carrots/modes/carrot-on-a-stick.js': '7eb3adafd880c22e',
  'widgets/carrots/pics/carrot-on-a-stick.webp': '2269e05d4c3e7ee2',
  'widgets/carrots/modes/carrot-patch.js': 'f77c0130240c9945',
  'widgets/carrots/pics/carrot-patch.webp': '5e71f8cffa0d7713',
  'widgets/carrots/modes/chain-reaction.js': '4fd9c9dee6f90998',
  'widgets/carrots/pics/chain-reaction.webp': 'f1153da3b5c1cf18',
  'widgets/carrots/modes/class-stock.js': 'd1905276deee670e',
  'widgets/carrots/pics/class-stock.webp': '4841d8bdffa68873',
  'widgets/carrots/modes/class-vs-me.js': 'ba173065728baf09',
  'widgets/carrots/pics/class-vs-me.webp': '3cbe219aec179448',
  'widgets/carrots/modes/clear-the-storm.js': 'cb6399489e2519eb',
  'widgets/carrots/pics/clear-the-storm.webp': 'ad87841be7081eee',
  'widgets/carrots/modes/coloring-page.js': '1aec31d24b0b9034',
  'widgets/carrots/pics/coloring-page.webp': '43283b4c41640166',
  'widgets/carrots/modes/constellation.js': '96e6aed38ccd0bbd',
  'widgets/carrots/pics/constellation.webp': '8a4373034519d4cb',
  'widgets/carrots/modes/cow-balloons.js': '88db18ac776a3967',
  'widgets/carrots/pics/cow-balloons.webp': '9f9f161d7602a301',
  'widgets/carrots/modes/decrypt.js': '2612fce533a8650d',
  'widgets/carrots/pics/decrypt.webp': '2c35caa7b57859c5',
  'widgets/carrots/modes/domino-run.js': '8ce4605b9e663c41',
  'widgets/carrots/pics/domino-run.webp': '277681586974e9bf',
  'widgets/carrots/modes/dot-to-dot.js': '82a78d1976812528',
  'widgets/carrots/pics/dot-to-dot.webp': 'd90105131bdc0258',
  'widgets/carrots/modes/egg-hatch.js': '423b61034f033aab',
  'widgets/carrots/pics/egg-hatch.webp': '5a3b7f9a1c9b89ff',
  'widgets/carrots/modes/elevator.js': 'ae9ef46405895470',
  'widgets/carrots/pics/elevator.webp': 'd6d5c842c65b0fc4',
  'widgets/carrots/modes/fancy-potato.js': '2884252eefe1272c',
  'widgets/carrots/pics/fancy-potato.webp': '1d4b517ca95cd743',
  'widgets/carrots/modes/final-drive.js': '06e8c6d9ca91c1c0',
  'widgets/carrots/pics/final-drive.webp': 'c5f43fd8cf9dc569',
  'widgets/carrots/modes/firefly-jar.js': '43f60a6eb309a223',
  'widgets/carrots/pics/firefly-jar.webp': '480b58890bc214aa',
  'widgets/carrots/modes/fog-of-war.js': 'ec7a022c981dc308',
  'widgets/carrots/pics/fog-of-war.webp': '2ede4f0f569491bc',
  'widgets/carrots/modes/frog-choir.js': 'e4ea0e7d474c573a',
  'widgets/carrots/pics/frog-choir.webp': 'ce6b6b633928b8be',
  'widgets/carrots/modes/frozen-surprise.js': 'b9e494b694d4c85e',
  'widgets/carrots/pics/frozen-surprise.webp': '58e13d7c615fbfa7',
  'widgets/carrots/modes/garden.js': 'd3b2e48c3e75602a',
  'widgets/carrots/pics/garden.webp': '65c187f6d15818fa',
  'widgets/carrots/modes/hippo-bath.js': 'db0f5e4fdb778de1',
  'widgets/carrots/pics/hippo-bath.webp': '45b9d464705ea2bd',
  'widgets/carrots/modes/hungry-blob.js': '51b08fc94e71dcda',
  'widgets/carrots/pics/hungry-blob.webp': '95f5561828931540',
  'widgets/carrots/modes/hungry-friend.js': '81d0d0cda4f5a33f',
  'widgets/carrots/pics/hungry-friend.webp': '89d713b70e1c4d51',
  'widgets/carrots/modes/hungry-monster.js': '0a54e9bc334a3c16',
  'widgets/carrots/pics/hungry-monster.webp': '3299c54e7e3c0b62',
  'widgets/carrots/modes/ice-block.js': 'd4c3d39b1c56a38c',
  'widgets/carrots/pics/ice-block.webp': 'bf93f780c21f6545',
  'widgets/carrots/modes/ice-cream-tower.js': 'eeb599d37b14b84f',
  'widgets/carrots/pics/ice-cream-tower.webp': 'e7e7b1fb56bd503b',
  'widgets/carrots/modes/installing.js': 'cb7c3f14ac149ac8',
  'widgets/carrots/pics/installing.webp': '0e342ddd8dc4f6e0',
  'widgets/carrots/modes/lantern-path.js': '5694018b04a5a942',
  'widgets/carrots/pics/lantern-path.webp': '4c646114cf41dac3',
  'widgets/carrots/modes/long-cat.js': 'efa99427d0d305f2',
  'widgets/carrots/pics/long-cat.webp': '5eee4eae1b20185a',
  'widgets/carrots/modes/magic-beanstalk.js': 'c761890e8970a9ca',
  'widgets/carrots/pics/magic-beanstalk.webp': 'd51f56b5f31ac30a',
  'widgets/carrots/modes/marble-jar.js': 'ca16670b4868a922',
  'widgets/carrots/pics/marble-jar.webp': '18541e3ce38ee872',
  'widgets/carrots/modes/marquee.js': 'e7d415c7370edb8a',
  'widgets/carrots/pics/marquee.webp': '5281260fb990a303',
  'widgets/carrots/modes/moon.js': 'e7c233466a8c1300',
  'widgets/carrots/pics/moon.webp': 'ee0d2c32a1069c1e',
  'widgets/carrots/modes/music-box.js': 'bb4d69321ae81195',
  'widgets/carrots/pics/music-box.webp': 'd2495b5a4a26bd22',
  'widgets/carrots/modes/one-class-band.js': '73e839ea3f50b20a',
  'widgets/carrots/pics/one-class-band.webp': 'ac3b375d3266b593',
  'widgets/carrots/modes/out-for-delivery.js': 'ed1184233a34e3ca',
  'widgets/carrots/pics/out-for-delivery.webp': '6c582ee7590ec13d',
  'widgets/carrots/modes/pebble-jar.js': '2208fb67d4398953',
  'widgets/carrots/pics/pebble-jar.webp': '3f846b775e562213',
  'widgets/carrots/modes/peekaboo.js': 'f8e351574bd3a81b',
  'widgets/carrots/pics/peekaboo.webp': 'a19d8b0ea51e8f71',
  'widgets/carrots/modes/penguin-slide.js': '34ee6abe1cb7a133',
  'widgets/carrots/pics/penguin-slide.webp': '75d3aa396c1c1eea',
  'widgets/carrots/modes/pinata.js': 'b6df7027ce242542',
  'widgets/carrots/pics/pinata.webp': '7f7a7c1ea7a5e4f9',
  'widgets/carrots/modes/pom-pom-jar.js': '80abbaa375ea04b8',
  'widgets/carrots/pics/pom-pom-jar.webp': '089d579477afa78a',
  'widgets/carrots/modes/pull-the-carrot.js': 'c2da8dc73d2e9c28',
  'widgets/carrots/pics/pull-the-carrot.webp': '732bf28a25a83497',
  'widgets/carrots/modes/quilt.js': '6a6e682d424094bd',
  'widgets/carrots/pics/quilt.webp': 'b195faaba6c44d61',
  'widgets/carrots/modes/rocket.js': '7e63390d66bd63ef',
  'widgets/carrots/pics/rocket.webp': '593bdac5a2721a3d',
  'widgets/carrots/modes/skyline.js': '789d40f64ff63529',
  'widgets/carrots/pics/skyline.webp': 'b8756b7662b94b15',
  'widgets/carrots/modes/snail.js': 'f7693ad8f4de89ed',
  'widgets/carrots/pics/snail.webp': '0844ae84395683fe',
  'widgets/carrots/modes/snake.js': 'd8b87c7742873386',
  'widgets/carrots/pics/snake.webp': '5851f3b182d6bea2',
  'widgets/carrots/modes/sneak-past-the-dragon.js': '561207f9616847e8',
  'widgets/carrots/pics/sneak-past-the-dragon.webp': 'a6c90b1082abbe38',
  'widgets/carrots/modes/snowball.js': 'de5312d8efd2be8b',
  'widgets/carrots/pics/snowball.webp': 'c277fb944e6dcd8f',
  'widgets/carrots/modes/split-flap-secret.js': 'd5d749a4a5329162',
  'widgets/carrots/pics/split-flap-secret.webp': '459e283162845e62',
  'widgets/carrots/modes/stained-glass.js': '7c170ea7eec648ba',
  'widgets/carrots/pics/stained-glass.webp': '3a4444502251c7e4',
  'widgets/carrots/modes/sticker-book.js': '84d6d19e10ebb21f',
  'widgets/carrots/pics/sticker-book.webp': 'a301bbb272f85983',
  'widgets/carrots/modes/sunrise.js': 'baf30bc10394a1c1',
  'widgets/carrots/pics/sunrise.webp': 'd9381a0b366b10ed',
  'widgets/carrots/modes/the-drop.js': '1310bc41c7794341',
  'widgets/carrots/pics/the-drop.webp': 'cc89c17251fe0470',
  'widgets/carrots/modes/treasure-chest.js': 'b19d0e0c81698005',
  'widgets/carrots/pics/treasure-chest.webp': '99dece1c26afd27d',
  'widgets/carrots/modes/tug-of-war.js': 'baf966ad7777d744',
  'widgets/carrots/pics/tug-of-war.webp': '1b4c2da951dcd1a2',
  'widgets/carrots/modes/volcano.js': 'cf13874992f7cc64',
  'widgets/carrots/pics/volcano.webp': '1d98661865a14e15',
  'widgets/carrots/modes/wobbly-tower.js': 'e308d4356c35cbf7',
  'widgets/carrots/pics/wobbly-tower.webp': '9e6a62a5baeafd39',
  'widgets/carrots/modes/zoom-out.js': '6febfd8f46fa1865',
  'widgets/carrots/pics/zoom-out.webp': '960a127176bb3e0f',
  'widgets/dice/index.html': '25367c6da8012d5a',
  'widgets/dice/words.js': 'd44371762ad81fb0',
  'widgets/dice/penny.js': '4446a62602d10149',
  'widgets/dice/solid.js': 'aa543e783e2cdeb0',
  'widgets/dice/webgl.js': '7bccd9786aea24f5',
  'widgets/dice/canvas.js': '71ef8db30703cdf0',
  'widgets/traffic-light/index.html': 'd42156198241d49c',
  'widgets/traffic-light/words.js': '86ef73af80d70a46',
  'widgets/noise-meter/index.html': '41a5c5bdb155f0b7',
  'widgets/noise-meter/words.js': 'd1485063d6bc9e4f',
  'widgets/youtube-player/index.html': 'f5893cccd15d30e8',
  'widgets/youtube-player/video-links.js': 'eb5822fd863afea5',
  'widgets/youtube-player/live.js': 'f326d695c2f556b9',
  'widgets/site-live.js': 'd1c3490ce83695bf',
  'widgets/youtube-player/words.js': 'df634f0dfa39bb2a',
  'widgets/mini-browser/index.html': '89771018e36c9208',
  'widgets/mini-browser/words.js': '772ecece511d65a6',
  'widgets/mini-browser/engine.js': '090550c065d573ae',
  'widgets/mini-browser/sites.js': '02e877a582b53f4f',
  'widgets/mini-browser/helper.js': '24353036589a7600',
  'widgets/calculator/index.html': 'efcdfafdc44e3d55',
  'widgets/calculator/words.js': '675d909820acbaba',
  'widgets/calculator/calc-engine.js': 'af78e9ef35bb08ea',
  'widgets/calculator/fonts/InterItalic-21Board.woff2': '010ed49308b8e8d4',
  'widgets/calculator/fonts/Inter-OFL.txt': '5b9321a4298cfeb6',
  'widgets/weather/index.html': '755f408533e3d8f8',
  'widgets/weather/words.js': '8d742f4fb6dae410',
  'widgets/sdk-playground/index.html': 'b29f6849ea9ca919',
  'widgets/timer/app/': 'e1874cd3098aa1bf',
  'widgets/timer/app/index.html': 'e1874cd3098aa1bf',
  'widgets/timer/app/manifest.webmanifest': '59762237de8e023b',
  'widgets/timer/app/icon-192.png': 'd7805475aea2ace5',
  'widgets/timer/app/icon-512.png': 'ca2204cfc7f6765e',
  'widgets/timer/app/icon-maskable-512.png': '8bffee9088f0271f',
  'widgets/timer/app/apple-touch-icon.png': '9c85eb45c5eddfe1',
  'widgets/name-picker/app/': 'b4272da1b576470c',
  'widgets/name-picker/app/index.html': 'b4272da1b576470c',
  'widgets/name-picker/app/manifest.webmanifest': '8b94e48cac3589f1',
  'widgets/name-picker/app/icon-192.png': '8928cd5692a22d83',
  'widgets/name-picker/app/icon-512.png': 'dd07e88096474a8e',
  'widgets/name-picker/app/icon-maskable-512.png': '20d4098f431b53f8',
  'widgets/name-picker/app/apple-touch-icon.png': 'c20d3e22cf05179a',
  'widgets/carrots/app/': '30e150f744e2ed95',
  'widgets/carrots/app/index.html': '30e150f744e2ed95',
  'widgets/carrots/app/manifest.webmanifest': '88fbf72204160629',
  'widgets/carrots/app/icon-192.png': '64ae77acf98fbc57',
  'widgets/carrots/app/icon-512.png': 'be6e9ce888e456c2',
  'widgets/carrots/app/icon-maskable-512.png': 'a9064dff054d7769',
  'widgets/carrots/app/apple-touch-icon.png': '1a775fe26bcfd51c',
  'widgets/calculator/app/': '7725b54081072639',
  'widgets/calculator/app/index.html': '7725b54081072639',
  'widgets/calculator/app/manifest.webmanifest': 'eb0f7822d1ba6d9a',
  'widgets/calculator/app/icon-192.png': '155ac0ed6abce6fe',
  'widgets/calculator/app/icon-512.png': 'e4516245ec8da673',
  'widgets/calculator/app/icon-maskable-512.png': '12cdec3e13a8d9b3',
  'widgets/calculator/app/apple-touch-icon.png': '126ee0f49a690693',
  'widgets/weather/app/': '5845255796882fa8',
  'widgets/weather/app/index.html': '5845255796882fa8',
  'widgets/weather/app/manifest.webmanifest': '8be0cb889bf14918',
  'widgets/weather/app/icon-192.png': '90d4522c6d2e668f',
  'widgets/weather/app/icon-512.png': '5a591bb4e34188f5',
  'widgets/weather/app/icon-maskable-512.png': 'ca14f943078d3661',
  'widgets/weather/app/apple-touch-icon.png': 'ecbc571f24744379'
};
const CACHE_PREFIX = '21board-';
const CACHE = CACHE_PREFIX + VERSION + '-' + BUILD;
// This version's files wait here as they download, until its copy is saved whole. The browser stops an install after 5
// minutes, which a slow connection can take: the next try goes on from what came. Nothing is ever answered from here, and
// it never counts as a copy. (Each version has its own, so no two versions' files are ever in one.)
const PART_PREFIX = CACHE_PREFIX + 'part-';
const PART = PART_PREFIX + BUILD;

importScripts('widgets/registry.js');

const SHELL_FILES = [
  './',
  'index.html',
  'board.js',
  'board-words.js',            // the board’s own words (board.js waits for them)
  'board-merge.js',            // Board Sync’s merge (and for it)
  'sdk/board21.js',
  'sdk/board21-dev.js',        // the widget dev window and lab (for widget developers; small)
  'sdk/dev/board-shell.js',
  'sdk/lab.html',
  'widgets/registry.js',
  'widgets/cards.js',          // the picture cards the Task Timer, First/Then, and To Do share (any widget may load them)
  'widgets/ccsd21.js',         // the school years the Calendar and Weather share (any widget may load them)
  'widgets/pictures.js',       // the picture code the Player and the Symbol Picker share (any widget may load it)
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',   // iPhone and iPad's Home Screen icon (index.html)
  // Settings → About (board.js, aboutSettings): the 21 gear, the goat, and the license texts it opens
  'icons/gear-21.png',
  'icons/goat.png',
  'LICENSE',
  'LICENSE-DOCS',
  // The board's font, Inter (board.js, "The board's font"), and its license
  'fonts/Inter-21Board.woff2',
  'fonts/Inter-OFL.txt',
  // 21Board apps: the host that runs a widget in a window of its own, and its words
  'sdk/app.js',
  'sdk/app-words.js',
  // The Symbol Picker (Board21.pickEmoji): its code, its data, and the data's licenses, loaded when it first opens
  'sdk/emoji/picker.js',
  'sdk/emoji/emoji.json',
  'sdk/emoji/school.json',
  'sdk/emoji/words-en.json',
  'sdk/emoji/words-es.json',
  'sdk/emoji/words-ru.json',
  'sdk/emoji/words-uk.json',
  'sdk/emoji/LICENSE.txt',
  // PDFs (Board21.pdf): 21Board's wrapper, and PDF.js with its WebAssembly parts, color profile, and licenses, loaded
  // on the first PDF
  'sdk/pdf.mjs',
  'sdk/pdfjs/pdf.min.mjs',
  'sdk/pdfjs/pdf.worker.min.mjs',
  'sdk/pdfjs/worker.mjs',
  'sdk/pdfjs/shims.mjs',
  'sdk/pdfjs/LICENSE',
  'sdk/pdfjs/wasm/openjpeg.wasm',
  'sdk/pdfjs/wasm/jbig2.wasm',
  'sdk/pdfjs/wasm/qcms_bg.wasm',
  'sdk/pdfjs/wasm/LICENSE_OPENJPEG',
  'sdk/pdfjs/wasm/LICENSE_JBIG2',
  'sdk/pdfjs/wasm/LICENSE_QCMS',
  'sdk/pdfjs/wasm/LICENSE_PDFJS_OPENJPEG',
  'sdk/pdfjs/wasm/LICENSE_PDFJS_JBIG2',
  'sdk/pdfjs/wasm/LICENSE_PDFJS_QCMS',
  'sdk/pdfjs/iccs/CGATS001Compat-v2-micro.icc',
  'sdk/pdfjs/iccs/LICENSE'
];

// (Not the district's own apps, `external`: they come from their own sites, which keep their own offline copies.
// Another site's page can't be part of this copy, and a window couldn't be given it from here anyway.)
const WIDGET_FILES = (self.BOARD21_WIDGETS || []).filter(widget => !widget.external)
  .flatMap(widget => (Array.isArray(widget.files) && widget.files.length ? widget.files : [widget.entry]));
// 21Board apps (README, "21Board apps"): each one's folder, written by tools/apps.js, at its own address and as its six
// files (tools/apps.js FILES). Offline, an app's address opens its app, not the board.
const APP_FILES = (self.BOARD21_WIDGETS || []).filter(widget => widget.app && !widget.external)
  .flatMap(widget => ['', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'].map(f => `widgets/${widget.id}/app/${f}`));
const PRECACHE = Array.from(new Set(SHELL_FILES.concat(WIDGET_FILES, APP_FILES)));

const fingerprint = async buf => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buf)), b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);

// A file from the server, and its bytes (null: the server has none to give). When the connection drops, or the server is
// too busy to answer, it's asked for twice more, 1 and 2 seconds apart, so that one hiccup doesn't cost the whole copy.
const download = async (url, tries = 3) => {
  try {
    const res = await fetch(new Request(url, { cache: 'reload' }));   // 'reload' skips the HTTP cache
    if (tries === 1 || (res.status < 500 && res.status !== 429)) return [res, res.ok ? await res.arrayBuffer() : null];
  } catch (e) { if (tries === 1) throw e; }
  await new Promise(done => setTimeout(done, 1000 * (4 - tries)));
  return download(url, tries - 1);
};

// Downloads this version's offline copy: every file, each one checked, and only then saved. (One download at a time.)
let saving = null;
const saveCopy = () => saving || (saving = (async () => {
  // A file that isn't the one this version was released with (the server has a newer or half-uploaded one, or
  // the network answered with a sign-in page) means no copy: when a new version is being installed, the
  // version in use stays, and the browser tries again at its next check.
  const wrong = why => { why = `21Board ${VERSION} (${BUILD}) wasn’t saved for offline use: ${why}`; console.error(why); throw new Error(why); };
  // (The list itself comes from widgets/registry.js as the server has it now.)
  if (PRECACHE.length !== Object.keys(FILES).length) wrong('the list of files on the server is not the one this version was released with');
  // A file as a copy has it, checked against its fingerprint. (null: it isn't there, isn't this version's, or can't be read.)
  const from = async (copy, url) => {
    const res = await copy.match(url), body = res && await res.arrayBuffer().catch(() => null);
    return body && await fingerprint(body) === FILES[url] ? new Response(body, { headers: res.headers }) : null;
  };
  const names = async start => (await caches.keys()).filter(n => n.startsWith(start));
  // Files another version left waiting: the ones this version shares move to its own, and the rest go.
  const part = await caches.open(PART), wait = (url, res) => part.put(url, res).catch(() => {});   // (no room: it isn't kept, that's all)
  for (const n of (await names(PART_PREFIX)).filter(n => n !== PART)) {
    const left = await caches.open(n);
    await Promise.all(PRECACHE.map(async url => { const res = await from(left, url); if (res) await wait(url, res); }));
    await caches.delete(n);
  }
  // A file this version shares with a copy already on this device, or that waits from an earlier try, comes from there,
  // checked as a download is. Only the rest are downloaded. (The newest copy is tried first.)
  const copies = await Promise.all((await names(CACHE_PREFIX)).reverse().map(n => caches.open(n)));
  const kept = async url => {
    for (const copy of copies) { const res = await from(copy, url); if (res) return res; }
    return null;
  };
  const files = await Promise.all(PRECACHE.map(async url => {
    const have = await kept(url);
    if (have) return [url, have];
    const [res, body] = await download(url);
    if (!body) wrong(`${url} on the server answered ${res.status}`);
    if (await fingerprint(body) !== FILES[url]) wrong(`${url} on the server is not the file this version was released with`);
    // A fresh Response (one that followed a redirect can't answer a page load), without the headers that
    // described the download: the body is saved unpacked, and this copy answers whatever the request says.
    const headers = new Headers(res.headers);
    ['Content-Encoding', 'Content-Length', 'Vary'].forEach(h => headers.delete(h));
    await wait(url, new Response(body, { headers }));
    return [url, new Response(body, { headers })];
  }));
  // (Each file stops waiting as it goes in, so the two never take up twice the room.)
  const cache = await caches.open(CACHE);
  await Promise.all(files.map(async ([url, res]) => { await part.delete(url).catch(() => {}); await cache.put(url, res); }));
  await caches.delete(PART).catch(() => {});
})().finally(() => { saving = null; }));

// Is every file of the copy there? A copy can go missing after it was saved: release 2026.11.10-30 deletes
// every copy but its own when it takes over, and a browser can drop one. GET_VERSION (below) then saves it again.
const address = file => new URL(file, self.location.href).href;
const copyWhole = async () => {
  const have = new Set((await (await caches.open(CACHE)).keys()).map(req => req.url));
  return PRECACHE.every(file => have.has(address(file)));
};

self.addEventListener('install', event => {
  // No skipWaiting() here. A first install has nothing to wait for; an update waits until "Update" is
  // tapped (SKIP_WAITING below) or every 21Board tab has closed.
  event.waitUntil(saveCopy());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // The copies of earlier versions go: the ones made before this version's (the browser lists copies in the
    // order they were made). Never a later one: a still newer version may have finished downloading while
    // this one was taking over, and it needs its copy when its turn comes.
    const names = (await caches.keys()).filter(n => n.startsWith(CACHE_PREFIX));
    await Promise.all(names.slice(0, Math.max(0, names.indexOf(CACHE))).map(n => caches.delete(n)));
    // No clients.claim() and no reloading of tabs here. Tabs that ran the previous version are handed to this
    // one by the browser and reload themselves (board.js, section 15). A tab that was opened before there was
    // any copy asks to be taken over (CLAIM) once it knows it is the same build.
  })());
});

self.addEventListener('message', event => {
  const msg = event.data || {};
  if (msg.type === 'SKIP_WAITING') {
    // "Update" was tapped. If this version is in charge already, the tab that asks was left on the old one
    // (a tab from before tabs restarted themselves, release 2026.11.10-30): start it again.
    const waiting = !!self.registration.waiting, tab = event.source;
    self.skipWaiting();
    if (!waiting && tab && tab.navigate) event.waitUntil(tab.navigate(tab.url).catch(() => {}));
  }
  // (CLAIM takes every 21Board tab that has no copy yet, not only the one that asks. One that runs another
  // build offers "Update" as soon as it sees this: board.js, section 15.)
  if (msg.type === 'CLAIM') event.waitUntil(self.clients.claim().catch(() => {}));
  if (msg.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    // copy: are this version's files all saved? If not, they are saved again now, and a second answer says
    // whether that worked (until then, board.js doesn't say "Ready to work offline").
    // urgent: URGENT_BELOW, read by a tab that has this copy waiting.
    const port = event.ports[0], answer = copy => port.postMessage({ version: VERSION, build: BUILD, files: PRECACHE.length, copy, urgent: URGENT_BELOW });
    event.waitUntil((async () => {
      const copy = await copyWhole().catch(() => false);
      answer(copy);
      if (!copy) answer(await saveCopy().then(() => true, () => false));
    })());
  }
});

const offlinePage = (title, text) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<style>@font-face{font-family:"Inter";src:url("${new URL('fonts/Inter-21Board.woff2', self.registration.scope)}") format("woff2");font-weight:100 900}</style>
<body style="margin:0;height:100vh;display:grid;place-items:center;font:16px 'Inter',system-ui;color:#6b7280;background:transparent;text-align:center;padding:16px">
<div><b style="color:#1f2937">${title}</b><br>${text}</div></body>`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // This version's own files always come from its saved copy, never from the network: what the server has
    // now may be a newer version. ("?kiosk=yes" and the like are the same file.)
    const saved = await cache.match(req, { ignoreSearch: true });
    if (saved) return saved;
    // Anything else (a page that isn't part of 21Board, such as one a widget's window went to) comes from the
    // network and isn't kept.
    try {
      return await fetch(req);
    } catch (err) {
      if (req.mode !== 'navigate') return new Response('', { status: 504, statusText: 'Offline' });
      // Offline, an address near an app (its folder without the slash, or anything deeper) goes to the app's own
      // address, so the page's relative addresses work. Only when the copy has it.
      const near = req.destination === 'document' && /^(.*\/widgets\/([a-z0-9-]+)\/app)(\/.+)?$/.exec(url.pathname);
      const scope = new URL(self.registration.scope);
      if (near && (near[3] || url.pathname === near[1]) && near[1].startsWith(scope.pathname)) {
        const to = url.origin + near[1] + '/';
        if (await cache.match(to)) return Response.redirect(to + url.search, 302);
      }
      // Offline: a page address inside the board's scope gets the board itself; a widget window says why it is empty.
      const board = req.destination === 'document' && await cache.match('index.html');
      if (board) return board;
      // One of this version's own files, or the board: the copy isn't there. Anything else in a window was never
      // part of it. (Each text is a mirror of its row in board-words.js, which a worker can’t read. node tools/words.js
      // checks that they match.)
      return req.destination === 'document' || PRECACHE.some(file => address(file) === url.origin + url.pathname) ? offlinePage(/* words: offline.notYetTitle */ 'Not available offline yet', /* words: offline.notYetText */ 'Connect to the internet once so 21Board can save this for offline use.')
        : offlinePage(/* words: offline.widgetTitle */ 'This widget needs a connection', /* words: offline.widgetText */ 'Only built-in widgets are kept for offline use.');
    }
  })());
});
