# Spec Delta

## Purpose

What a golden path asks of a team and what it promises back: what you give, what you get and by when, how to undo it, how it can fail. `platform-archetypes` writes it, `platform-cli` and `company-handbook` read it.

## ADDED Requirements

### Requirement: One file for each path

Every path SHALL have the file `platform-archetypes/paths/<path>.yaml` with `apiVersion`, `kind`, `name`, `owner`, `purpose`, `version`, `covers` (the component types), `youGive`, `wePromise`, `undo`, `fails` and `test`. `youGive` lists everything that the path asks. What is not on that list it SHALL never ask.

#### Scenario: Leila sees all of it before the start

- **WHEN** Leila reads the page of the path "start an app"
- **THEN** it says: you give name, type, purpose, data and tier, and nobody has to agree

#### Scenario: A type that does not exist

- **WHEN** Elin writes `covers: [api, cron]`
- **THEN** the check refuses: "covers: cron does not exist. Did you mean job?"

### Requirement: A promise can be measured

`wePromise` SHALL say a `result` that anybody can see, and `within` which time: a number, a space and a unit. The clock starts when the ask is accepted (`company-specs/pave-api`), and stops when the result is there. What it leans on, such as a person's yes or 50 calls a minute, SHALL be named in the result.

#### Scenario: Soon is no time

- **WHEN** Elin writes `within: soon`
- **THEN** the check refuses: "within: write a number, a space and a unit: ms, s, minutes, hours, days, months, years."

#### Scenario: Almost right

- **WHEN** Elin writes `within: 10min`
- **THEN** the check refuses: "within: write 10 minutes."

### Requirement: Every failure is known before

`fails` SHALL name each way the path can fail, with the exit code that a team gets: 3, 4, 5, 6 or 9, as in `company-specs/pave-api`. After each one the same command SHALL carry on where it stopped, or `undo` takes away what was made. A failure that is not on the list is a mistake of ours.

#### Scenario: A code that nobody knows

- **WHEN** Elin writes `github-is-down: 7`
- **THEN** the check refuses: "fails: 7 is no exit code of a failure. Use 3, 4, 5, 6, 9."

### Requirement: No path without a way back and a test

A path without `undo` or without `test` SHALL be refused. `undo` is one command, or one line to take out, and then nothing of it runs any more. What stays, such as a closed repository, SHALL stand on the page of the path. `test` is the folder of the test that runs the path from the first command to the undo (`platform-archetypes/paths`).

#### Scenario: Nobody thought of the way back

- **WHEN** Elin leaves out `undo`
- **THEN** the check refuses: "undo is missing."

### Requirement: A changed promise gets a new version

Each change of what a path asks, promises or can fail with SHALL raise `version`, and the run record of each use SHALL say which version it was. A path that asks for more or promises less SHALL keep the old version going until nobody uses it, for 90 days at least. A new optional key in this file is a small change.

#### Scenario: Version 4 asks one thing more

- **GIVEN** `start-an-app` version 3 is in use, and version 4 also asks for a budget
- **WHEN** a script of Settlement still gives five things
- **THEN** version 3 answers, and says until when it will
