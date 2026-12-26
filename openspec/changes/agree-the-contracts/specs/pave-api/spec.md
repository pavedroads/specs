# Spec Delta

## Purpose

What anybody may ask of Pave, and how it answers: done, refused, failed or not ready yet. People, agents, our workflows and `pave-approval` ask.

## ADDED Requirements

### Requirement: Every door gives the same answer

Pave SHALL give the command, the portal and an agent the same code and words for the same ask:

| Answer | Exit | It says |
|---|---|---|
| 200 | 0 | done |
| 400, 404, 409 | 3 | fix your input |
| 401 | 4 | sign in again |
| 403 | 5 | not your role |
| 422 | 6 | a rule or a limit says no |
| 503 | 9 | the platform failed |
| 202 | 10 | accepted, not ready yet |

#### Scenario: Three doors, one no

- **WHEN** Leila asks by command, in the portal and through an agent for a release that SEC-04 forbids
- **THEN** all three get 422 and the same sentence

### Requirement: Every caller is somebody

The API SHALL take an ask only from a person or an agent that has signed in, or from a program of ours with a short pass, and write down who it was, and who stands behind an agent. A yes is given on the approval page (`security-guardrails/approval`): Pave SHALL send a person there, refuse an agent, and believe only `pave-approval`, which calls Pave and is never called.

#### Scenario: An agent tries to say yes

- **WHEN** the agent upkeep sends a yes for R-1077
- **THEN** Pave answers 403: "No. An agent is never one of the two."

### Requirement: A refusal says whose turn it is

Every refusal SHALL hold `message`, `page` (its explanation, `company-handbook/pages`) and what helps next. Your input: `file`, `line`, `hint`. A rule or a limit: `rule`, `limit`, `fix`, `ask`, `owner`. A failure of ours: `incident`, `done`, `notYet`. After any other no, nothing SHALL have been made or changed.

#### Scenario: A rule says no

- **WHEN** Leila puts refunds live with a serious flaw that has had a fix for 16 days
- **THEN** the answer names SEC-04, its limit of 14 days, "merge pull request 41", `pave exception request SEC-04`, and Security

### Requirement: Accepted is not ready

Pave SHALL answer 202 with the number of the run record once an ask is valid, allowed and written down. Asked again, it SHALL say what it waits for, since when, and how long that usually takes. It SHALL say ready only when the thing runs, is healthy and can be used.

#### Scenario: Leila waits for a database

- **WHEN** Leila looks 1 min 20 s after adding one
- **THEN** Pave says: not ready, waiting for the database, usually 3 minutes

### Requirement: Asking twice does it once

An ask that changes something SHALL carry a key of its caller's. Pave SHALL do one key once, and answer again with the number of the first run record. The same key with another ask is refused. The same ask under a new key SHALL join the first while that is open, and carry on where a failure of ours stopped it.

#### Scenario: The answer got lost

- **WHEN** Chloe repeats the failed payout-file, the connection breaks, and the command asks again
- **THEN** both answers carry the same number
- **AND** the bank gets one file

### Requirement: A workflow leaves its ask in its own run

A workflow of ours SHALL ask by leaving `pave-request.json` in its run: `apiVersion`, `kind` (Request), `ask` (`image`, `preview`, `version`, `copy`, `site` or `news`) and what it needs. A `version` SHALL list `images`, `files` or both. Repository, workflow file, branch, commit, event and person SHALL come from GitHub: a file that states one is refused. A fork's run gets nothing, even on `main`. Anybody can read the file, so private things SHALL be locked for Pave. The run's number is its key.

#### Scenario: A run says it is somebody else

- **WHEN** a run in `product-api-payouts` leaves a file with `repository: product-api-refunds`
- **THEN** Pave refuses it: "repository is not a key. Leave it out, Pave asks GitHub."

### Requirement: An old version keeps working

The version SHALL stand in the address, as in `/v1/apps`. One more optional field is a small change. Taking a field away, renaming it or making it a must SHALL be a new version. The old one SHALL work until nobody uses it, for 90 days at least, and each of its answers says until when.

#### Scenario: Owen has an old command

- **WHEN** Owen's old command asks `/v1` two months after `/v2` came out
- **THEN** it gets the same answer as before, and until when
