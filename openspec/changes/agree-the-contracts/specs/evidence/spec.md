# Spec Delta

## Purpose

The five signed statements about an image: who built it, what is in it, that it is our copy, that it was looked at, and where it may run. `platform-cli`, `security-guardrails`, `platform-clusters`, `security-scanning` and `platform-workflows` check them.

## ADDED Requirements

### Requirement: Five statements, five addresses

Each SHALL have one type and one signer, but for two cases below:

| Statement | Type | Signer |
|---|---|---|
| build record | `https://slsa.dev/provenance/v1` | `platform-workflows` |
| parts list | `https://spdx.dev/Document/v2.3` | the same |
| copy | `https://pavedroads.dev/evidence/copy/v1` | `platform-images/copies` |
| ready | `https://pavedroads.dev/evidence/ready/v1` | `security-scanning/ready` |
| permit | `https://pavedroads.dev/evidence/permit/v1` | `security-guardrails/approval` |

#### Scenario: The wrong signer

- **WHEN** a permit for refunds carries the signature of Porthos
- **THEN** production does not start the image

### Requirement: It is about one digest, from one signer

A statement SHALL name what it is about by its digest. Whoever checks it SHALL compare the digest, the type and the signer, and for a build record also the workflow, its version (`security-guardrails/build-versions.yaml`), the repository, and the branch or the pull request of a preview. One that can't be read counts as not there.

#### Scenario: A real signature of somebody else

- **WHEN** an image that a stranger built and signed with their own workflow should start in development
- **THEN** it does not start: the signature is not ours

### Requirement: A date is looked at only when a person decides

`ready` SHALL count for 48 hours, unless a later look says no (`security-scanning/ready`). Its date SHALL be read when somebody asks for production or says yes, never when a program starts. The others count for good, except two short permits below. Nobody can take a permit back, so an image that must not start any more is blocked (`security-guardrails/rules`).

#### Scenario: A machine dies on day three

- **GIVEN** refunds v1.1.0 is live, and its `ready` ended yesterday
- **WHEN** a machine dies and the program starts on another one
- **THEN** it starts

### Requirement: Ready says who looked, when and by which rules

A `ready` SHALL hold the image, when it was looked at, until when it counts, the versions of the rules, and the exceptions that were used. It SHALL never list an open flaw, because strangers can read it. When two people stand in for Porthos (`security-scanning/ready`), `security-guardrails/approval` signs it, and it SHALL say that nobody looked.

#### Scenario: A stranger reads it

- **WHEN** somebody outside reads the `ready` of payouts
- **THEN** they learn that Porthos looked and that E-12 was used, but not where payouts is weak

### Requirement: A permit names the place

A permit SHALL hold the app, the environment, the image, the run record and who said yes. For an invented team's app, and for no other, it SHALL say "rehearsal". For a package of rules and cluster parts the cluster stands in place of the app. While Pave is down it says that there is no record. Who has to agree: `security-guardrails/approval`. Two short ones end: for a look inside (the person, 60 minutes at most) and for a new secret (its name, the digest of its sealed value, a few minutes).

#### Scenario: Yuki's permit of last week

- **GIVEN** a permit let Yuki look into refunds until 15:12 last Tuesday
- **WHEN** somebody who broke into Pave hands it in again
- **THEN** production opens nothing

#### Scenario: Everybody in Checkout is played

- **GIVEN** Checkout is an invented team, so the permit of refunds says "rehearsal"
- **WHEN** refunds starts in production
- **THEN** it starts

### Requirement: A copy never says that we built it

A copy statement SHALL say "our copy of" with the maker's address and digest, its `name` and `use` (`company-specs/image-file`), how we knew the maker, and when we copied. An image of others SHALL never get a build record from us. The base of `platform-images/own-base` gets one.

#### Scenario: Whose Java is this?

- **WHEN** the auditor reads the statement of `java-25`
- **THEN** it says: our copy of an image of distroless, whose signature we checked

### Requirement: What was signed stays true

The version SHALL stand at the end of the type's address. One more optional field is a small change. Any other SHALL get a new address. Whoever checks SHALL know both before the first new one is signed, and accept the old one for 90 days at least, and while something it opened runs or can come back.

#### Scenario: Permits in two versions

- **GIVEN** `permit/v2` is signed from today, and ledger was agreed with `permit/v1`
- **WHEN** ledger starts again on another machine
- **THEN** its old permit still counts
