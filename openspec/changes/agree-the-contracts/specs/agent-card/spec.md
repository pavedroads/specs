# Spec Delta

## Purpose

What one agent may do, how far, for whom and until when, and which person answers for it. Platform writes it in `platform-agents`. `platform-cli`, `security-guardrails` and `platform-clusters` read it and hold the agent to it.

## ADDED Requirements

### Requirement: One card, one person, one end

Every agent SHALL have the file `platform-agents/<name>/agent.yaml` with `apiVersion`, `kind`, `name`, `owner`, `purpose`, `lead`, `ends`, `model`, `may`, `levels`, `limits` and `handsOverTo`, and none of them SHALL be left out. `lead` is a person of the team in `owner`, who answers for what the agent does. `ends` is the last day on which it may start anything.

#### Scenario: Nobody answers for it

- **WHEN** Mateo writes a card without `lead`
- **THEN** the check refuses: "lead is missing."

### Requirement: What is not on the card is not allowed

`may` SHALL list what the agent may do: `read-code`, `read-records`, `read-logs`, `answer`, `comment`, `open-issue`, `open-pull-request`, `run-checks`, `merge` or `ask-for-release`. No other word is known, and there SHALL never be one for a yes, a secret, a shell, or a change of a rule, a right or a partner. Beside `read-logs` only `answer` may stand (`platform-agents/skills-and-tests`). An unknown key or word SHALL be refused.

#### Scenario: An agent that wants to agree

- **WHEN** Mateo writes `may: [open-pull-request, approve]`
- **THEN** the check refuses: "No. An agent is never one of the two."

#### Scenario: A secret on the card

- **WHEN** Mateo adds `secrets: [CARD_PROCESSOR_KEY]`
- **THEN** the check refuses: "secrets is not a key."

### Requirement: Trust stands for each kind of work and each team

`levels` SHALL give a level for each kind of work and each team: 0 a person does it, 1 the agent suggests, 2 it acts and a person checks, 3 it acts and a person checks some. What is not written SHALL be 0. A kind of work named after a yes, a rule, an access or a partner SHALL be refused, also at level 0. How a level goes up and down: `platform-agents/levels`.

#### Scenario: A team that nobody wrote down

- **GIVEN** `update-dependencies` names five teams, and a sixth team starts
- **WHEN** upkeep finds an old version in an app of the sixth team
- **THEN** it leaves that app alone

#### Scenario: Level 4

- **WHEN** Mateo writes `checkout: 4`
- **THEN** the check refuses: "levels: 4 does not exist. Use 0, 1, 2, 3."

### Requirement: Three limits for each task

`limits` SHALL hold `tries`, `time` and `budget`, all three, for one task, such as 3, 30 minutes and £2 a task. At the first one that is reached the task ends (`platform-agents/identity-and-limits`), and what there is goes to whoever `handsOverTo` names: `app-owner`, or one person.

#### Scenario: A task without a price

- **WHEN** Mateo leaves out `budget`
- **THEN** the check refuses: "limits: budget is missing."

### Requirement: The model and its instructions are named

`model` SHALL hold `name` (one exact model), `partner` (the company it comes from, `company-specs/partner-and-exception`) and `instructions` (their version). Another model, or other instructions, counts as another agent: every level SHALL be read as 0 until the tests have passed with exactly these two (`platform-agents/skills-and-tests`).

#### Scenario: A newer model

- **WHEN** Elin changes `instructions: v12` to `v13`, and leaves `checkout: 3`
- **THEN** Checkout's updates are done by people, until the tests have passed with v13

### Requirement: A new word gives nothing by itself

A new word in the list for `may`, or a new optional key, SHALL reach `platform-cli`, `security-guardrails` and `platform-clusters` before a card may hold it. Removing, renaming or requiring one SHALL be a new version, and both work until no card uses the old one, for 90 days at least. A card that can't be read SHALL allow nothing.

#### Scenario: A card with a tab in it

- **WHEN** a mistake makes the card of upkeep unreadable
- **THEN** upkeep stops, Elin is told, and every other agent goes on
