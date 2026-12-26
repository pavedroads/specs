# company-specs

Everything that two repositories have to agree on, defined once: the words, the files that people write, the signed statements, Pave's API, and one program that checks them. What it promises, and how far it is: [the spec](openspec/changes/agree-the-contracts/proposal.md), and [what is done and what is not](openspec/changes/agree-the-contracts/tasks.md).

A team writes one short file for its app. This is where every word of it is defined. The command, the shared check of a pull request and Pave ask the same program, so they give the same answer.

![company-specs holds the contracts for the files that several repositories share, sorted by who writes them. One program, called check, reads these contracts. The command pave on a laptop, the shared check on each pull request and Pave itself all ask this program, so they give the same answer.](docs/drawings/contracts.png)

*Its source is [contracts.drawio](docs/drawings/contracts.drawio), and [this is how to change it](https://pavedroads.github.io/company-handbook/do/change-a-drawing/).*

## Try it in five minutes

You need [Node](https://nodejs.org) 24 or newer.

```
git clone https://github.com/pavedroads/company-specs
cd company-specs
npm ci --ignore-scripts
npm run check
```

This checks the example company in [`company/`](company): five apps, five teams, their partners, images, rules and an agent. Now write `openFor:` instead of `openTo:` in `company/product-api-refunds/app.yaml`, and run it again:

```
product-api-refunds/app.yaml line 11: openFor is not a key. Did you mean openTo?
  It says who may come in, and to do what.
  More: https://pavedroads.github.io/company-handbook/schemas/app-file/v1/
35 files, 1 problem, 0 notes
```

`npm test` runs every example: good files, files with a mistake and the answer each one gets, letter for letter, and what may change later.

## What is where

| Folder | What stands there |
|---|---|
| [`contracts/`](contracts) | one folder for each contract, with its version: a [JSON Schema](https://json-schema.org) for each kind of file, and `mistakes.yaml` with what people get wrong and what we answer |
| [`words.js`](words.js) | words that programs share: addresses, repositories, roles, environments, labels, states |
| [`check/`](check) | the program. It reads one repository or all of them, and says for each mistake the line, what is wrong and what to write instead |
| [`evidence/`](evidence) | the statements that we sign (copy, ready and the four kinds of permit), and the reasons why one does not count |
| [`api/`](api) | [what people and programs can ask of Pave](api/pave-v1.yaml), in the form [OpenAPI 3.1](https://spec.openapis.org/oas/v3.1.1.html), with an example for each answer and each no |
| [`stand-in/`](stand-in) | a program that plays Pave from these examples |
| [`company/`](company) | a complete example company, one folder for each repository |
| [`types/`](types) | types for editors, made from the code with `npm run types` |

## Use it in a program

There are no versions here: `main` is the truth, and you name a commit of `main`. A commit of a pull request, or of somebody's copy of this repository, installs just as well, and nobody has read it.

```
npm install --save-exact "github:pavedroads/company-specs#<commit>"
```

```js
import { checkChange, checkFile, checkRepository, words } from '@pavedroads/specs'

checkFile('product-api-refunds/app.yaml', text)                  // one file by itself
checkChange(filesOnMain, filesAfterwards)                    // refused only for a problem that the change adds
checkRepository(filesOnMain, 'product-api-refunds', itsFiles)    // the same, for one repository in place of what main has of it
```

All of them answer `{ ok, files, problems, notes }`. Each problem has `file`, `line`, `message` and `page`. An answer repeats what looks like a word or a name, because that helps. Everything else in it is "this value", because it may be a secret. A password made of plain words is a word too, so change every password that ever stood in a file.

`./node_modules/.bin/pavedroads-check . --main github` compares one repository with all others as they are on `main`. Type the whole path, and not `npx`: in a folder without our package, `npx` fetches and runs whatever somebody has published on npm under that name.

## An app has one name, and its repository another

People type `payments`, and so do all files, addresses and versions. The repository says whose it is and what it is, `product-api-payments`: an app of a product team, and an API. So does everything that GitHub names after it. `company-org/repositories.yaml` is the only list that ties the two together:

```yaml
product-api-loyalty: merchants     # a new app
product-api-payments: checkout     # the home of payments
```

```js
import { appOf, appRepository, namesOf } from '@pavedroads/specs/words'

appRepository('api', 'payments')    // product-api-payments
appOf('product-api-payments')       // payments
appOf('product-api-pave')           // undefined: no app is called like something of ours
namesOf('product-api-payments')     // the same, then each name that it had before: what was built under those still runs
```

Our own repositories say whose they are: `company-specs` belongs to all of us, `platform-cli` to Platform, `security-scanning` to Security. What lives in them can have a name of its own: `platform-cli` holds the command `pave`, and no app can be called `pave` or `cli`.

Never compare a repository's name with an app's name, and never cut the front off yourself. A line that just goes is refused, and so is a `was` that names another app: whoever gets the old name of an app would get its links and its images too.

## Does the real Pave keep its description?

```
PAVE_PASS=<your pass> node api/against.js http://api.pavedroads.localhost:7080
```

It asks every call, right and wrong, and names each answer that is not as described. It changes nothing: what acts is asked as a plan, or about something that is not there.

## Try something against Pave, without Pave

```
npm run stand-in
curl -H 'Authorization: Bearer leila-haddad' http://127.0.0.1:7091/v1/apps/refunds
```

The stand-in answers from the examples of the description and nothing else. Your pass is a name from the example company, or a token that nobody checks here. It knows roles, asks for the second factor once more, does one key once, and lets a new app become ready while you look. `Prefer: code=422` or `Prefer: example=still-called` asks for one answer. In a test:

```js
import { standIn } from '@pavedroads/specs/stand-in'

const pave = await standIn()                  // pave.address, pave.asked, pave.close()
pave.prefer = { release: 'a-serious-flaw' }   // this call, this answer, until you take it away
```

## Change something here

One more optional key is a small change. Taking a word away, renaming it or making it a must is a new version of that contract, and the old one works for 90 days at least. Each pull request is compared with `main` for that (`check/older.js`): form by form, and the example company, the records and the signed statements of `main` have to pass the new check too. Write the example first, then the schema, then the check.

**The spec says what is promised.** [Why and what](openspec/changes/agree-the-contracts/proposal.md), [how](openspec/changes/agree-the-contracts/design.md), [what is done and what is not](openspec/changes/agree-the-contracts/tasks.md). It was written first, and it is what we build against.

Platform answers for this repository. It is one of several that make up [Paved Roads](https://github.com/pavedroads), a small and complete example of a developer platform. Licence: [MIT](LICENSE).
