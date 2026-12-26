# Spec Delta

## Purpose

Two kinds of permission that end by themselves: which company may be called by which app and with what, and which rule waits for which app and why. Security agrees to both in `security-guardrails`. `platform-cli`, `platform-clusters`, `platform-workflows` and `security-scanning` read them.

## ADDED Requirements

### Requirement: One file for each company

A partner SHALL have the file `security-guardrails/partners/<name>.yaml` with `apiVersion`, `kind`, `name`, `owner`, `purpose` and `addresses`, a list for each environment. Where no address stands, no way opens. An address SHALL be one full host name: no star, no number, no name of ours. An app names the partner, never an address.

#### Scenario: A word from elsewhere

- **WHEN** Daniel writes the bank's address under `test`
- **THEN** the check refuses: "test is not an environment. Did you mean staging?"

#### Scenario: A partner in our own house

- **WHEN** somebody writes `production: [10.0.0.7]`, or a name inside our clusters
- **THEN** the check refuses: "addresses: 10.0.0.7 is no full host name of a partner."

### Requirement: Each way is for one app, with its data and an end

`openTo` SHALL name each app of ours, or an agent as `agent/<name>`, that may call the partner, with `sends` (which data leaves us), `ends` (a day) and `record` (`company-specs/run-record`). `calls` SHALL name each app of ours that the partner may call, as long as one line under `openTo` still counts. As between two apps, a way opens only when the app's own file agrees (`company-specs/app-file`), or the agent's card (`company-specs/agent-card`).

#### Scenario: Another app wants it too

- **GIVEN** the card processor is open to payments and refunds
- **WHEN** Chloe lets payouts call it
- **THEN** the check refuses: "card-processor is not open to payouts. Ask with pave partner request card-processor."

### Requirement: An exception is one rule for one app

An exception SHALL have the file `security-guardrails/exceptions/<name>.yaml` with `apiVersion`, `kind`, `name`, `owner`, `rule`, `app`, `reason`, `protects`, `ends` and `record`. `protects` says what keeps us safe until then. For SEC-10 it SHALL also name the `image` with its digest. It changes nothing for another app or another rule, and for SEC-04 nothing for another finding. Which finding it is, the file SHALL never say, because strangers read it (`security-guardrails/exceptions`).

#### Scenario: Payouts waits for the bank

- **GIVEN** `sec-04-payouts` ends on 3 April, because the bank's new library breaks our file
- **WHEN** refunds has the same flaw, and payouts a second one
- **THEN** SEC-04 still stops refunds, and payouts too because of the second one

#### Scenario: A rule that is not there

- **WHEN** somebody writes `rule: SEC-44`
- **THEN** the check refuses: "There is no rule SEC-44."

### Requirement: 30 days at most, and never for two rules

`ends` SHALL be at most 30 days after the day of the yes. An exception for SEC-01 or SEC-03 SHALL be refused, whoever asks. To go on after the end somebody asks again, and gets a new record.

#### Scenario: Too long

- **WHEN** Marta asks for an exception until the summer
- **THEN** the check refuses: "ends: 30 days at most. Ask again when it is over."

#### Scenario: The second person

- **WHEN** somebody asks for an exception from SEC-03
- **THEN** the check refuses: "There is no exception for SEC-03. Nobody leaves out a signature or the second person."

### Requirement: What has ended opens nothing new

`ends` is the last day on which it counts. After it, the line SHALL be read as if it were not there, for everything new. What runs already goes on, and its owner is told before the end (`security-guardrails/partners`, `security-guardrails/exceptions`). An exception, or a line under `openTo`, without `ends` or `record` SHALL be refused.

#### Scenario: One day late

- **GIVEN** E-12 ended yesterday
- **WHEN** Ravi asks to put payouts live with that flaw
- **THEN** SEC-04 says no, and payouts goes on as it is

### Requirement: An old form is read until the last file has left it

One more optional key is a small change. Removing, renaming or requiring one SHALL be a new version, and both work until no file uses the old one, for 90 days at least. A file that a program can't read SHALL open nothing, and SHALL stop only itself.

#### Scenario: One broken file

- **WHEN** the file of the bank can't be read any more
- **THEN** nothing new goes live with the bank, and refunds still reaches the card processor
