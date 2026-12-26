/*
 * Carrots: every mode there is, in the order its category shows it. The shell, the two screens, and the tests read this.
 *
 * A mode:
 *   key       its name in saved data and its files: modes/<key>.js and pics/<key>.webp. Never change it.
 *   cat       its category, one of CATS.
 *   name      its row in words.js. Every word in this file is a row's key. The row after it, <name>.say, is its one line on
 *             the first screen. A mode with no such row shows none.
 *   goal      [fewest steps, the goal at first, most steps].
 *   goalBy    { option: { value: [fewest, first, most] } }: another range while that option has that value.
 *   letters   true: the mode spells the reward, so its goal starts at the reward's number of letters. (The reward is what
 *             teachers know as the finish line: the words the class reads at the goal.)
 *   rewardMax the most letters its reward can have, when it's fewer than 60.
 *   kit       true: it's built on kit.js.
 *   top       true: its words, or its ending, are along its top edge. On the settings screen it plays below the title, which would cover them.
 *   keeps     the row for the switch that empties what it keeps between rounds, such as its shelf. It shows once there's some.
 *   keepsRun  true: that switch starts the run over too, since the steps are part of what it keeps, such as a tower's floors.
 *   opts      its own options, in the order the settings screen shows them:
 *     { key, label, hint?, def, values: { value: row, … } }   one of a few choices. A row can be null for a number.
 *     { key, label, hint?, def, values, pick: true }          the same, in a menu: which one the first round shows. The
 *                                                              rounds after it are a surprise (Carrots.pick).
 *     { key, label, hint?, def: true | false }                on or off.
 *     { key, label, hint?, text: 24, ghost? }                 words the teacher types, 24 letters at most, over the grey
 *                                                              ghost words. They're saved in words, not in opts.
 */
