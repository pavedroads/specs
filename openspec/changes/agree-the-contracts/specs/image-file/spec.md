# Spec Delta

## Purpose

One image that we did not make, and may use: what for, who made it, how we know that, and when its maker stops mending it. Platform writes it in `platform-images`. `platform-workflows`, `security-scanning` and `platform-cli` read it.

## ADDED Requirements

### Requirement: One small file for each image

Every image of others SHALL have the file `platform-images/<name>.yaml` with `apiVersion`, `kind`, `name`, `owner`, `purpose`, `use`, `image`, `ends`, and how we know its maker. An image without a file is not on the list: no build and no cluster takes it.

#### Scenario: A quick test with something from the web

- **WHEN** Owen names an image in the Dockerfile of payments that has no file
- **THEN** the build refuses it, and names those on the list

### Requirement: It says what the image is for

`use` SHALL be one of three words: `base` (apps stand on it), `tool` (helps while building or looking, and never ships) or `as-is` (runs unchanged, such as a database). An image SHALL be used for nothing else.

#### Scenario: A word that nobody knows

- **WHEN** Tom writes `use: runtime`
- **THEN** the check refuses line 6: "use: runtime does not exist. Use base, tool, as-is."

#### Scenario: A tool that wants to ship

- **WHEN** a Dockerfile names an image with `use: tool` as its base
- **THEN** the build refuses it

### Requirement: It is named by its digest

`image` SHALL hold the maker's address and the whole digest. Only that one is meant, whatever the name in front of it points to tomorrow.

#### Scenario: Only a tag

- **WHEN** Tom names the Java image with a tag and no digest
- **THEN** the check refuses line 7: "image: name it with its digest, or somebody else can change what we copy."

### Requirement: We know its maker in exactly one way

The file SHALL hold one of four: `signer` with `issuer` (the maker signs with an identity), `key` (the maker signs with a key), `sameAs` (the maker signs nothing, but fills a second place too, where the same digest lies), or `comparedBy` (there is no such place, so two people compare). A mirror that only follows the first place is no second one. The last two show only that nobody changed it on the way, and its page says so. An image we build on top of it SHALL also name its `build` file.

#### Scenario: No maker at all

- **WHEN** Tom leaves out all four
- **THEN** the check refuses: "Say how we know its maker: signer and issuer, or key, or sameAs for a maker who signs nothing, or comparedBy if there is no second place."

### Requirement: Two people compare each new digest

`comparedBy` SHALL hold two people who read the digest on two networks, each with the first 12 letters of what they read. When the digest moves, both SHALL read the new one. One real person alone reads it on both, and "no second person" stands in place of the other name.

#### Scenario: One place only

- **GIVEN** the maker of a small tool beside our databases signs nothing
- **WHEN** Elin has read its digest in the office, and Daniel at home
- **THEN** the file says `comparedBy: {elin-berg: 3f9a1c04b7de, daniel-cho: 3f9a1c04b7de}`, and Platform's calendar the day when we look again (`company-org/wikis`)

#### Scenario: A newer build of it

- **WHEN** Mateo puts the digest of a newer build into the file
- **THEN** the check refuses it: "comparedBy: two people have to read the new digest first."

### Requirement: Its end is a month

`ends` SHALL be the month in which the maker stops mending it, written without a day. When the maker has named no month yet, a comment behind it SHALL say that it is a guess. The optional key `next` names the image that follows (`platform-images/end-of-life`).

#### Scenario: With a day

- **WHEN** Tom writes `ends: 2027-09-30`
- **THEN** the check refuses line 10: "ends: the month its maker stops mending it, such as 2027-09. With a day in it, Dependabot skips this file and says nothing."

### Requirement: The form changes without a gap

One more optional key is a small change. Removing, renaming or requiring one SHALL be a new version, and both work until no file uses the old one, for 90 days at least. Dependabot SHALL still find and move the digest in the new form before anybody uses it.

#### Scenario: A nicer way to write it

- **GIVEN** somebody proposes to split `image` into address and digest
- **WHEN** Dependabot opens no pull request for a file in that form
- **THEN** the proposal is turned down, because nobody would hear of new builds
