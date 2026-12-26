# Spec Delta

## Purpose

What a version promises, for an app and for a tool that others install: number, size, notes, proofs, and what Draft, Pre-release and Latest mean. `platform-workflows` writes the draft, `platform-cli` makes the version.

## ADDED Requirements

### Requirement: A number is used once and means one thing

A version SHALL be a tag `v1.2.3` on the commit of `main` that was agreed to and built. Only Pave makes it (`platform-cli/releases`), but an owner makes the first one of each tool by hand (`platform-workflows/tool-release`). The tag is the version, and it SHALL never be written into the code. A number SHALL never be used again, also when its release failed or its page was deleted. What was published SHALL never change.

#### Scenario: v1.2.0 failed

- **GIVEN** refunds v1.2.0 went back at 03:12
- **WHEN** Leila's fix goes live at 16:30
- **THEN** it is v1.2.1, and nobody can publish another v1.2.0

### Requirement: The size stands on the pull request

The label of a pull request SHALL say its size: `patch` (nothing new to know), `minor` (something new, and all that worked still works) or `major` (somebody has to change something). Without a label it is a patch. The highest label since the last version, also a failed one, SHALL decide the next number.

#### Scenario: Three changes in one version

- **GIVEN** v1.1.0 is out, and two patches and one minor were merged
- **WHEN** the draft is made again
- **THEN** it is called v1.2.0

### Requirement: The label says how far it is

GitHub's three words SHALL mean the same in every repository:

| Word | An app | A tool |
|---|---|---|
| Draft | on main, not out yet | on main, not out yet |
| Pre-release | approved and on its way, or failed | not used |
| Latest | production runs it, and it stayed healthy | published, use this one |

Tools are the repositories of Platform and Security that have versions (below). A draft with a run record's number in it waits for a yes: only Pave SHALL change it.

#### Scenario: Which one runs?

- **GIVEN** v1.1.0 is Latest and v1.2.0 is a Pre-release
- **WHEN** Owen looks at the repository of refunds
- **THEN** they know: customers have v1.1.0, and v1.2.0 is on its way or has failed

### Requirement: The notes say what is new, for whom

The notes SHALL list every change since the version that is Latest, or on its way, in one sentence for its reader, with its pull request, who wrote it and who read it. A `major` SHALL begin with what somebody has to change, and until when. A change that went back before SHALL stand ahead of the others, with the time and the number that tells why.

#### Scenario: After the night of INC-209

- **GIVEN** refunds went back from v1.2.0 to v1.1.0 at 03:12, so v1.1.0 is Latest again
- **WHEN** Sofia opens the notes of v1.2.1
- **THEN** the change of v1.2.0 stands there first, with "went back at 03:12, INC-209", because v1.2.1 holds it too

### Requirement: It comes with its proofs

A version of an app SHALL name its image by digest, with build record and parts list (`company-specs/evidence`). A version of a tool SHALL have every file attached and signed before it is published. Whoever installs it SHALL be able to see with one command that `platform-workflows` signed each file.

#### Scenario: A changed file

- **WHEN** Owen got a changed copy of the command, and runs the check from the notes
- **THEN** it says that this file is not ours

### Requirement: GitHub's page is a copy

The tag, the proofs and the run record SHALL count, not the page on GitHub: anybody who may write code can change its words or delete it. Pave SHALL put changed words back. A deleted page never returns, and nothing SHALL depend on it.

#### Scenario: Somebody deletes a page

- **WHEN** somebody deletes the page of refunds v1.1.0
- **THEN** the tag stays, production goes on, and `pave release list refunds` still shows it with R-1077

### Requirement: Nobody is broken without 90 days

Beside a `major` the old version SHALL go on until nobody uses it, for 90 days at least. Pave SHALL list who must still move. `.github`, `company-handbook`, `company-org`, `company-specs`, `platform-deployments`, `platform-images`, `security-scanning-results` and the teams' repositories have no versions: there, main is the truth. Every other repository that is no tool is an app.

#### Scenario: Who still uses v1?

- **GIVEN** `platform-workflows` v2.0.0 came out on 1 March
- **WHEN** Tom asks on 1 May who has not moved yet
- **THEN** Pave names payouts, and v1 still builds it
