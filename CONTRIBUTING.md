# Contributing to BridgeAAC

Thanks for helping. Bug reports from families, teachers and SLPs are the most useful thing you can send. Email [support@bridgeaac.org](mailto:support@bridgeaac.org) or open an issue.

## Before you send code

1. Run `npm run typecheck`, `npm test` and `npm run i18n:check`.
2. Put any new text the app shows through `t()` and add it to every file in `src/locales/`.
3. Don't add code comments. Explain the change in the pull request, or in a Markdown file under `docs/`.
4. Don't add pictures, sounds, voices or vocabularies unless they're your own work or their license allows it, and say where they're from in the pull request.

## AI-assisted contributions

AI tools are welcome. You can use an assistant such as Claude, ChatGPT or GitHub Copilot to write code, tests, translations or documentation. Because BridgeAAC is how some people speak, we ask you to be open about it and careful with it.

**If AI helped with your contribution, say so in the pull request.** The pull request template has a section for it. Tell us:

1. **Which tools** you used, for example "Claude in Claude Code" or "Copilot autocomplete".
2. **Why** you used them, for example to learn an unfamiliar part of the code, to write tests faster, or to translate text.
3. **What they did:** which files or parts were written or changed with AI, and which you wrote yourself.
4. **How you checked it:** what you read and changed, which commands you ran (`npm run typecheck`, `npm test`, `npm run i18n:check`), and what you tried in the running app. Say which devices and browsers you used, and whether you tried switch scanning, a screen reader or another language if your change affects them.

Small autocomplete suggestions, such as finishing a line, don't need a disclosure.

**You're responsible for everything you submit,** whether a person or a tool wrote it:

- Read and understand every line. If you can't explain a change, don't send it.
- Test it as described above. "The AI said it works" isn't testing.
- Check that it doesn't copy code, pictures, voices or text that you don't have the right to share under the MIT License.
- Never paste private information into an AI tool, such as anyone's boards, messages, recordings or notes, a district's data, or keys and passwords.
- Translations made with AI should be checked by someone who speaks the language, or marked as unchecked in the pull request.

Pull requests that hide AI use, or that weren't tested, may be closed.

## Contributor License Agreement

Before your first pull request can be merged, you need to sign the [BridgeAAC Contributor License Agreement](CLA.md). You only sign once, and it covers everything you contribute.

- You keep the copyright in your work, and it's licensed to everyone under the [MIT License](LICENSE), like the rest of BridgeAAC.
- You promise the work is yours to share, and you say where anything that isn't yours came from.
- To sign, post this comment on your pull request:

  ```
  I have read the BridgeAAC Contributor License Agreement, and I agree to it.
  ```

  A check on the pull request turns green once you've signed.
- **Under 18?** A parent or guardian also needs to fill in [Schedule A](CLA.md#schedule-a-parent-or-guardian-consent) and email it to support@bridgeaac.org. It's kept private.
- **Contributing for an employer, school district or other organization?** The organization signs the [Entity Contributor License Agreement](CLA-ENTITY.md) instead.

## Name and logo

Contributing code doesn't give anyone rights to the BridgeAAC name or logo. See [TRADEMARKS.md](TRADEMARKS.md).

## Security issues

Don't open a public issue for a security problem. Follow [SECURITY.md](SECURITY.md).
