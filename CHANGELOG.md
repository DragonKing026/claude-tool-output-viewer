# Changelog

## Unreleased

### Security

- Very long lines in tool output no longer block content detection or syntax highlighting.
- Workspace values of `schemes` and `namePattern` are ignored in Restricted Mode (untrusted workspaces).
- An escape sequence can no longer hide line breaks and whole lines of output.
- Text whose ANSI foreground equals its background is shown in the default colors.
- "Format Output" no longer fails on deeply nested JSON; values that would become too large stay unformatted.

### Changed

- Formatted JSON keeps repeated keys, key order and number literals exactly as they are in the output.
- Development dependencies updated; `minimatch` (used only by the packaging tool) overridden with a patched version.

## 0.1.0

- Detection of Claude Code tool output documents by URI scheme or file name pattern.
- Content type detection: rules (JSON, JSON Lines, diff, XML/HTML, Markdown, YAML), then the VS Code language detection model (lazy), then the `claude-tool-output` language.
- `claude-tool-output` language with a TextMate grammar (exit codes, errors, warnings, paths, URLs, durations, sizes, `time` output, embedded JSON lines).
- ANSI colors shown as editor decorations; escape sequences hidden or dimmed.
- Word wrap for tool output editors whose language does not wrap by default.
- "Format Output" command and per-line "Format JSON" CodeLens, shown in a read-only side-by-side document.
- Marketplace icon and metadata; release workflow with Trusted Publishing.
