# Kata-Kata owns the shared stage rules (30 Nov 2026)

Sam decided on 30 Nov 2026: Cikgu Sensai is frozen and archived, Kata-Kata maintains the shared stage rules, and the Python checker is retired.

## What changed

1. **Ownership.** `content/rules/SOURCE.json` now reads "maintained here" with the origin (Cikgu Sensai `7e436f3`; Cikgu Sensai `d612d1d` held byte-identical copies of the three rule files when this repo took over). The test that locked the rule files to SHA-256 hashes is replaced by a normal fixtures test (SOURCE.json shape, well-formed fixtures, every fixture agrees). Header comments in `tools/stage-rules.mjs` and `tools/affix-guard.mjs`, the README and HANDOFF's Rules section say the same.
2. **Two Cikgu Sensai checks ported** into `ruleProblems()` (`tools/stage-rules.mjs`), run by `npm run content:check` and `tests/unit/stage-rules.test.ts`: whole words match the ledger (`test_whole_words_match_the_ledger`), and `malay-roots.json` (copied from Cikgu Sensai, now in `content/rules/`) equals `lookalike_roots.sam_local` (`test_local_roots_are_shared`). Both pass against the current ledger (L-0001 to L-2034).
3. **«terbaru» and «tertinggi».** Both have ledger rows of their own: L-1779 and L-1780, placed «Ch6 (extension)», tag ter-. Cikgu Sensai's check said a listed superlative must be a chapter 6 whole word or have no row at all; that was written before the rows existed, so both words failed it. Fix, the smallest of the three options: the check now also accepts a superlative whose only live rows are «Ch6 (extension)». No rule file change and no ledger change.
   - Not chosen, a rule change: adding both to `whole_words` would pass the old test (placed_chapter reads 6) but declares two extension words core whole words, which they are not.
   - Not chosen, a ledger change: moving the rows to core Ch6 is Sam's placement call, and would then need the `whole_words` entries.
   - The checker's behaviour on both words is unchanged: core packs read them as ter- + baru / tinggi from chapter 6, the ⚡ 6 pack reads its own rows.
4. **Four register pairs** (standard first, from chapter 17, matching the Ch17 extension rows): kasihan / kesian, semakin / makin, emak / mak, mengantuk / ngantuk. «mak cik» (L-0035, a title) is not flagged: the pair has `except: ["mak cik"]`. Also fixed: the "spoken" label was matched as a substring, so a note about «makan» would have labelled «mak»; it now needs the whole word (a fixture fails on the old code). The ⚡ 17 pack passes all four pairs; the guard's count of non-blocking register findings did not change (8).
5. **Fixtures 174 to 195** (21 new): per pair, standard alone passes, spoken without the standard fails, standard first plus spoken label passes, spoken without a label fails; «mak cik» passes, «mak cik» does not excuse a bare «mak», «mak» is not read inside «makan» / «emak», a label about another word does not count, and the pairs do not apply before chapter 17.
6. **Docs.** `docs/stage-2-plan.md` and `docs/stage-2-decisions.md` copied from Cikgu Sensai `d612d1d` with a one-line banner. Kata-Kata had no links to them in Cikgu Sensai, only bare path mentions: repointed the live ones (HANDOFF's chapter template, the docstring of `tools/make_vocab_bank_v6.py`); the rule file's own references resolve here now. The historical reports (`STAGE-2-c10-report.md`, `STAGE-2-c11-c18-report.md`) are left as written.

## Not done on purpose

«takkan» (the pair exists; there is no «takkan» ledger row, so core content still reads it as tak + -kan) and «kira-kira» are held for the end-of-project review. No ledger placement was changed, and no change to the ledger is needed.
