# Tasks

## 1. First what nobody has tried, and what the others wait for

- [ ] 1.1 Let two readers who wrote none of it play the scenarios of all twelve contracts. See that each of their findings is repaired here, or answered with a reason.
- [ ] 1.2 Archive this change with `--yes`, and add the file by which OpenSpec knows this repository. `openspec doctor` in `pave` answers "specs: ok", and the list there names all twelve contracts.
- [ ] 1.3 Try the shared reading for real: clone `specs` from GitHub into an empty home folder and in a workflow. See that `openspec show run-record --type spec --store specs` prints the contract in both.
- [ ] 1.4 Let the clusters' checker read a copy statement signed by a workflow, and a permit signed with a test key (with `clusters/last-check`). Another type, another signer and another digest are refused. It reads GitHub's own build record already, also without the internet (seen on 25 December).
- [ ] 1.5 Write the schema of the app file, with the 128 words from other tools beside ours, and make the hints from it. The test shows `copies` for `replicas`, `calls` for `egress`, and no guess for a word that fits nowhere.
- [ ] 1.6 Let `golden-paths` take a first small package from here, at one commit. See that Dependabot opens the pull request that moves it, or give that work to `pave/clock`.

## 2. The schemas and their examples

- [ ] 2.1 Write the reader: every value as text, with its line. The test passes for `1.10`, `no` and a date, and a tab, a repeated key, an alias and a file over 256 KB are refused.
- [ ] 2.2 Write the schemas for the other eight kinds of file and for the plain lists that `design.md` names, with one sentence for each key, because the handbook makes its page from them. A test compares each contract's list of keys with its schema. In the checker that editors use, `openFor` is marked, and `copies: 3` is not.
- [ ] 2.3 Bring over the 23 good files, with what the contracts ask now: the whole digest in the cell, the new places where SEC-04 is checked, the partner of the model and a budget for each task in the agent card. Take `copies: 3` out of four app files, because the demo has room for two (`clusters/demo-machine`). Add one for each type and kind that has none yet, a job that is stopped and a preview. The check passes for all of them.
- [ ] 2.4 Bring over the 42 mistakes and the 5 correct lines, each mistake with its line and its words. A test compares the answers letter for letter.
- [ ] 2.5 Add what the trial program lets through: an exception for SEC-03 or for 60 days, an agent with `approve`, with level 4 or without a lead, a cell with a tag for an image, a path with exit code 7, a team without a buddy, `was: security` in another team, the role `security` in Checkout, a partner at `10.0.0.7`, an image that names itself in `sameAs`, has one name in `comparedBy`, or two names beside the digest of last month. Each is refused with the words of its contract, and a real old name in `was` passes.
- [ ] 2.6 Bring over the 20 later changes, such as the end of a call and a move to another team. The test shows the expected answer after each step.

## 3. The program

- [ ] 3.1 Check one file: schema, hints, schedules, names. It answers 47 of 47 lines as it should, and each refusal carries the address of its page (`handbook/pages`).
- [ ] 3.2 Check files against each other: doors, partners, teams, rules, clashing names. All 20 later changes pass.
- [ ] 3.3 Let one broken file stop only itself. The test gives refunds a tab, and every other file still gets its answer.
- [ ] 3.4 Refuse a pull request only for a problem that it adds. The test shows an old problem in ledger as a note in a change of refunds.
- [ ] 3.5 Never repeat a value that may be a secret. The test puts a password in ten places, and searches every answer for it.
- [ ] 3.6 Use the program in `pave` and in the checks of `workflows`, `org`, `guardrails`, `agents`, `images` and `golden-paths`, at one commit. The same bad file is refused with the same words in each of them.

## 4. Pave's API

- [ ] 4.1 Describe the API: who may ask for what, with an example for each answer and each refusal. A stand-in answers from the description alone. The command shows all seven exit codes against it, and a yes that does not come from `pave-approval` is refused.
- [ ] 4.2 Write the examples for asking twice: a lost answer, two people at once, a failure half way, one key for two different asks. Pave's own tests run the same examples.
- [ ] 4.3 Write the schema of `pave-request.json` with its six asks: an image from main, a preview, a version of a tool, a new copy of a base, the site, news for a team. These are refused: a file with `repository` or `person` in it, a `version` with the key `image`, one with neither of the lists `images` and `files`, and every file from a fork.
- [ ] 4.4 Compare each change of the API with the version before. The check refuses a change that takes a field away or makes one a must, unless it is a new version.

## 5. Records, proofs and versions

- [ ] 5.1 Write the form of a run record, with R-1042, R-1077, R-1093 and INC-209 as examples. A test changes one letter in the middle, and the check names that entry.
- [ ] 5.2 Write the forms for copy, ready and permit, each with one page that says what it means. A permit for a look is refused when its end is over, or more than 60 minutes away. One for a secret is refused with another sealed value. Any permit without a run record is refused, unless it says that Pave was down. Then it names two people, or one from Security when the package only blocks an image or closes a partner.
- [ ] 5.3 Write the form of the notes of a release, the table of labels, and two lists, the tools and the repositories without versions: `guardrails/approval` knows from them which shared check a repository needs. A test finds each name in `org/repositories.yaml`. From three merged pull requests, the test makes the number and the notes that the contract expects. It does so again while a version is on its way, and after one went back.

## 6. Change without harm

- [ ] 6.1 Make a v2 of one contract on trial, with one word renamed. A folder of files on v1 and one on v2 both pass, and the check lists who still uses v1.
- [ ] 6.2 Before a contract gets stricter, run it over all files of the company. See that the pull request lists every file that would be refused.
- [ ] 6.3 With `workflows`, let the check that all repositories share refuse the remark "Archive would refuse" as well. A changed requirement with a wrong title is refused, here and in one other repository.
- [ ] 6.4 Hand the schemas and the pages of the statements to the public site (`handbook/company-site`). A test opens every address that stands in a file or a statement.
- [ ] 6.5 Tick each task in the archived change when it is done. At the end `openspec validate --archived` passes.
