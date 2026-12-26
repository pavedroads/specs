# Spec Delta

## Purpose

Who is in a team, as what, who leads it, who steps in and what it may spend. People change it by pull request in `company-org`. `platform-cli`, `security-guardrails` and `platform-clusters` read it.

## ADDED Requirements

### Requirement: One file says who the team is

Every team SHALL have the file `company-org/teams/<team>.yaml` with `apiVersion`, `kind`, `name`, `purpose`, `lead`, `buddy`, `budget` (`£400 a month`) and `members`. `was` (the old name of a team that got a new one) and `invented` are optional. The old name SHALL work wherever it still stands, and be refused when another team has or had it. An unknown key SHALL be refused, never skipped: it could be meant as a right.

#### Scenario: Settlement gets a new name

- **GIVEN** Settlement is called treasury from today, with `was: settlement`
- **WHEN** Chloe opens a pull request in payouts, whose file still says `owner: settlement`
- **THEN** it passes, and Pave changes that line later

#### Scenario: Somebody wants to be Security

- **WHEN** two people of Checkout agree on the line `was: security` in their own file
- **THEN** the check refuses: that name belongs to another team

### Requirement: A member is a name and a role

`members` SHALL name each person by their GitHub name, with one role: engineer, approver, product, platform or security. `platform` and `security` SHALL stand only in the files of these teams. The long form, `name: {role: engineer, away: 2027-09-01}`, may hold `role`, `away` (the first day back) and `playedBy`, nothing else: strangers can read it. Account numbers and guests have files of their own in `company-org`. What a role may do: `company-org/people`, `security-guardrails/approval`.

#### Scenario: A role that does not exist

- **WHEN** Sofia writes `leila-haddad: admin`
- **THEN** the check refuses line 12: "leila-haddad: admin does not exist. Use engineer, approver, product, platform, security."

#### Scenario: Too much about a person

- **WHEN** Sofia adds a phone number to that line
- **THEN** the check refuses: "leila-haddad: a member has role, away and playedBy, but not phone."

#### Scenario: Security by a line

- **WHEN** Sofia writes `leila-haddad: security` in the file of Checkout
- **THEN** the check refuses: "leila-haddad: security stands only in the file of Security."

### Requirement: No right hangs on the lead or the buddy

A lead who has left, and a buddy team that does not exist yet, SHALL be notes: they stop nobody. A team without `buddy`, or a team that names itself, SHALL be refused, because nobody could step in.

#### Scenario: Sofia leaves

- **WHEN** Sofia's line goes, and `lead` still says sofia-marques
- **THEN** the file passes with a note: "sofia-marques is not in this team any more. Who leads it now?"

#### Scenario: Its own buddy

- **WHEN** Marta writes `buddy: settlement` in the file of Settlement
- **THEN** the check refuses: "A team can't be its own buddy."

### Requirement: Invented people are marked

`invented: true` SHALL mark a team of the story. Its people have names from the story and no GitHub account, get no invitation, and count in invented teams only, never as a real person. Only there a real account may play somebody, with `playedBy`: one person in each team for each account.

#### Scenario: Playing two people

- **GIVEN** `a-real-account` plays leila-haddad in Checkout
- **WHEN** Sofia writes the same account beside owen-price
- **THEN** the check refuses: "a-real-account plays leila-haddad in this team already."

#### Scenario: Playing a real person

- **WHEN** a team without `invented` has a line with `playedBy`
- **THEN** the check refuses: "leila-haddad is a real person, so nobody can play them."

### Requirement: The file on main counts

Whoever reads a team file SHALL read the one on main, never the one in a pull request. A file that can't be read, or that is empty, SHALL never mean "nobody": the last good one counts, and only that team waits.

#### Scenario: A file nobody can read

- **WHEN** a tab in the wrong place makes the file of Checkout unreadable
- **THEN** Leila, Owen and Sofia keep their access
- **AND** a change in the file of Merchants still takes effect

### Requirement: Readers learn a new word first

A new optional key or role SHALL come to the programs that read the file first, and to the check in `company-org` last. Until then nobody can write it. Removing, renaming or requiring one SHALL be a new version. The old one SHALL work until no team uses it, for 90 days at least.

#### Scenario: A new role

- **GIVEN** the role designer is agreed, and `security-guardrails` can't read it yet
- **WHEN** Sofia gives it to somebody
- **THEN** the check still refuses: "designer does not exist"
