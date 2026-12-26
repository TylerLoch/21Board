# Releasing 21Board

Every release follows these steps. A small change takes the short path below.

## Small changes

A small change is a fix or tweak teachers would barely notice: a bug, a word, or one setting. It adds no widget, no
layout, and nothing to saved data. Most are under 50 lines of code.

1. Write what changes and the test that shows it, in a few lines. No mockups.
2. Make a branch from main. Write the test, see it fail, then make the change.
3. Update the docs and guides where they say otherwise. A word a window shows changes in all four languages, and
   node tools/words.js passes. Stamp the next free version, as in step 3.
4. Run the suites the change touches and `node tests/quick.js`. Then push the branch and wait for GitHub, as in
   step 4.
5. Merge, push, publish, and report, as in steps 5 to 8.

No workflow and no reviews. If the change grows, or touches layout or saved data, take the full steps instead.

## Writing tests

Test what the change does, with the fewest checks that prove it.

- Check each rule once, at two or three sizes: the smallest, the usual, and the largest.
- Use the helpers the area's tests already have before writing new ones.
- Check what teachers see and what's saved. Leave out exact pixel positions unless the spec sets them.
- Wait for what you check, not for time. A wait of 1 s or more says why.
- Don't check the docs' words. The review reads them.
- Change an old test only when the behavior it checks has changed.
- Add to the feature's suite, in its area's file in `tests/suites/`. Start a new suite only for a new feature.
- Name a suite for what it tests, not for its release.
- Don't tie a check to this release. A recorded layout or a version number fails the next one.
- Set a window's language through the board, never the browser's locale.
- Board Sync gets the most thorough tests. Never cut `tests/merge.js`'s runs to save time.
- A check that can't run on this machine calls `skip(why)`. On GitHub, a skip fails.

## 1. Spec

Write down exactly what to build: Tyler's decisions, every word on screen, the tests, and the docs and guides to update.
The tests follow "Writing tests". A change people will see gets mockups first. Tyler approves them before anything is
built.

End the spec with the commit trailers this session uses. Every commit in the release carries them.

Keep the spec in a folder of its own outside the repo. The build puts its logs and screenshots there.

## 2. Build, review, fix

The main branch is `main`, GitHub's default. Make a branch and a worktree from its tip:

```bash
git worktree add -b <key> <spec folder>/wt main
```

Write the args to `release-args.json` in the spec's folder. The top of `tools/release-workflow.js` lists them. Give it a
short `name` and a one-line `summary`, such as "Languages 1b" and "A language for each Timer and Traffic Light window."
Then name the run:

```bash
node tools/release-name.js <spec folder>/release-args.json <spec folder>/release-workflow.js
```

It writes a copy of the script that shows as "Release 2026.11.28-1 · Languages 1b", and checks that it runs. Run that copy
with Claude Code's Workflow tool. It runs four agents:

- **Build.** Writes the tests first and shows they fail on the old code. Then builds the change, updates the docs and the
  guides, stamps the release, and commits.
- **Review**, two at once:
  - **Behaviour** tries to get around the change, the way a curious student would.
  - **Look, words, and tests** compares the screens to the mockups and every string to CLAUDE.md's voice.
- **Fix.** Reproduces each finding and adds a failing test. Then fixes it, stamps again, and takes the final screenshots.

If the workflow stops without a result, resume it with the same args.

Read each agent's result. Check the commit yourself before going on.

## 3. Stamp

VERSION in `sw.js` names the release with the day it ships, in Central time, and a counter that starts at 1 each day,
such as `2026.11.20-1`. Pass the next free one to the workflow as `version`. The workflow stamps the release. Stamp
again yourself after any later change, such as a merge:

```bash
node tools/build-sdk.js && node tools/release.js
```

```bash
node tools/build-sdk.js --check && node tools/release.js --check
```

The stamp keeps a device from ever running half of one version and half of another. The Teacher Guide and the
Calculator manual show the version from `sw.js`, so the stamp builds each guide's `index.html` again, the copy GitHub
Pages serves. Commit them with the release. `node tests/docs.js` fails when one is stale.

An app's folder comes from the registry. After a change to an `app` entry, or to its widget's name, description, color,
or icon, run `node tools/apps.js` before the stamp.

### Urgent fixes

Use `--urgent` only when the release before lost work or broke a widget. Say why in the commit message.

```bash
node tools/build-sdk.js && node tools/release.js --urgent
```

A board on an older release then installs it after 10 minutes untouched, even in full screen. It still waits for
unsaved work, a running timer, a video, an open dialog, and another 21Board tab. It also waits while 21Sketch, 21DocCam,
a website in Mini Browser, or a Google file or Form is open. The board can't hear a tap in them. Later stamps keep the
mark, so a board two releases behind still gets the fix fast. It helps only boards already on 2026.12.11-4 or later.

If the release gets a new VERSION, stamp it with `--urgent` again. A plain stamp keeps the mark at the old name, and
says so.

