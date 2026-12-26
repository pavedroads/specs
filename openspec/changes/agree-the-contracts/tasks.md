# Tasks

A task gets its tick when its whole test has passed. Each open one says what is missing, and often what was seen already.

## 1. First what nobody has tried, and what the others wait for

- [ ] 1.1 Let two readers who wrote none of it play the scenarios of all twelve contracts. See that each of their findings is repaired here, or answered with a reason.
  - Open: two readers who wrote none of it. Somebody who did not write it attacked all twelve once, and each finding is mended here.
- [ ] 1.2 Archive this change with `--yes`, and add the file by which OpenSpec knows this repository. `openspec doctor` in `platform-cli` answers "company-specs: ok", and the list there names all twelve contracts.
  - Open: this change is not archived yet.
- [ ] 1.3 Try the shared reading for real: clone `company-specs` from GitHub into an empty home folder and in a workflow. See that `openspec show run-record --type spec --store company-specs` prints the contract in both.
  - Open: it waits for 1.2.
- [ ] 1.4 Let the clusters' checker read a copy statement signed by a workflow, and a permit signed with a test key (with `platform-clusters/last-check`). Another type, another signer and another digest are refused. It reads GitHub's own build record already, also without the internet (seen on 25 December).
  - Seen on 25 December in production: our copies and our apps start with their real statements. A stranger's signature and the image of another app were refused, and so was the permit of a look when it was shown for another app. Open: a statement of another type, and one that names another digest.
- [x] 1.5 Write the schema of the app file, with the 128 words from other tools beside ours, and make the hints from it. The test shows `copies` for `replicas`, `calls` for `egress`, and no guess for a word that fits nowhere.
- [ ] 1.6 Let `platform-archetypes` take a first small package from here, at one commit. See that Dependabot opens the pull request that moves it, or give that work to `platform-cli/clock`.
  - Open: every repository takes this one as a whole, at one commit. No small package is taken, and nothing moves that commit by itself yet.

## 2. The schemas and their examples

- [x] 2.1 Write the reader: every value as text, with its line. The test passes for `1.10`, `no` and a date, and a tab, a repeated key, an alias and a file over 256 KB are refused.
- [ ] 2.2 Write the schemas for the other eight kinds of file and for the plain lists that `design.md` names, with one sentence for each key, because the handbook makes its page from them. A test compares each contract's list of keys with its schema. In the checker that editors use, `openFor` is marked, and `copies: 3` is not.
  - Seen: every kind of file has its schema, every key has its sentence, and in an editor's checker `openFor` is marked and `copies: 3` is not. Open: `turned-down.yaml` of `platform-images`, which is not written yet, and a test that compares the lists of keys in the contracts with the schemas.
- [x] 2.3 Bring over the 23 good files, with what the contracts ask now: the whole digest in the cell, the new places where SEC-04 is checked, the partner of the model and a budget for each task in the agent card. Take `copies: 3` out of four app files, because the demo has room for two (`platform-clusters/demo-machine`). Add one for each type and kind that has none yet, a job that is stopped and a preview. The check passes for all of them.
- [x] 2.4 Bring over the 42 mistakes and the 5 correct lines, each mistake with its line and its words. A test compares the answers letter for letter.
- [x] 2.5 Add what the trial program lets through: an exception for SEC-03 or for 60 days, an agent with `approve`, with level 4 or without a lead, a cell with a tag for an image, a path with exit code 7, a team without a buddy, `was: security` in another team, the role `security` in Checkout, a partner at `10.0.0.7`, an image that names itself in `sameAs`, has one name in `comparedBy`, or two names beside the digest of last month. Each is refused with the words of its contract, and a real old name in `was` passes.
- [x] 2.6 Bring over the 20 later changes, such as the end of a call and a move to another team. The test shows the expected answer after each step.
- [x] 2.7 Let `company-org/repositories.yaml` tie each app to its repository: `was`, one line for each app, the type in front of a new one. The files on `main` of all repositories pass as they are, with one new name, and with all six, before and after GitHub knows them. An app in the place of another one is refused, and so is a line that just goes.
- [x] 2.8 Draw the contracts, and who asks for them. A test compares the drawing with `contracts/`. Seen on 26 December: with one more folder the test failed, and named it.

## 3. The program