'use strict';
self.CARROTS_LIST = (() => {
  // The ready-made rewards. A cheer is said at the goal. A prize is something to look forward to, so a mode that shows
  // what the class is working toward can show it from the start (Carrots.prize).
  const REWARDS = [
    { key: 'youDidIt', label: 'reward.youDidIt' }, { key: 'greatJob', label: 'reward.greatJob' }, { key: 'weDidIt', label: 'reward.weDidIt' },
    { key: 'recess', label: 'reward.recess', prize: true }, { key: 'freeTime', label: 'reward.freeTime', prize: true },
    { key: 'games', label: 'reward.games', prize: true }, { key: 'movie', label: 'reward.movie', prize: true },
    { key: 'pajamas', label: 'reward.pajamas', prize: true }, { key: 'dance', label: 'reward.dance', prize: true }
  ];
  const CATS = [
    { key: 'team', label: 'cat.team', color: '#2563eb' }, { key: 'goal', label: 'cat.goal', color: '#15803d' }, { key: 'reward', label: 'cat.reward', color: '#c2740a' },
    { key: 'silly', label: 'cat.silly', color: '#d0317f' }, { key: 'calm', label: 'cat.calm', color: '#0e8a9c' }, { key: 'mystery', label: 'cat.mystery', color: '#7c3aed' },
    { key: 'journey', label: 'cat.journey', color: '#c2521a' }, { key: 'music', label: 'cat.music', color: '#c5283d' }
  ];
  const MODES = [
    // ---- Teamwork
    { key: 'boss-fight', top: true, cat: 'team', name: 'mode.bossFight', goal: [2, 10, 40], opts: [
      { key: 'boss', label: 'bossFight.name', text: 24, ghost: 'bossFight.boss' }, { key: 'look', label: 'bossFight.look', def: 'silly', values: { silly: 'bossFight.look.silly', fierce: 'bossFight.look.fierce' } }] },
    { key: 'bridge', top: true, cat: 'team', name: 'mode.bridge', goal: [3, 10, 30], opts: [
      { key: 'land', label: 'bridge.land', hint: 'bridge.land.hint', pick: true, def: 'meadow', values: { meadow: 'bridge.land.meadow', canyon: 'bridge.land.canyon', snow: 'bridge.land.snow', candy: 'bridge.land.candy' } }] },
    { key: 'chain-reaction', cat: 'team', name: 'mode.chainReaction', goal: [3, 8, 24], opts: [
      { key: 'job', label: 'chainReaction.job', hint: 'chainReaction.job.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', pancake: 'chainReaction.job.pancake', flower: 'chainReaction.job.flower', party: 'chainReaction.job.party' } },
      { key: 'names', label: 'chainReaction.names', hint: 'chainReaction.names.hint', def: true }] },
    { key: 'class-vs-me', top: true, cat: 'team', name: 'mode.classVsMe', goal: [3, 10, 30], opts: [
      { key: 'lead', label: 'classVsMe.lead', hint: 'classVsMe.lead.hint', def: '3', values: { 2: null, 3: null, 5: null, none: 'classVsMe.lead.none' } },
      { key: 'team', label: 'classVsMe.team', text: 14, ghost: 'classVsMe.klass' }, { key: 'name', label: 'classVsMe.name', text: 14, ghost: 'classVsMe.me' }] },
    { key: 'domino-run', cat: 'team', name: 'mode.dominoRun', goal: [3, 10, 30], opts: [
      { key: 'pic', label: 'dominoRun.pic', hint: 'dominoRun.pic.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', heart: 'dominoRun.pic.heart', star: 'dominoRun.pic.star', smile: 'dominoRun.pic.smile', carrot: 'dominoRun.pic.carrot', rocket: 'dominoRun.pic.rocket', cat: 'dominoRun.pic.cat', crown: 'dominoRun.pic.crown' } }] },
    { key: 'pull-the-carrot', cat: 'team', name: 'mode.pullTheCarrot', goal: [2, 6, 15], opts: [] },
    { key: 'quilt', cat: 'team', name: 'mode.quilt', goal: [3, 12, 40], opts: [
      { key: 'friend', label: 'quilt.friend', hint: 'quilt.friend.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', bear: 'quilt.friend.bear', cat: 'quilt.friend.cat', penguin: 'quilt.friend.penguin', dragon: 'quilt.friend.dragon' } }] },
    { key: 'rocket', kit: true, cat: 'team', name: 'mode.rocket', goal: [3, 10, 20], opts: [
      { key: 'look', label: 'rocket.look', def: 'build', values: { build: 'rocket.look.build', go: 'rocket.look.go' } },
      { key: 'st1', label: 'rocket.first', hint: 'rocket.first.hint', text: 20, ghost: 'rocket.station.s1' }] },
    { key: 'tug-of-war', kit: true, top: true, cat: 'team', name: 'mode.tugOfWar', goal: [3, 10, 30], opts: [
      { key: 'start', label: 'tugOfWar.start', def: 'middle', values: { middle: 'tugOfWar.start.middle', his: 'tugOfWar.start.his' } }] },

    // ---- Goals
    { key: 'carrot-patch', kit: true, cat: 'goal', name: 'mode.carrotPatch', goal: [3, 10, 30], keeps: 'carrotPatch.clear', opts: [] },
    { key: 'class-stock', top: true, cat: 'goal', name: 'mode.classStock', goal: [2, 10, 30], opts: [
      { key: 'ticker', label: 'classStock.name', text: 6, ghost: 'classStock.ticker' }, { key: 'prices', label: 'classStock.prices', hint: 'classStock.prices.hint', def: true }] },
    { key: 'elevator', cat: 'goal', name: 'mode.elevator', goal: [2, 20, 100], opts: [
      { key: 'music', label: 'elevator.music', def: false }, { key: 'stops', label: 'elevator.stops', hint: 'elevator.stops.hint', def: true },
      { key: 'stop1', label: 'elevator.stop1.label', hint: 'elevator.stop1.hint', text: 24, ghost: 'elevator.stop1' },
      { key: 'stop2', label: 'elevator.stop2.label', text: 24, ghost: 'elevator.stop2' }, { key: 'stop3', label: 'elevator.stop3.label', text: 24, ghost: 'elevator.stop3' }] },
    { key: 'magic-beanstalk', cat: 'goal', name: 'mode.magicBeanstalk', goal: [2, 10, 30], opts: [] },
    { key: 'marble-jar', cat: 'goal', name: 'mode.marbleJar', goal: [3, 20, 60], opts: [] },
    { key: 'pebble-jar', cat: 'goal', name: 'mode.pebbleJar', goal: [3, 10, 30], opts: [] },
    { key: 'pom-pom-jar', cat: 'goal', name: 'mode.pomPomJar', goal: [5, 30, 100], opts: [
      { key: 'arrange', label: 'pomPomJar.arrange', def: 'auto', values: { auto: 'pomPomJar.arrange.auto', ten: 'pomPomJar.arrange.ten', frame: 'pomPomJar.arrange.frame' } }] },
    { key: 'skyline', cat: 'goal', name: 'mode.skyline', goal: [3, 10, 30], keeps: 'skyline.clear', keepsRun: true, opts: [
      { key: 'towers', label: 'skyline.towers', hint: 'skyline.towers.hint', def: '6', values: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null, 7: null, 8: null } }] },
    { key: 'sticker-book', top: true, cat: 'goal', name: 'mode.stickerBook', goal: [3, 10, 40], opts: [
      { key: 'per', label: 'stickerBook.per', hint: 'stickerBook.per.hint', def: '10', values: { 6: null, 8: null, 10: null } }] },
    { key: 'volcano', kit: true, top: true, cat: 'goal', name: 'mode.volcano', goal: [3, 10, 50], goalBy: { count: { number: [10, 100, 1000] } }, opts: [
      { key: 'count', label: 'volcano.count', hint: 'volcano.count.hint', def: 'steps', values: { steps: 'volcano.count.steps', number: 'volcano.count.number' } },
      { key: 'erupt', label: 'volcano.erupt', def: 'confetti', values: { confetti: 'volcano.erupt.confetti', popcorn: 'volcano.erupt.popcorn', stars: 'volcano.erupt.stars', lava: 'volcano.erupt.lava' } }] },

    // ---- Rewards
    { key: 'installing', top: true, cat: 'reward', name: 'mode.installing', goal: [2, 10, 30], opts: [
      { key: 'secret', label: 'installing.secret', hint: 'installing.secret.hint', def: false }, { key: 'lines', label: 'installing.lines', hint: 'installing.lines.hint', def: true }] },
    { key: 'marquee', cat: 'reward', name: 'mode.marquee', goal: [2, 8, 40], letters: true, rewardMax: 28, opts: [
      { key: 'secret', label: 'marquee.secret', hint: 'marquee.secret.hint', def: false }, { key: 'crowd', label: 'marquee.crowd', def: true }] },
    { key: 'out-for-delivery', top: true, cat: 'reward', name: 'mode.outForDelivery', goal: [3, 10, 30], opts: [] },
    { key: 'pinata', cat: 'reward', name: 'mode.pinata', goal: [2, 10, 30], opts: [
      { key: 'shape', label: 'pinata.shape', def: 'burro', values: { burro: 'pinata.shape.burro', star: 'pinata.shape.star', carrot: 'pinata.shape.carrot' } }] },
    { key: 'snake', cat: 'reward', name: 'mode.snake', goal: [3, 10, 40], letters: true, rewardMax: 24, opts: [
      { key: 'order', label: 'snake.order', def: 'mixed', values: { mixed: 'snake.order.mixed', inorder: 'snake.order.inorder' } }] },
    { key: 'treasure-chest', kit: true, cat: 'reward', name: 'mode.treasureChest', goal: [2, 6, 40], opts: [
      { key: 'look', label: 'treasureChest.look', def: 'chest', values: { chest: 'treasureChest.look.chest', gift: 'treasureChest.look.gift' } },
      { key: 'per', label: 'treasureChest.per', def: '1', values: { 1: null, 2: null, 3: null, 5: null } },
      { key: 'card', label: 'treasureChest.card', def: 'auto', values: { auto: 'treasureChest.card.auto', star: 'treasureChest.card.star', recess: 'treasureChest.card.recess',
        movie: 'treasureChest.card.movie', pajamas: 'treasureChest.card.pajamas', pizza: 'treasureChest.card.pizza', games: 'treasureChest.card.games' } }] },

    // ---- Silly
    { key: 'big-sneeze', cat: 'silly', name: 'mode.bigSneeze', goal: [3, 10, 30], opts: [] },
    { key: 'cow-balloons', cat: 'silly', name: 'mode.cowBalloons', goal: [3, 10, 30], opts: [] },
    { key: 'fancy-potato', cat: 'silly', name: 'mode.fancyPotato', goal: [3, 10, 20], keeps: 'fancyPotato.clear', opts: [] },
    { key: 'hippo-bath', cat: 'silly', name: 'mode.hippoBath', goal: [2, 10, 40], opts: [
      { key: 'look', label: 'hippoBath.look', def: 'turns', values: { turns: 'hippoBath.look.turns', beard: 'hippoBath.look.beard', stache: 'hippoBath.look.stache',
        wig: 'hippoBath.look.wig', horn: 'hippoBath.look.horn' } }] },
    { key: 'hungry-blob', top: true, cat: 'silly', name: 'mode.hungryBlob', goal: [3, 10, 30], opts: [
      { key: 'ending', label: 'hungryBlob.ending', hint: 'hungryBlob.ending.hint', def: 'burp', values: { burp: 'hungryBlob.ending.burp', split: 'hungryBlob.ending.split' } },
      { key: 'flavor', label: 'hungryBlob.flavor', def: 'lime', values: { lime: 'hungryBlob.flavor.lime', cherry: 'hungryBlob.flavor.cherry', berry: 'hungryBlob.flavor.berry', grape: 'hungryBlob.flavor.grape' } }] },
    { key: 'hungry-friend', cat: 'silly', name: 'mode.hungryFriend', goal: [2, 10, 30], opts: [
      { key: 'ending', label: 'hungryFriend.ending', hint: 'hungryFriend.ending.hint', def: 'burp', values: { burp: 'hungryFriend.ending.burp', polite: 'hungryFriend.ending.polite' } },
      { key: 'fur', label: 'hungryFriend.fur', def: 'blue', values: { blue: 'hungryFriend.fur.blue', purple: 'hungryFriend.fur.purple', green: 'hungryFriend.fur.green' } }] },
    { key: 'hungry-monster', cat: 'silly', name: 'mode.hungryMonster', goal: [3, 10, 30], opts: [] },
    { key: 'ice-cream-tower', cat: 'silly', name: 'mode.iceCreamTower', goal: [3, 10, 25], opts: [] },
    { key: 'long-cat', cat: 'silly', name: 'mode.longCat', goal: [3, 12, 40], opts: [] },
    { key: 'snowball', top: true, cat: 'silly', name: 'mode.snowball', goal: [2, 10, 30], opts: [] },
    { key: 'wobbly-tower', top: true, cat: 'silly', name: 'mode.wobblyTower', goal: [3, 10, 24], opts: [] },

    // ---- Calm
    { key: 'aquarium', cat: 'calm', name: 'mode.aquarium', goal: [3, 10, 30], opts: [{ key: 'spots', label: 'aquarium.spots', hint: 'aquarium.spots.hint', def: true }] },
    { key: 'bedtime', cat: 'calm', name: 'mode.bedtime', goal: [3, 8, 30], opts: [] },
    { key: 'clear-the-storm', cat: 'calm', name: 'mode.clearTheStorm', goal: [2, 10, 30], opts: [] },
    { key: 'coloring-page', cat: 'calm', name: 'mode.coloringPage', goal: [2, 10, 40], opts: [
      { key: 'pic', label: 'coloringPage.pic', hint: 'coloringPage.pic.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', whale: 'coloringPage.pic.whale', lion: 'coloringPage.pic.lion', turtle: 'coloringPage.pic.turtle' } }] },
    { key: 'firefly-jar', top: true, cat: 'calm', name: 'mode.fireflyJar', goal: [3, 12, 40], opts: [] },
    { key: 'garden', top: true, cat: 'calm', name: 'mode.garden', goal: [2, 10, 30], keeps: 'garden.clear', opts: [
      { key: 'flower', label: 'garden.flower', hint: 'garden.flower.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', sunflower: 'garden.flower.sunflower', daisy: 'garden.flower.daisy',
        cosmos: 'garden.flower.cosmos', cornflower: 'garden.flower.cornflower', marigold: 'garden.flower.marigold', poppy: 'garden.flower.poppy' } }] },
    { key: 'lantern-path', top: true, cat: 'calm', name: 'mode.lanternPath', goal: [3, 10, 24], opts: [] },
    { key: 'moon', cat: 'calm', name: 'mode.moon', goal: [2, 10, 30], opts: [] },
    { key: 'stained-glass', cat: 'calm', name: 'mode.stainedGlass', goal: [2, 12, 40], opts: [
      { key: 'pic', label: 'stainedGlass.pic', hint: 'stainedGlass.pic.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', fox: 'stainedGlass.pic.fox', owl: 'stainedGlass.pic.owl',
        whale: 'stainedGlass.pic.whale', butterfly: 'stainedGlass.pic.butterfly' } }] },
    { key: 'sunrise', cat: 'calm', name: 'mode.sunrise', goal: [3, 10, 30], opts: [] },

    // ---- Mystery
    { key: 'bubble-wrap', kit: true, cat: 'mystery', name: 'mode.bubbleWrap', goal: [6, 24, 48], opts: [
      { key: 'order', label: 'bubbleWrap.order', def: 'order', values: { order: 'bubbleWrap.order.order', tap: 'bubbleWrap.order.tap' } }] },
    { key: 'constellation', cat: 'mystery', name: 'mode.constellation', goal: [3, 10, 40], opts: [
      { key: 'fig', label: 'constellation.fig', hint: 'constellation.fig.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', bear: 'constellation.fig.bear', fox: 'constellation.fig.fox',
        owl: 'constellation.fig.owl', bunny: 'constellation.fig.bunny', turtle: 'constellation.fig.turtle', dragon: 'constellation.fig.dragon' } }] },
    { key: 'decrypt', top: true, cat: 'mystery', name: 'mode.decrypt', goal: [2, 10, 40], letters: true, rewardMax: 40, opts: [
      { key: 'key', label: 'decrypt.showKey', hint: 'decrypt.showKey.hint', def: true }] },
    { key: 'dot-to-dot', cat: 'mystery', name: 'mode.dotToDot', goal: [3, 10, 40], opts: [
      { key: 'pic', label: 'dotToDot.pic', hint: 'dotToDot.pic.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', whale: 'dotToDot.pic.whale', rocket: 'dotToDot.pic.rocket', dino: 'dotToDot.pic.dino', butterfly: 'dotToDot.pic.butterfly', cat: 'dotToDot.pic.cat', elephant: 'dotToDot.pic.elephant' } }] },
    { key: 'egg-hatch', top: true, cat: 'mystery', name: 'mode.eggHatch', goal: [2, 8, 30], keeps: 'eggHatch.empty', opts: [
      { key: 'pet', label: 'eggHatch.pet', hint: 'eggHatch.pet.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', chick: 'eggHatch.pet.chick', dragon: 'eggHatch.pet.dragon',
        owl: 'eggHatch.pet.owl', dino: 'eggHatch.pet.dino', penguin: 'eggHatch.pet.penguin', axolotl: 'eggHatch.pet.axolotl', octopus: 'eggHatch.pet.octopus', robot: 'eggHatch.pet.robot' } }] },
    { key: 'fog-of-war', top: true, cat: 'mystery', name: 'mode.fogOfWar', goal: [3, 10, 30], opts: [{ key: 'grid', label: 'fogOfWar.grid', hint: 'fogOfWar.grid.hint', def: true }] },
    { key: 'frozen-surprise', cat: 'mystery', name: 'mode.frozenSurprise', goal: [2, 8, 30], opts: [
      { key: 'inside', label: 'frozenSurprise.inside', hint: 'frozenSurprise.inside.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', mammoth: 'frozenSurprise.inside.mammoth', flamingo: 'frozenSurprise.inside.flamingo',
        sloth: 'frozenSurprise.inside.sloth', cactus: 'frozenSurprise.inside.cactus', yeti: 'frozenSurprise.inside.yeti', narwhal: 'frozenSurprise.inside.narwhal' } }] },
    { key: 'ice-block', cat: 'mystery', name: 'mode.iceBlock', goal: [2, 8, 30], opts: [
      { key: 'friend', label: 'iceBlock.friend', hint: 'iceBlock.friend.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', frog: 'iceBlock.friend.frog', dodo: 'iceBlock.friend.dodo', alien: 'iceBlock.friend.alien', fish: 'iceBlock.friend.fish' } }] },
    { key: 'peekaboo', top: true, cat: 'mystery', name: 'mode.peekaboo', goal: [2, 8, 30], opts: [
      { key: 'who', label: 'peekaboo.pick', hint: 'peekaboo.pick.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', bunny: 'peekaboo.who.bunny', fox: 'peekaboo.who.fox', panda: 'peekaboo.who.panda', elephant: 'peekaboo.who.elephant', giraffe: 'peekaboo.who.giraffe', flamingo: 'peekaboo.who.flamingo', skunk: 'peekaboo.who.skunk', trex: 'peekaboo.who.trex' } },
      { key: 'level', label: 'peekaboo.level', hint: 'peekaboo.level.hint', def: 'easy', values: { easy: 'peekaboo.level.easy', tricky: 'peekaboo.level.tricky' } }] },
    { key: 'split-flap-secret', cat: 'mystery', name: 'mode.splitFlapSecret', goal: [2, 8, 30], letters: true, rewardMax: 28, opts: [
      { key: 'order', label: 'splitFlapSecret.order', def: 'mixed', values: { mixed: 'splitFlapSecret.order.mixed', inorder: 'splitFlapSecret.order.inorder' } },
      { key: 'pigeon', label: 'splitFlapSecret.pigeon', def: true }] },

    // ---- Journey
    { key: 'bunny-hop', top: true, cat: 'journey', name: 'mode.bunnyHop', goal: [2, 10, 30], opts: [
      { key: 'stones', label: 'bunnyHop.stones', def: '1', values: { 1: 'bunnyHop.stones.by1', 2: 'bunnyHop.stones.by2', 5: 'bunnyHop.stones.by5', 10: 'bunnyHop.stones.by10', down: 'bunnyHop.stones.down', blank: 'bunnyHop.stones.blank' } }] },
    { key: 'carrot-on-a-stick', cat: 'journey', name: 'mode.carrotOnAStick', goal: [3, 10, 30], opts: [] },
    { key: 'final-drive', top: true, cat: 'journey', name: 'mode.finalDrive', goal: [2, 10, 30], opts: [
      { key: 'ball', label: 'finalDrive.ball', def: 'soccer', values: { soccer: 'finalDrive.ball.soccer', football: 'finalDrive.ball.football' } }] },
    { key: 'penguin-slide', cat: 'journey', name: 'mode.penguinSlide', goal: [3, 10, 40], opts: [
      { key: 'trick', label: 'penguinSlide.trick', def: 'surprise', values: { surprise: 'surprise', flop: 'penguinSlide.trick.flop', flip: 'penguinSlide.trick.flip', spin: 'penguinSlide.trick.spin', ball: 'penguinSlide.trick.ball' } },
      { key: 'judges', label: 'penguinSlide.judges', def: true }] },
    { key: 'snail', cat: 'journey', name: 'mode.snail', goal: [3, 10, 30], opts: [] },
    { key: 'sneak-past-the-dragon', cat: 'journey', name: 'mode.sneakPastTheDragon', goal: [3, 10, 30], opts: [] },
    { key: 'zoom-out', top: true, cat: 'journey', name: 'mode.zoomOut', goal: [2, 10, 40], opts: [
      { key: 'way', label: 'zoomOut.way', def: 'out', values: { out: 'zoomOut.way.out', in: 'zoomOut.way.in' } }] },

    // ---- Music
    { key: 'frog-choir', cat: 'music', name: 'mode.frogChoir', goal: [3, 8, 24], opts: [
      { key: 'notes', label: 'frogChoir.notes', hint: 'frogChoir.notes.hint', def: true }, { key: 'names', label: 'frogChoir.names', def: true }] },
    { key: 'music-box', top: true, cat: 'music', name: 'mode.musicBox', goal: [3, 10, 30], opts: [
      { key: 'song', label: 'musicBox.song', hint: 'musicBox.song.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', twinkle: 'musicBox.song.twinkle', birthday: 'musicBox.song.birthday',
        jacques: 'musicBox.song.jacques', spider: 'musicBox.song.spider', ode: 'musicBox.song.ode', shchedryk: 'musicBox.song.shchedryk' } },
      { key: 'play', label: 'musicBox.play', hint: 'musicBox.play.hint', def: true }] },
    { key: 'one-class-band', top: true, cat: 'music', name: 'mode.oneClassBand', goal: [2, 9, 30], opts: [
      { key: 'song', label: 'oneClassBand.song', hint: 'oneClassBand.song.hint', pick: true, def: 'parade', values: { parade: 'oneClassBand.song.parade', calypso: 'oneClassBand.song.calypso', swing: 'oneClassBand.song.swing' } },
      { key: 'riffs', label: 'oneClassBand.riffs', hint: 'oneClassBand.riffs.hint', def: true }] },
    { key: 'the-drop', cat: 'music', name: 'mode.theDrop', goal: [3, 8, 40], opts: [
      { key: 'style', label: 'theDrop.style', def: 'party', values: { party: 'theDrop.style.party', arcade: 'theDrop.style.arcade', hiphop: 'theDrop.style.hiphop' } },
      { key: 'beat', label: 'theDrop.beat', hint: 'theDrop.beat.hint', def: false }] }
  ];
  const byKey = Object.fromEntries(MODES.map(m => [m.key, m])), rewardBy = Object.fromEntries(REWARDS.map(r => [r.key, r]));
  // A mode's goal range with these options: [fewest, first, most].
  const range = (m, opts) => {
    for (const k in m.goalBy || {}) { const r = m.goalBy[k][opts && opts[k]]; if (r) return r; }
    return m.goal;
  };
  return { MODES, CATS, REWARDS, byKey, rewardBy, range, WORDS_MAX: 60, GOAL_MAX: 1000 };
})();
