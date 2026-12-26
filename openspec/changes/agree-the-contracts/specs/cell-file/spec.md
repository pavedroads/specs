# Spec Delta

## Purpose

What one app runs with in one place, every value filled in: `platform-deployments/apps/<app>/<environment>.yaml`. Pave writes it (`platform-deployments/cells`). Whoever says yes to a release, `security-guardrails`, `platform-clusters` and `security-scanning` read it.

## ADDED Requirements

### Requirement: One file holds all that runs in one place

A cell file SHALL hold `apiVersion`, `kind`, `app`, `environment`, `version`, `image`, `record`, `owner`, `tier`, `data` and `components`, and maybe `resources` and `paused`. `environment` is development, staging, production or preview, and a preview never stands in Git. `image` is one for all components. `record` is the run record that brought it (`company-specs/run-record`), or `none` if it came while Pave was down. A secret stands there by its name only. Any other key SHALL be refused.

#### Scenario: Chloe looks at night

- **GIVEN** Chloe is on call, and has never seen refunds
- **WHEN** Chloe opens `apps/refunds/production.yaml`
- **THEN** it says v1.1.0, how many copies of each component run, whom they call, and R-1077

### Requirement: What nobody wrote is filled in

Every value that `app.yaml` leaves out SHALL stand in the cell file:

| Value | Where it comes from |
|---|---|
| version | the number of the draft, later its tag, and in a preview the pull request, as `pr-41` |
| copies | 2 in production, 1 elsewhere |
| size | small |
| availability | tier: critical 99.9%, standard 99.5%, low 99% |
| within | type: api and custom 1 s, web 2.5 s, worker 1 minute, job 1 hour |

A job has no `copies`, and neither a worker nor a job has an `availability`.

#### Scenario: Two copies that nobody asked for

- **GIVEN** Leila's file says nothing about the copies of sender
- **WHEN** Pave writes the file for production
- **THEN** sender has `copies: 2` and `size: small`

### Requirement: An image is named by its whole digest

`image` SHALL be a digest with all 64 characters, never a tag or a shortened one. A name can be moved, a digest can't.

#### Scenario: A tag in production

- **WHEN** a cell file says `image: refunds:latest`
- **THEN** the check refuses: "image: name it with its digest, or somebody else can change what runs."

### Requirement: What is stopped says so

`paused`, on top or at one component, SHALL name the run record that stopped it (`platform-cli/apps`). While the line stands there, nothing SHALL start it again. A new version keeps the line.

#### Scenario: The bank asks to wait

- **WHEN** Chloe pauses payouts/payout-file at 02:10
- **THEN** its block says `paused: R-1101`, and no file goes to the bank at 02:30

### Requirement: The same input gives the same file

The same app file, image and types SHALL give the same cell file, letter for letter, one fact on each line. So the difference between two files is all that will change, and nothing else is in it.

#### Scenario: Sofia reads five lines

- **WHEN** Pave writes v1.1.0 over v1.0.0, and new in `app.yaml` are `copies: 3` and `REFUND_WINDOW_DAYS: 120`
- **THEN** the difference shows version, image, record, that setting and the copies of api

### Requirement: A type stands there with its version

Each type SHALL carry the version that is used, as in `type: api 3.1.0`. A new default SHALL come only with a new version of a type (`platform-archetypes/component-types`), so that it can be seen before it is agreed.

#### Scenario: Workers get more time

- **GIVEN** worker 2.1.0 gives a message 2 minutes, where 2.0.4 gave 1
- **WHEN** Pave writes the next file of payouts
- **THEN** Marta sees both the new version and the new time

### Requirement: A new form comes without work for teams

Every reader SHALL know a new form before Pave writes it. Then Pave rewrites the files, development first. An old file SHALL stay readable until no cell uses its form, for 90 days at least, and as long as its release can come back.

#### Scenario: Back to an old form

- **GIVEN** refunds v1.0.0 was written in v1 of the form, and Pave writes v2 today
- **WHEN** Chloe goes back to v1.0.0
- **THEN** production can read it, and starts it
