@AGENTS.md

# muse-custom fork

This checkout is a personal fork, not upstream. AGENTS.md above is upstream's guide and applies here, except where this section says otherwise.

## Branches and remotes

| Name | What it is |
| --- | --- |
| `origin` | the fork, `museReed/prismantis` (public) |
| `upstream` | `NahumLitvin/prismantis` |
| `muse-custom` | the fork's working branch and its GitHub default branch; all fork changes go here |
| `main` | kept equal to `upstream/main`, only for syncing; never commit fork changes to it |

## Version

- Fork versions are the upstream version plus `-muse.N`, for example `0.49.0-muse.19`.
- Bump N on every fork release, in both `plugin/.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`; the two must match.
- AGENTS.md says feature PRs leave the version and `docs/CHANGELOG.md` alone. That is upstream's PR flow. In this fork the commit that ships a change bumps the version itself; `docs/CHANGELOG.md` stays upstream's.

## After a change

1. Run every check in AGENTS.md "Verify", including `snapshot`, `complexity:check` and `bench:check`, and look at each exit code, not the tail of the output. TypeScript is not installed globally on the owner's machine, so `tsc -p .` from AGENTS.md fails there; run `npx -y -p typescript@5 tsc -p .` instead.
2. Commit on `muse-custom` and push to `origin`.
3. Update the installed copy, then ask the owner to run `/reload-plugins` in open sessions:

```sh
claude plugin marketplace update prismantis && claude plugin update prismantis@prismantis
```

## Syncing with upstream

```sh
git fetch upstream
git checkout main && git merge --ff-only upstream/main && git push origin main
git checkout muse-custom && git merge main
```

Resolve conflicts in favour of the fork's changes below, run every check, then set the version to the new upstream version with `-muse.1`.

These steps have not been run yet. On the first sync, follow them and correct this section where they turn out wrong.

## What the fork changes

| Change | Where |
| --- | --- |
| `claudeAvatar` defaults to `robot` (a 9x3 animated robot) | `plugin.json` userConfig |
| `cellCopy` (on by default): pressing any line of a plain-text table cell copies the whole cell, lines joined by a space; cells with links are not buttons | `joinCellLines`, `bodyCell`, `textOnly` in `plugin/hooks/render.tsx` |
| `/prismantis setup you [png] [name]` and `reset` set the owner's picture and name | `setupYou`, `setupCommand` in `register.tsx`; `parseYouArgs`, `youSetupText`, `YOU_HINT` in `help.ts` |
| A one-time toast on first start while no picture is set and the name is still `You`, remembered as `youHinted` in `$.store` | `hintYouOnce` in `register.tsx` |
| With `clock` on, the reply's date and time (`2026/12/30 10:52`) sits beside its Claude label, read from the transcript line that wrote it, so replies drawn again after a reload keep their own time | `replyStamps`, `dateText` in `clock.ts`; `readStamps`, `replyTime`, `replyLabel` in `register.tsx`; `claudeLabel` in `render.tsx` |
| A ⭐ 收藏 button beside each block's copy buttons (tables, code, diagrams, alerts) writes the block's markdown to `~/.claude/saved/.inbox/`, and a ⭐ 收藏整則 beside copy reply writes the whole reply there (kind whole), where the handoff plugin's 收藏 pane files and names it; shown only while `~/.claude/saved` exists. The two plugins share only that folder | `SaveButton`, `saveButton`, `codeButtons`, `buttonRow` in `render.tsx`; `findSaved`, `saveBlock`, `saveCopier`, `replyButtons` in `register.tsx` |
| README: an options row, the "Your picture and name" section with a macOS script for a round PNG, and a Chinese "muse-custom 分支" section under Install | `README.md` |

Older tests pin `cellCopy: false` and `claudeAvatar: 'dot'` in their options so upstream's expectations still hold. Fork tests: `tests/cell-copy.test.tsx`, `tests/you-setup.test.tsx`, `tests/avatars.test.tsx`, `tests/saved-button.test.tsx`.

## Rules for this fork

- The repo is public: never commit the owner's picture, email or home paths.
- Do not change the owner's own option values in their Claude Code settings; they set `cellCopy`, `youName` and `youAvatar` themselves.
- AGENTS.md's issue triage and PR review rules are for upstream's maintainer; they do not apply to this fork.

## Tried and dropped

- Option buttons inside replies (`choiceButtons`, added in muse.17, removed in muse.19; commit `e9596c7` has the code). Decisions moved to the Decide pane of the session-panes plugin. Learned: a `Button` may hold only strings and `Text`; a `Box` inside makes the whole render hook get skipped.
- Single click copies a line, double click copies the cell: Claude Code reports a double click as one press, and `UiPressArgument` carries no click count or modifier keys.
- A 📋 button at the end of each row to copy the cell: the owner did not like it.
