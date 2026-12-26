# Spec Delta

## Purpose

One rule on one card: what must be true, why, the limits a program can read, where it is checked and with which test. Security writes it in `security-guardrails`. `platform-cli`, `platform-clusters`, `platform-workflows` and `security-scanning` read it.

## ADDED Requirements

### Requirement: One card for one rule

Every rule SHALL have the file `security-guardrails/rules/sec-NN.yaml` with `apiVersion`, `kind`, `name`, `owner`, `purpose` (why), `says` (the rule in one sentence), `version`, `checked` and `test`. `limits`, `helpsWith`, `blocksFrom` and `before` are optional. A refusal SHALL name the number of the card, and a number is never given to another rule.

#### Scenario: Leila asks what SEC-04 is

- **GIVEN** a release of refunds was refused, and the answer names SEC-04
- **WHEN** Leila looks it up
- **THEN** the page is made from the card: what it says, why, the limit of 14 days, and what its test tries

### Requirement: A limit is a number that a program reads

`limits` SHALL hold every number of the rule: one value for all, or one for each tier. No program SHALL carry such a number itself. A time has a number, a space and a unit. In sec-03 `people` SHALL never be less than 2, and `touches: 2` beside it makes whoever wrote a change touch their key too (`security-guardrails/approval`). We begin without that line.

#### Scenario: One person is enough

- **WHEN** Amara writes `limits: {people: 1}` in sec-03
- **THEN** the check refuses line 8: "people: 2 at least. Nobody changes production alone."

#### Scenario: Three for critical apps

- **WHEN** sec-03 says `people: {critical: 3, standard: 2, low: 2}`
- **THEN** a release of refunds waits for a third person, and nothing else changes

### Requirement: It says where it is checked

`checked` SHALL name one or more of six places: `pull-request`, `staging` (Porthos looks while it runs there), `release` (at the ask and at the yes), `start`, `while-it-runs`, `every-day`. The same card SHALL count in each of them.

#### Scenario: Sometimes

- **WHEN** Daniel writes `checked: [sometimes]`
- **THEN** the check refuses: "checked: sometimes does not exist. Use pull-request, staging, release, start, while-it-runs, every-day."

### Requirement: No rule without its reason and its test

A card without `purpose` or without `test` SHALL be refused. The test SHALL show both: something that the rule refuses, and something near to it that passes.

#### Scenario: A rule in a hurry

- **WHEN** Daniel leaves out `test`
- **THEN** the check refuses: "test is missing."

### Requirement: A stricter version has a day

Each change of `says`, `limits` or `checked` SHALL raise `version`, and a run record names the version that counted (`company-specs/run-record`). A new rule, or a stricter version, SHALL say `blocksFrom`, the day on which it starts to refuse. Until then it only warns, and the version under `before`, if there is one, goes on refusing.

#### Scenario: From 14 days to 10

- **GIVEN** sec-04 now says 10 days, `blocksFrom: 2027-03-01`, and under `before` version 3 with 14 days
- **WHEN** Marta puts payouts live on 20 February with a flaw that has had a fix for 12 days
- **THEN** it goes, with a warning that this ends on 1 March
- **AND** after 15 days it would have been refused

### Requirement: Helps with is no promise

`helpsWith` SHALL name the outside requirement that a rule helps with, such as `PCI DSS 6.3.3`. No page and no answer SHALL turn that into the words that we comply.

#### Scenario: The auditor asks

- **WHEN** the auditor opens the page of SEC-04
- **THEN** it says "helps with PCI DSS 6.3.3", and shows the card, its test and its versions

### Requirement: An old form is read until the last card has left it

One more optional key is a small change. Removing, renaming or requiring one SHALL be a new version of the form. `platform-cli`, `platform-clusters`, `platform-workflows` and `security-scanning` SHALL read both until no card uses the old one, for 90 days at least. A card with a key that a program does not know SHALL never count as "no rule".

#### Scenario: A cluster that is behind

- **GIVEN** production still reads only v1 of the form
- **WHEN** a package with a card in v2 reaches it
- **THEN** production refuses the package and goes on with the rules it has
