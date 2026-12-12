# 21Board releases

Every release number, newest first, with one line on what changed for teachers. Published at
https://claude.ai/artifact/4gr3FnZHWStwttf7rvNDDH.

## With each release

1. In the merge commit, once the version is final, add the release's line to the end of `releases.json`:
   `{ "v": "2026.12.12-5", "s": "…", "k": "new" }`.
   - `s` says what teachers notice, in 8 to 22 words. It starts lowercase unless it starts with a name, and has no
     period. For example: "you can pin as many widgets as you like, and Pinned scrolls on its own once the widgets are
     down to two rows".
   - `k` is `new`, `better`, `fix`, or `behind`. Behind is for changes teachers can't see, and shows in grey.
2. Build it: `node docs/releases/build.js`. It checks every line.
3. Publish `docs/releases/index.html` again to the link above.

`index.html` is built from `template.html` and `releases.json`, so git ignores it.

## For IT

The page loads Inter and Crayon Libre from Google Fonts. It stores nothing.
