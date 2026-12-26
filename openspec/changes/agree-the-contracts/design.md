# Design

## Context

Thirteen repositories have a specification of their own. What several of them share stands here, once. We have 23 example files and a small trial program. It answered 47 of 47 lines as it should: 42 mistakes refused, 5 correct lines left alone.

![company-specs holds the contracts for the files that several repositories share, sorted by who writes them. One program, called check, reads these contracts. The command pave on a laptop, the shared check on each pull request and Pave itself all ask this program, so they give the same answer.](../../../docs/drawings/contracts.png)

## Goals / Non-Goals

**Goals:** a mistake is found on the pull request, with its line. Nobody has to know a schema. A new version breaks nobody overnight.

**Non-Goals:** how a contract is carried out. GitHub's settings, and the shape of a Dockerfile (`platform-workflows/base-lock`). Plain lists, which their owners describe: `repositories` (but for the lines of apps, which stand in `app-file`), `accounts`, `strong-accounts`, `guests` and `rota` in `company-org`, `build-versions` and `blocked` in `security-guardrails`, `turned-down` in `platform-images`.

## Decisions

**JSON Schema 2020-12 for files, OpenAPI 3.1 for the API, and no second source.** They hold the keys, the allowed words, and about 130 words from other tools beside the one of ours that each of them means. Hints, pages of the handbook and help in the editor are made from them. Looked at: types in TypeScript, which only our own programs can read. CUE, which can say more, and which few people and editors know.

**A program on top.** A schema sees one file, so it can't say "payouts is not open to refunds". Tried: reading and schema alone refuse 29 of the 42 mistakes. The other 13 need other lines, other files or some arithmetic. So there is one program for all kinds, used by the command, the portal and the checks of every repository. Looked at: a check in each repository. After a year they would disagree.

**Every value is read as text.** Otherwise YAML turns `1.10` into 1.1 and `no` into false. The schema says which texts are numbers, and allows a real number there too, or an editor marks `copies: 3` as wrong (tried). Repeated keys, tabs, links inside a file (aliases) and files over 256 KB are refused, because they can hide something or stop the reader.

**The program is JavaScript, with its types in comments.** Our other programs are TypeScript. But Node refuses to run TypeScript that comes as a package (tried with 24 and 26), and we want no build step here. It leans on two packages: `yaml`, which knows the line of every word, and `ajv`, which checks schemas.

**Examples are the tests.** The good files are one example company, in `company/`. Beside it stand bad files with the line and the words expected, and changes with the answer expected. The contracts quote those words, so a hint can't change unseen.

**An app has one name, and its repository another.** `product-api-payments` says in GitHub's list whose it is and what it is, as `team-checkout` and `platform-cli` do. `payments` stays what people type, and what stands in files, addresses and clusters. One list ties the two together, `company-org/repositories.yaml`. When the front changes, `was` says how GitHub still calls the repository, and goes with the next change. What was built before still runs under the names of then, so `namesOf` knows them, and nothing else does. Looked at: the long name everywhere. Then all apps would start anew, and each version from before would belong to nobody. And `was` for good: whoever reads the list wants to know what is there today.

**One folder for each contract and version:** `contracts/app-file/v1/`. Schema and a page for people lie together, and the public site shows them at `pavedroads.dev/schemas/app-file/v1/`. A v2 stands beside it, and v1 goes when its last user has gone.

**How the others name a contract.** In words: `company-specs/run-record`. In a file: `apiVersion` and `kind`. In a program: the package from this repository, at the one commit that the lock file holds, moved by Dependabot. `company-specs` has no versions of its own, main is the truth (`company-specs/release`). Looked at: a published package, which needs one more account and one more key.

**OpenSpec reads across repositories, and that is still a beta there.** So all thirteen use the same version, 2.1.1, and only two things of it: the line `references` in `config.yaml`, and `openspec show run-record --type spec --store company-specs`. If it goes, the contracts are plain Markdown at one address. Looked at: a copy in each repository, which is old the next day.

**This change is archived first.** Others see only what stands in `openspec/specs`. Tried: before the archive they get an empty list, afterwards all twelve, each with the first line of its Purpose. With open tasks the archive asks, so we use `--yes` and tick the tasks in the archived folder. Looked at: moving the texts by hand and archiving at the end. It works too, but then two places say what is true.

## Risks / Trade-offs

- [The beta changes] → One version everywhere, two commands, a test each night.
- [Schema and program disagree] → Every example goes through both. A bad one says which of them has to refuse it.
- [A contract gets stricter and stops everybody] → Its check first runs over all files of the company and lists whom it would refuse.
- [One broken file stops the whole check] → It happens in the trial program, when an app file can't be read. It is the first test of the new one.
- [An old copy on a laptop] → The check on the pull request counts, and it reads main.
- [A change of a requirement with a wrong title] → `--strict` lets it through with a remark (tried). The check that all repositories share, in `platform-workflows`, looks for that remark.
- [A secret in the wrong line] → No answer repeats the value. It is in Git all the same, so the hint says: change it.

## Not tried yet

- Reading from a real clone on GitHub, in an empty home folder and in a workflow.
- The clusters' checker with our own statement types. It reads GitHub's (tried).
- Dependabot moving a package that has a commit and no version. If it does not, Pave's clock has to.
- Hints made from a schema. Today they are written by hand.
