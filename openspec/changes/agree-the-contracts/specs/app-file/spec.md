# Spec Delta

## Purpose

What a team writes about its app: who may call it, what it calls, what it keeps. Pave, `golden-paths` and `guardrails` read it.

## ADDED Requirements

### Requirement: One file says what the app is

An app SHALL have one `app.yaml` with `apiVersion`, `kind`, `name`, `owner`, `purpose`, `tier`, `data` and `components`. It may have `resources`, nothing else at the top. `tier` says how long it may be down: critical (4 hours), standard (1 working day) or low (3 days). When somebody is called: `clusters/alarms`. `data` says who may look inside: confidential (its team and who is on call), internal (all of us) or public (anybody).

#### Scenario: Nine lines are enough

- **WHEN** Leila writes the first seven, `components:` and `api: {type: api}`
- **THEN** nothing is wrong

### Requirement: Everything about a component stands in its block

A component SHALL say its `type`, and may say `openTo`, `calls`, `uses`, `settings`, `secrets` (names only), `objectives` and `environments`. A job says its `schedule`: five fields of cron in quotes, every 5 minutes at most, or `by hand`. A worker uses exactly one topic, whose messages start its work. A key that does not go with the type SHALL be refused (`golden-paths/component-types`).

#### Scenario: A schedule on a worker

- **WHEN** Leila gives the worker sender a `schedule`
- **THEN** the check says: "schedule does not go with the type worker."

### Requirement: A way opens when both files agree

`calls` names the apps and partners a component calls. `openTo` names who may come in: an app, `public`, `staff`, `agents`, `team/<name>` or `partner/<name>`, and for an `api` or `custom` what each may do. A call to a closed door SHALL be refused, with the team and the line that would open it. A door nobody uses yet SHALL be a note. The called app opens first, the caller leaves first. Each caller comes in at one component only, and agents at one of their own.

#### Scenario: A call to a closed door

- **WHEN** Leila lets refunds call payouts
- **THEN** the check refuses: "payouts is not open to refunds. Ask settlement to add 'refunds: [...]' under openTo in payouts/app.yaml."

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

The repository of an app SHALL be called `app-<type>-<app>`, such as `app-api-payments`. The type is what the app was made as, and it never changes. Everything else SHALL use the one name of the app: its file, addresses, versions, `calls` and `openTo`. A repository that has only the name of the app, the form of before, SHALL be understood too. No app can be called like a word or a repository of ours, and nothing of ours SHALL ever be read as an app.

#### Scenario: Which app lives here?

- **WHEN** a program asks which app lives in `app-web-merchant-app`, in `payments` and in `app-api-pave`
- **THEN** the answers are merchant-app, payments and nothing, because no app is called like our tool