The last resort is a `sw.js` that calls `self.skipWaiting()` on install. It takes over every open board within the hour,
and the controllerchange handler restarts each tab, even mid-lesson. Use it only for a release that loses work, and only
when the board's own update code is what's broken.

## 4. Test everything

Run `node tests/quick.js` first. It checks the stamp, the words, and the engines in about 10 seconds.

Then push the release branch. GitHub runs the same quick checks, then the suites that use what changed. A change to one
widget takes a few minutes. A change to the board, the SDK, or anything else they share runs every suite, in about 15.

```bash
git push -u origin <key>
```

Then, from the worktree, run this in the background. It costs nothing while it waits.

```bash
node tools/ci-wait.js
```

It prints each part and every failure. Before a failure counts, rerun its suite alone with
`node tests/run.js "<suite title>"`. A whole title runs just that suite.

It also says how often each failing suite failed in other runs. `node tools/flakes.js` shows how often every suite has
failed. At three, fix it.

`node tools/test-halves.js` runs everything on this machine instead, in two parts. To go faster, run
`PART=k/n node tests/run.js` for each k from 1 to n, all at once. In 12 parts it takes about 17 minutes. When no other
test runs, use 16 parts.

Other builds may be testing on the same machine. Count test processes with `pgrep -fc '^node tests/run.js'`, and
start one only while fewer than 16 run. Run at most 4 of your own at once. A whole run in 12 parts waits until 4 or
fewer run.

## 5. Merge

From the main checkout:

```bash
git merge --no-ff --no-commit <key>
```

Resolve each conflict hunk by hunk. Never take a whole file from one side.

If the main branch moved since the branch was made, the stamp's lines in `sw.js`, `index.html`, `board-words.js`,
and `sdk/app.js` conflict, and so do the guides' `index.html` files. Never fix them by hand. Stamp again instead. Then
commit with the spec's trailers.

tools/words-left.json stays empty. If the merge brings a new word into board.js, give it a row in board-words.js, in
all four languages, before you push.

Add the release's line to `docs/releases/releases.json` in the merge commit, with its final version. Its README says how.

If the main branch moved, test the merge before you push it:

```bash
git push origin HEAD:<key>
```

```bash
node tools/ci-wait.js
```

## 6. Push

Push the main branch. No pull requests. If the push fails, try again. If main hadn't moved, the merge has the
branch's files, so GitHub reuses the branch's run and skips the parts.

```bash
git push -u origin main
```

## 7. Publish

Build, check, and publish each one again to its link in CLAUDE.md:

- the Teacher Guide, after any change to the interface, a widget, or how the board behaves;
- the Calculator manual, after any change to the Calculator;
- What's New, after any change teachers will notice;
- the [words Sheet](https://docs.google.com/spreadsheets/d/107RhnGYFn33v23lR9u0lvW4Zh0ePw5TJz60BoHrne-U/edit), with
  each changed tab from `node tools/words.js --sheet <id>`. The School list's id is `emoji-school`;
- the [21Board menus](https://docs.google.com/spreadsheets/d/1S3jnZvJCcuEJ8bLR4BzVJM5ZQqXHWxSY80CxXWJvmQ4/edit) Sheet, with
  every menu row change.
- 21Board releases, after every release.

Each one's README has the steps.

## 8. Report and tidy up

- Send Tyler the final screenshots and anything left open.
- If the release answers a row in the tracker, update that row.
- Remove the worktree, then its branch. GitHub deletes the branch there once main has it
  (.github/workflows/prune-branches.yml).

## Once a year

- **Each spring:** the district calendar in `widgets/ccsd21.js`. Check a draft year against the Board's final copy, and
  add the next year once it's out. `node tools/release.js` warns once the last one ends in under 90 days. README,
  "Calendar", has the steps.
- **Each fall:** the emoji. Point `tools/emoji.js` at the newest emojibase-data, and build `sdk/emoji/` again.
- **When Inter updates:** point `tools/build-inter.py` at the new files, and build both fonts again.

## Third-party files

`node tools/vendor.js` lists them. On the 1st of each month, GitHub asks npm for a newer PDF.js or emojibase-data. The
run fails when there is one, and GitHub sends an email.

Read what changed. A PDF.js security fix ships in a small release. Other updates wait for the next full one.

To update PDF.js:

1. In a scratch folder outside the repo, run `npm pack pdfjs-dist@<version>` and unpack it.
2. Copy each PDF.js file that `node tools/vendor.js` lists from the package to its place in `sdk/pdfjs/`.
3. Put the new version and each file's SHA-256 in `tools/vendor.js`, and the version in `sdk/pdf.mjs` and README.md.
   `node tools/vendor.js --check` passes.
4. Run `node tests/run.js pdf`.

A newer emojibase-data is a new release of the Symbol Picker. `tools/emoji.js` has the steps.
