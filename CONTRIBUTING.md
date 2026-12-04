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

## License of contributions

By sending a contribution, you agree that it is licensed under the [MIT License](LICENSE), the same as the rest of BridgeAAC.

## Developer Certificate of Origin

Every commit must be signed off. A sign-off is one line at the end of the commit message:

```
Signed-off-by: Your Name <you@example.com>
```

`git commit -s` adds it for you. Signing off means you certify the following, from the [Developer Certificate of Origin 1.1](https://developercertificate.org):

> By making a contribution to this project, I certify that:
>
> (a) The contribution was created in whole or in part by me and I have the right to submit it under the open source license indicated in the file; or
>
> (b) The contribution is based upon previous work that, to the best of my knowledge, is covered under an appropriate open source license and I have the right under that license to submit that work with modifications, whether created in whole or in part by me, under the same open source license (unless I am permitted to submit under a different license), as indicated in the file; or
>
> (c) The contribution was provided directly to me by some other person who certified (a), (b) or (c) and I have not modified it.
>
> (d) I understand and agree that this project and the contribution are public and that a record of the contribution (including all personal information I submit with it, including my sign-off) is maintained indefinitely and may be redistributed consistent with this project or the open source license(s) involved.

## Name and logo

Contributing code doesn't give anyone rights to the BridgeAAC name or logo. See [TRADEMARKS.md](TRADEMARKS.md).

## Security issues

Don't open a public issue for a security problem. Follow [SECURITY.md](SECURITY.md).
