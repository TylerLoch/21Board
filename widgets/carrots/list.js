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
    { key: 'tug-of-war', kit: true, cat: 'team', name: 'mode.tugOfWar', goal: [3, 10, 30], opts: [
      { key: 'start', label: 'tugOfWar.start', def: 'middle', values: { middle: 'tugOfWar.start.middle', his: 'tugOfWar.start.his' } }] },
    { key: 'pull-the-carrot', cat: 'team', name: 'mode.pullTheCarrot', goal: [2, 6, 15], opts: [] },
    { key: 'domino-run', cat: 'team', name: 'mode.dominoRun', goal: [3, 10, 30], opts: [
      { key: 'pic', label: 'dominoRun.pic', hint: 'dominoRun.pic.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', heart: 'dominoRun.pic.heart', star: 'dominoRun.pic.star', smile: 'dominoRun.pic.smile', carrot: 'dominoRun.pic.carrot', rocket: 'dominoRun.pic.rocket', cat: 'dominoRun.pic.cat', crown: 'dominoRun.pic.crown' } }] },

    // ---- Goals
    { key: 'volcano', kit: true, cat: 'goal', name: 'mode.volcano', goal: [3, 10, 50], goalBy: { count: { number: [10, 100, 1000] } }, opts: [
      { key: 'count', label: 'volcano.count', hint: 'volcano.count.hint', def: 'steps', values: { steps: 'volcano.count.steps', number: 'volcano.count.number' } },
      { key: 'erupt', label: 'volcano.erupt', def: 'confetti', values: { confetti: 'volcano.erupt.confetti', popcorn: 'volcano.erupt.popcorn', stars: 'volcano.erupt.stars', lava: 'volcano.erupt.lava' } }] },
    { key: 'marble-jar', cat: 'goal', name: 'mode.marbleJar', goal: [3, 20, 60], opts: [] },
    { key: 'class-stock', cat: 'goal', name: 'mode.classStock', goal: [2, 10, 30], opts: [
      { key: 'ticker', label: 'classStock.name', text: 6, ghost: 'classStock.ticker' }, { key: 'prices', label: 'classStock.prices', hint: 'classStock.prices.hint', def: true }] },
    { key: 'pom-pom-jar', cat: 'goal', name: 'mode.pomPomJar', goal: [5, 30, 100], opts: [
      { key: 'arrange', label: 'pomPomJar.arrange', def: 'auto', values: { auto: 'pomPomJar.arrange.auto', ten: 'pomPomJar.arrange.ten', frame: 'pomPomJar.arrange.frame' } }] },
    { key: 'elevator', cat: 'goal', name: 'mode.elevator', goal: [2, 20, 100], opts: [
      { key: 'music', label: 'elevator.music', def: false }, { key: 'stops', label: 'elevator.stops', hint: 'elevator.stops.hint', def: true },
      { key: 'stop1', label: 'elevator.stop1.label', hint: 'elevator.stop1.hint', text: 24, ghost: 'elevator.stop1' },
      { key: 'stop2', label: 'elevator.stop2.label', text: 24, ghost: 'elevator.stop2' }, { key: 'stop3', label: 'elevator.stop3.label', text: 24, ghost: 'elevator.stop3' }] },
    { key: 'pebble-jar', cat: 'goal', name: 'mode.pebbleJar', goal: [3, 10, 30], opts: [] },
    { key: 'skyline', cat: 'goal', name: 'mode.skyline', goal: [3, 10, 30], keeps: 'skyline.clear', keepsRun: true, opts: [
      { key: 'towers', label: 'skyline.towers', hint: 'skyline.towers.hint', def: '6', values: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null, 7: null, 8: null } }] },

    // ---- Rewards
    { key: 'treasure-chest', kit: true, cat: 'reward', name: 'mode.treasureChest', goal: [2, 6, 40], opts: [
      { key: 'look', label: 'treasureChest.look', def: 'chest', values: { chest: 'treasureChest.look.chest', gift: 'treasureChest.look.gift' } },
      { key: 'per', label: 'treasureChest.per', def: '1', values: { 1: null, 2: null, 3: null, 5: null } },
      { key: 'card', label: 'treasureChest.card', def: 'auto', values: { auto: 'treasureChest.card.auto', star: 'treasureChest.card.star', recess: 'treasureChest.card.recess',
        movie: 'treasureChest.card.movie', pajamas: 'treasureChest.card.pajamas', pizza: 'treasureChest.card.pizza', games: 'treasureChest.card.games' } }] },
    { key: 'marquee', cat: 'reward', name: 'mode.marquee', goal: [2, 8, 40], letters: true, rewardMax: 28, opts: [
      { key: 'secret', label: 'marquee.secret', hint: 'marquee.secret.hint', def: false }, { key: 'crowd', label: 'marquee.crowd', def: true }] },
    { key: 'snake', cat: 'reward', name: 'mode.snake', goal: [3, 10, 40], letters: true, rewardMax: 24, opts: [
      { key: 'order', label: 'snake.order', def: 'mixed', values: { mixed: 'snake.order.mixed', inorder: 'snake.order.inorder' } }] },

    // ---- Silly
    { key: 'long-cat', cat: 'silly', name: 'mode.longCat', goal: [3, 12, 40], opts: [] },
    { key: 'fancy-potato', cat: 'silly', name: 'mode.fancyPotato', goal: [3, 10, 20], keeps: 'fancyPotato.clear', opts: [] },
    { key: 'hippo-bath', cat: 'silly', name: 'mode.hippoBath', goal: [2, 10, 40], opts: [
      { key: 'look', label: 'hippoBath.look', def: 'turns', values: { turns: 'hippoBath.look.turns', beard: 'hippoBath.look.beard', stache: 'hippoBath.look.stache',
        wig: 'hippoBath.look.wig', horn: 'hippoBath.look.horn' } }] },
    { key: 'ice-cream-tower', cat: 'silly', name: 'mode.iceCreamTower', goal: [3, 10, 25], opts: [] },
    { key: 'hungry-monster', cat: 'silly', name: 'mode.hungryMonster', goal: [3, 10, 30], opts: [] },
    { key: 'big-sneeze', cat: 'silly', name: 'mode.bigSneeze', goal: [3, 10, 30], opts: [] },

    // ---- Calm
    { key: 'stained-glass', cat: 'calm', name: 'mode.stainedGlass', goal: [2, 12, 40], opts: [
      { key: 'pic', label: 'stainedGlass.pic', hint: 'stainedGlass.pic.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', fox: 'stainedGlass.pic.fox', owl: 'stainedGlass.pic.owl',
        whale: 'stainedGlass.pic.whale', butterfly: 'stainedGlass.pic.butterfly' } }] },
    { key: 'moon', cat: 'calm', name: 'mode.moon', goal: [2, 10, 30], opts: [] },
    { key: 'clear-the-storm', cat: 'calm', name: 'mode.clearTheStorm', goal: [2, 10, 30], opts: [] },
    { key: 'coloring-page', cat: 'calm', name: 'mode.coloringPage', goal: [2, 10, 40], opts: [
      { key: 'pic', label: 'coloringPage.pic', hint: 'coloringPage.pic.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', whale: 'coloringPage.pic.whale', lion: 'coloringPage.pic.lion', turtle: 'coloringPage.pic.turtle' } }] },

    // ---- Mystery
    { key: 'egg-hatch', cat: 'mystery', name: 'mode.eggHatch', goal: [2, 8, 30], keeps: 'eggHatch.empty', opts: [
      { key: 'pet', label: 'eggHatch.pet', hint: 'eggHatch.pet.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', chick: 'eggHatch.pet.chick', dragon: 'eggHatch.pet.dragon',
        owl: 'eggHatch.pet.owl', dino: 'eggHatch.pet.dino', penguin: 'eggHatch.pet.penguin', axolotl: 'eggHatch.pet.axolotl', octopus: 'eggHatch.pet.octopus', robot: 'eggHatch.pet.robot' } }] },
    { key: 'split-flap-secret', cat: 'mystery', name: 'mode.splitFlapSecret', goal: [2, 8, 30], letters: true, rewardMax: 28, opts: [
      { key: 'order', label: 'splitFlapSecret.order', def: 'mixed', values: { mixed: 'splitFlapSecret.order.mixed', inorder: 'splitFlapSecret.order.inorder' } },
      { key: 'pigeon', label: 'splitFlapSecret.pigeon', def: true }] },
    { key: 'decrypt', cat: 'mystery', name: 'mode.decrypt', goal: [2, 10, 40], letters: true, rewardMax: 40, opts: [
      { key: 'key', label: 'decrypt.showKey', hint: 'decrypt.showKey.hint', def: true }] },
    { key: 'constellation', cat: 'mystery', name: 'mode.constellation', goal: [3, 10, 40], opts: [
      { key: 'fig', label: 'constellation.fig', hint: 'constellation.fig.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', bear: 'constellation.fig.bear', fox: 'constellation.fig.fox',
        owl: 'constellation.fig.owl', bunny: 'constellation.fig.bunny', turtle: 'constellation.fig.turtle', dragon: 'constellation.fig.dragon' } }] },
    { key: 'dot-to-dot', cat: 'mystery', name: 'mode.dotToDot', goal: [3, 10, 40], opts: [
      { key: 'pic', label: 'dotToDot.pic', hint: 'dotToDot.pic.hint', pick: true, def: 'surprise', values: { surprise: 'surprise', whale: 'dotToDot.pic.whale', rocket: 'dotToDot.pic.rocket', dino: 'dotToDot.pic.dino', butterfly: 'dotToDot.pic.butterfly', cat: 'dotToDot.pic.cat', elephant: 'dotToDot.pic.elephant' } }] },

    // ---- Journey
    { key: 'carrot-on-a-stick', cat: 'journey', name: 'mode.carrotOnAStick', goal: [3, 10, 30], opts: [] },
    { key: 'snail', cat: 'journey', name: 'mode.snail', goal: [3, 10, 30], opts: [] },

    // ---- Music
    { key: 'the-drop', cat: 'music', name: 'mode.theDrop', goal: [3, 8, 40], opts: [
      { key: 'style', label: 'theDrop.style', def: 'party', values: { party: 'theDrop.style.party', arcade: 'theDrop.style.arcade', hiphop: 'theDrop.style.hiphop' } },
      { key: 'beat', label: 'theDrop.beat', hint: 'theDrop.beat.hint', def: false }] },
    { key: 'frog-choir', cat: 'music', name: 'mode.frogChoir', goal: [3, 8, 24], opts: [
      { key: 'notes', label: 'frogChoir.notes', hint: 'frogChoir.notes.hint', def: true }, { key: 'names', label: 'frogChoir.names', def: true }] }
  ];
  const byKey = Object.fromEntries(MODES.map(m => [m.key, m])), rewardBy = Object.fromEntries(REWARDS.map(r => [r.key, r]));
  // A mode's goal range with these options: [fewest, first, most].
  const range = (m, opts) => {
    for (const k in m.goalBy || {}) { const r = m.goalBy[k][opts && opts[k]]; if (r) return r; }
    return m.goal;
  };
  return { MODES, CATS, REWARDS, byKey, rewardBy, range, WORDS_MAX: 60, GOAL_MAX: 1000 };
})();
