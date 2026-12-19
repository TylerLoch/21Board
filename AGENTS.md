# 21Board

This repo's rules are in [CLAUDE.md](CLAUDE.md). Read it before you change anything. Its rules apply to every AI tool.

## Tests

- `node tests/quick.js` runs the checks that need no browser, in about 10 seconds.
- `node tests/run.js` runs every suite. It needs Node 22 and the Playwright Chromium that
  `.github/workflows/tests.yml` pins.
- GitHub runs both on every push.

## Steps that need Claude Code

- `tools/release-workflow.js` runs a release in Claude Code. Other tools follow [docs/RELEASING.md](docs/RELEASING.md)
  step by step.
- Publishing the guides and the releases page to their claude.ai links. Other tools build and check them, then leave the
  publishing to Claude Code.
