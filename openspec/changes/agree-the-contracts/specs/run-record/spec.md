# Spec Delta

## Purpose

The memory of the platform, one record for each ask: who asked, wrote, read and agreed, why, what changed and what came out. Pave writes it. `security-guardrails`, `company-handbook`, the team and an auditor read it (`platform-cli/requests-and-records`).

## ADDED Requirements

### Requirement: Every ask gets one number, once

Every ask that changes something, or asks for a yes, SHALL get a number from Pave before anything happens: `P-17` for a partner, `E-12` for an exception, `R-1077` for all others. An alarm gets one too, such as `INC-209`, once its issue is open, and keeps it when it opens again (`platform-clusters/alarms`). A number SHALL never be given twice, also when the ask was refused or taken back. What was done while Pave was down SHALL get its number once Pave is back.

#### Scenario: A refused ask

- **WHEN** Leila asks again a day after Sofia refused R-1080
- **THEN** the new ask gets a number of its own, and R-1080 still says who refused, and why

### Requirement: It names people, and what each of them did

A record SHALL say who `asked`, `wrote`, `read` and `agreed`, each with a person, a time and, for a real account, its number (`company-org/people`). When an agent acted, it SHALL name the agent and its person. Where the second person was missing or played, it SHALL say "no second person" or "rehearsal".

#### Scenario: Refunds v1.1.0

- **WHEN** the auditor opens R-1077
- **THEN** it says: Leila Haddad wrote it, Sofia Marques read it, Leila asked, Sofia agreed, each with the time

#### Scenario: An agent asked for Owen

- **WHEN** an agent asks for a release of payments on Owen's behalf
- **THEN** `asked` holds both names, and the yes is still a person's

### Requirement: It says why and what changed

A record SHALL hold the reason, each value before and after, the pull request, the image, the digests of its proofs (`company-specs/evidence`), each rule with its version and answer, and the exceptions that were used.

#### Scenario: A rule changed since then

- **GIVEN** R-1058 passed SEC-04 in version 3, and version 4 is stricter
- **WHEN** Amara asks why refunds could go out
- **THEN** the record names version 3 and its limit on that day

### Requirement: It says what came out

A record SHALL be open until it has an end: done, refused, taken back, failed, or gone back. Each step SHALL stand in it with its time and who or what took it. A failure of ours SHALL carry the number of its incident.

#### Scenario: The night of INC-209

- **WHEN** Sofia opens R-1093 at 09:00
- **THEN** it shows: 03:12, Chloe Dubois, on call, refunds from v1.2.0 back to v1.1.0, done in 41 s, INC-209

### Requirement: Kept, and never edited

An entry SHALL never be changed or deleted. A mistake is put right by a new entry that names the old one. Each entry SHALL carry the digest of the one before it, so every change shows. A record SHALL be kept for a year after the thing it explains is gone.

#### Scenario: Somebody changes the past

- **GIVEN** an administrator changed one name in R-1042, past Pave
- **WHEN** the auditor checks the record
- **THEN** it says which entry does not fit any more

#### Scenario: A database that is long gone

- **GIVEN** the database of fees ended five months ago
- **WHEN** the auditor asks why it existed
- **THEN** the record still answers

### Requirement: Nothing in it that must not be read

A record SHALL never hold the value of a secret, a card number or a customer's data. A secret stands there by its name. A reason that looks like one of the three SHALL be refused before it is written, because nothing can be taken out later.

#### Scenario: A reason with too much in it

- **WHEN** Yuki gives a customer's card number in the reason for a look inside
- **THEN** Pave refuses the ask, does not repeat the number, and asks for the number of the incident

### Requirement: Old records stay as they are

Each record SHALL say the version of its form. One more field is a small change. Any other change SHALL be a new version, and old records SHALL never be written again in the new one. Whoever reads records SHALL read every version that is still kept, and show a field it does not know.

#### Scenario: A record from last year

- **GIVEN** the form is at v2 now, and R-1042 was written in v1
- **WHEN** somebody runs `pave why refunds/db`
- **THEN** the answer reads as before, and R-1042 is letter for letter what it was
