# UDT: Unified Development ToolKit

One command line tool that installs skills, plugins and MCP servers into your coding agents, from each component's original source.

## Set up
Node 18+ required. In this folder run `npm link`, then `udt help`.

## Use
    udt list
    udt install --all --dry-run
    udt install --category design --agent claude-code,codex
    udt install --only grill-me,playwright
    udt status | udt update | udt remove --only grill-me
    udt rules        # tells the agent to search Aceternity UI, Skiper UI, shadcn/ui and 21st.dev first

`--dry-run` prints the commands without running them. Without `--yes`, UDT asks before running anything.

## What installs automatically
- **Skills** (all agents): through the open `skills` CLI (`npx skills add`).
- **MCP servers**: Claude Code, Codex, Gemini CLI. Other agents get a JSON snippet to paste.
- **Plugins**: Security Guidance, Claude Code only.
- **Apps and libraries** (Paperclip, OmniRoute, freellmapi, Headroom, Graphify, Ponytail, GlassyUI, 21st.dev Magic): UDT shows notices and the official repo to follow. Several need your own keys, which UDT never handles.

## Status
Version 0.1.0. The logic was tested offline (listing, selection, dry runs, errors). Live installs call each agent's own CLI and were not run against the network, so run `udt install ... --dry-run` first and check the commands for your agent versions. The website (`site/index.html`) is static: it builds the command for you. Signup and one-click install from the browser need a hosted service plus a local helper, which are not included.

CI (`.github/workflows/ci.yml`) runs dry runs and a real install on Linux, macOS and Windows.

Add components in `registry/components.json`.