- [x] 3.1 Check one file: schema, hints, schedules, names. It answers 47 of 47 lines as it should, and each refusal carries the address of its page (`company-handbook/pages`).
- [x] 3.2 Check files against each other: doors, partners, teams, rules, clashing names. All 20 later changes pass.
- [x] 3.3 Let one broken file stop only itself. The test gives refunds a tab, and every other file still gets its answer.
- [x] 3.4 Refuse a pull request only for a problem that it adds. The test shows an old problem in ledger as a note in a change of refunds.
- [x] 3.5 Never repeat a value that may be a secret. The test puts a password in ten places, and searches every answer for it.
- [ ] 3.6 Use the program in `platform-cli` and in the checks of `platform-workflows`, `company-org`, `security-guardrails`, `platform-agents`, `platform-images` and `platform-archetypes`, at one commit. The same bad file is refused with the same words in each of them.
  - Open: `platform-cli`, `security-guardrails`, `platform-agents`, `platform-images`, `platform-archetypes` and the check that all repositories share use it, each at a commit of its own. Nobody has shown the same bad file to all of them.

## 4. Pave's API

- [x] 4.1 Describe the API: who may ask for what, with an example for each answer and each refusal. A stand-in answers from the description alone. The command shows all seven exit codes against it, and a yes that does not come from `pave-approval` is refused.
- [ ] 4.2 Write the examples for asking twice: a lost answer, two people at once, a failure half way, one key for two different asks. Pave's own tests run the same examples.
  - Seen: the stand-in plays a lost answer, two people with one key, and one key for two asks. Open: a failure half way, and the same examples in the tests of `platform-cli`, which has examples of its own.
- [x] 4.3 Write the schema of `pave-request.json` with its six asks: an image from main, a preview, a version of a tool, a new copy of a base, the site, news for a team. These are refused: a file with `repository` or `person` in it, a `version` with the key `image`, one with neither of the lists `images` and `files`, and every file from a fork.
  - Seen on 25 December, by tests: the six asks, and each refusal, in `test/later.test.js`. A run of a fork is refused by Pave, because only Pave sees where a run comes from (`api/test/image.test.ts` in `platform-cli`).
- [x] 4.4 Compare each change of the API with the version before. The check refuses a change that takes a field away or makes one a must, unless it is a new version.

## 5. Records, proofs and versions

- [x] 5.1 Write the form of a run record, with R-1042, R-1077, R-1093 and INC-209 as examples. A test changes one letter in the middle, and the check names that entry.
- [x] 5.2 Write the forms for copy, ready and permit, each with one page that says what it means. A permit for a look is refused when its end is over, or more than 60 minutes away. One for a secret is refused with another sealed value. Any permit without a run record is refused, unless it says that Pave was down. Then it names two people, or one from Security when the package only blocks an image or closes a partner.
- [ ] 5.3 Write the form of the notes of a release, the table of labels, and two lists, the tools and the repositories without versions: `security-guardrails/approval` knows from them which shared check a repository needs. A test finds each name in `company-org/repositories.yaml`. From three merged pull requests, the test makes the number and the notes that the contract expects. It does so again while a version is on its way, and after one went back.
  - Open: the form of the notes is not written here yet. `platform-workflows` makes the number and the notes, with tests of its own.

## 6. Change without harm

- [ ] 6.1 Make a v2 of one contract on trial, with one word renamed. A folder of files on v1 and one on v2 both pass, and the check lists who still uses v1.
  - Open: there is no v2 of anything yet.
- [ ] 6.2 Before a contract gets stricter, run it over all files of the company. See that the pull request lists every file that would be refused.
  - Open: a program names what a change takes away, and every file of the example company has to pass the new check. It does not run over the real files yet.
- [ ] 6.3 With `platform-workflows`, let the check that all repositories share refuse the remark "Archive would refuse" as well. A changed requirement with a wrong title is refused, here and in one other repository.
  - Open: not begun.
- [ ] 6.4 Hand the schemas and the pages of the statements to the public site (`company-handbook/company-site`). A test opens every address that stands in a file or a statement.
  - Seen on 25 December: the schemas and the pages are on the public site, and a program of `company-handbook` opens every address there each night and compares it with the file here. Open: the statements name addresses at `pavedroads.dev`, and that name does not lead to us yet.
- [ ] 6.5 Tick each task in the archived change when it is done. At the end `openspec validate --archived` passes.
  - Open: it waits for 1.2.
