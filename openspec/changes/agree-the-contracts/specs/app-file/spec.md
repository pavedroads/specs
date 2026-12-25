# Spec Delta

## Purpose

What a team writes about its app: who may call it, what it calls, what it keeps. Pave, `platform-golden-paths` and `security-guardrails` read it.

## ADDED Requirements

### Requirement: One file says what the app is

An app SHALL have one `app.yaml` with `apiVersion`, `kind`, `name`, `owner`, `purpose`, `tier`, `data` and `components`. It may have `resources`, nothing else at the top. `tier` says how long it may be down: critical (4 hours), standard (1 working day) or low (3 days). When somebody is called: `platform-clusters/alarms`. `data` says who may look inside: confidential (its team and who is on call), internal (all of us) or public (anybody).

#### Scenario: Nine lines are enough

- **WHEN** Leila writes the first seven, `components:` and `api: {type: api}`
- **THEN** nothing is wrong

### Requirement: Everything about a component stands in its block

A component SHALL say its `type`, and may say `openTo`, `calls`, `uses`, `settings`, `secrets` (names only), `objectives` and `environments`. A job says its `schedule`: five fields of cron in quotes, every 5 minutes at most, or `by hand`. A worker uses exactly one topic, whose messages start its work. A key that does not go with the type SHALL be refused (`platform-golden-paths/component-types`).

#### Scenario: A schedule on a worker

- **WHEN** Leila gives the worker sender a `schedule`
- **THEN** the check says: "schedule does not go with the type worker."

### Requirement: A way opens when both files agree

`calls` names the apps and partners a component calls. `openTo` names who may come in: an app, `public`, `staff`, `agents`, `team/<name>` or `partner/<name>`, and for an `api` or `custom` what each may do. A call to a closed door SHALL be refused, with the team and the line that would open it. A door nobody uses yet SHALL be a note. The called app opens first, the caller leaves first. Each caller comes in at one component only, and agents at one of their own.

#### Scenario: A call to a closed door

- **WHEN** Leila lets refunds call payouts
- **THEN** the check refuses: "payouts is not open to refunds. Ask settlement to add 'refunds: [...]' under openTo in product-api-payouts/app.yaml."

### Requirement: Only three things differ between environments

Under `environments` a team may change `copies` (0 to 20, 0 means: not here yet), `size` (small, medium, large) and the value of a setting that exists. A type, a door, a call and a secret SHALL be the same everywhere. `production` means every production.

#### Scenario: A call only in production

- **WHEN** Leila writes `{production: {calls: [payouts]}}`
- **THEN** the check refuses: "calls is not something that may differ between environments. Known: copies, settings, size."

### Requirement: What an app keeps says why and for how long

A database and files SHALL say `purpose` and `keep` (at least this long, also in the backups). A topic is called after what happened, such as `refund-asked`, and says neither. Removing or renaming one SHALL wait until an approver has seen what would be lost.

#### Scenario: A new name for the database

- **WHEN** Leila renames db to store
- **THEN** it waits, with the answer: "db goes, with everything in it"

### Requirement: A wrong line gets its number and a hint

In every kind of file the check SHALL name the line and the word it thinks was meant: by meaning (`replicas` means `copies`), then by spelling, else it lists the known words. A pull request SHALL be refused only for a problem it adds. Every value is text, as written. A setting that looks like a secret, holds an address, is Pave's own or changes how the program starts SHALL be refused. No answer SHALL repeat a value that may be a secret.

#### Scenario: A password among the settings

- **WHEN** Leila writes `MAIL_PASSWORD` and its value under settings
- **THEN** the check refuses line 16: "MAIL_PASSWORD looks like a secret. Write only its name, under secrets, and give the value to pave secret set."

### Requirement: Names and types are for good, the rest can change

A name (lower case, digits, hyphens, at most 20) and a type SHALL never change. A name that would clash inside our engine, OpenRiti, SHALL be refused. A new optional key is a small change. Removing, renaming or requiring one SHALL be a new version. The old one SHALL work until no app uses it, for 90 days at least, and be readable while a release written in it can come back. Pave opens the pull requests.

#### Scenario: A worker becomes a job

- **WHEN** Leila changes the type of sender to job
- **THEN** the check refuses: "sender was a worker. A type is for good. Add a new component, then take this one out."

### Requirement: An app has one name, and its repository is called after it

The repository of an app SHALL be called `product-<type>-<app>`, such as `product-api-payments`. The type is what the app was made as, and it never changes. Everything else SHALL use the one name of the app: its file, addresses, versions, `calls` and `openTo`. At most 20 letters are for that name, not for the repository. The names of before, `app-api-payments` and `payments`, SHALL be understood too, because images and signatures from then carry them.

#### Scenario: The file in product-api-payments says payments

- **WHEN** refunds calls payments, and they live in `product-api-refunds` and `product-api-payments`
- **THEN** both files use the short names, and nothing is wrong

#### Scenario: The repository of an app under calls

- **WHEN** Leila writes `calls: [product-api-payments]`
- **THEN** the check refuses: "There is no app product-api-payments. Did you mean payments?"

#### Scenario: An image from before

- **WHEN** a program asks under which names something of `product-api-payments` can stand
- **THEN** the answers are product-api-payments, app-api-payments and payments, the newest first

### Requirement: Nothing of ours is ever read as an app

No app SHALL be called like a word, a repository or a program of ours, or begin with `product-` or `app-`. A repository that names one of them behind its type SHALL lead to no app. Our own store keeps the image of an app under the app's name, so it would lie in the place of our tool.

#### Scenario: Which app lives here?

- **WHEN** a program asks which app lives in `product-web-merchant-app`, in `app-api-payments`, in `payments` and in `product-api-pave`
- **THEN** the answers are merchant-app, payments, payments and nothing, because no app is called like our tool

### Requirement: The list in org ties an app to its repository

`org/repositories.yaml` SHALL have one line for each app, whatever its type, and the `app.yaml` SHALL lie in the repository that the line names. Each line SHALL have `product-` and the type in front: `product-api-loyalty: merchants`.

#### Scenario: An app without its type

- **WHEN** Merchants writes `loyalty: merchants`
- **THEN** the check refuses: "loyalty: the repository of an app has product- and its type in front. Write product-api-loyalty, or another type in place of api: web, worker, job, custom."

#### Scenario: The front of before

- **WHEN** Merchants writes `app-api-loyalty: merchants`
- **THEN** the check refuses: "app-api-loyalty: the repository of an app begins with product-. Write product-api-loyalty."

#### Scenario: The same name with another type

- **WHEN** Merchants writes `product-web-payments: merchants`
- **THEN** the check refuses: "product-web-payments: there is an app payments already, in product-api-payments. A name is given once, whatever the type."

#### Scenario: A new app in a repository that org calls otherwise

- **WHEN** the file of loyalty lies in `product-web-loyalty`, and org says `product-api-loyalty: merchants`
- **THEN** the check refuses: "org says loyalty lives in product-api-loyalty, and this repository is called product-web-loyalty. pave app create gives a repository its name."

### Requirement: A repository says what it was called before

A repository gets another name only when the front changes: `product-api-payments: {team: checkout, was: app-api-payments}`. `was` SHALL name the same app with the same type, and may go with the next change. No line SHALL just go: an app is retired. So nobody ever gets a name that led to another app, with its links and its images.

#### Scenario: One app gets its new repository

- **WHEN** the line of practice-letters says `product-api-practice-letters: {team: checkout, was: app-api-practice-letters}`, and its file still lies in `app-api-practice-letters`
- **THEN** nothing is wrong, and the five others may wait

#### Scenario: All six at once

- **WHEN** one change in org gives all six apps their new line
- **THEN** nothing is wrong, in org and in each app, before and after GitHub has the new names

#### Scenario: A line that just goes

- **WHEN** `product-api-payments: checkout` takes the place of `app-api-payments: checkout`
- **THEN** the check refuses: "product-api-payments: say what it was called before. Write {team: checkout, was: app-api-payments}."

#### Scenario: GitHub has the new name

- **WHEN** the next change takes `was` out of the line
- **THEN** nothing is wrong, and nobody has to know the name of before

#### Scenario: An app in the place of another

- **WHEN** somebody writes `product-api-evil: {team: merchants, was: payments}`
- **THEN** the check refuses: "product-api-evil: was can only say app-api-evil, the name before of the same app. Nobody gets the place of another one."

### Requirement: An app is found while its repository gets the new name

org writes the new name first, and GitHub has it about a minute later. Until then the app SHALL be found under `was`, and no check SHALL say anything of it.

#### Scenario: The minute before GitHub knows the new name

- **WHEN** somebody asks for a check while `product-api-payments` is still called `app-api-payments` at GitHub
- **THEN** the file of payments is found there, and the check says nothing of it
