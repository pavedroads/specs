# Proposal

## Why

Twelve kinds of file and message go from one repository to another. If each repository describes them in its own words, we learn in production that two of them meant different things. So each is written down once, before anything is built.

## What Changes

- Twelve contracts: what a file or message holds, who writes it, who reads it, what is refused and with which words
- A schema for each kind of file, and a description of Pave's API. Checks, pages and hints are made from them
- Good and bad examples, which are the tests
- One program that checks every kind of file, and names the line and the word that was probably meant
- One way to change: adding is small, anything else is a new version, and the old one works for 90 days at least

## Capabilities

### New Capabilities

- `pave-api`: how to ask Pave, and how it answers
- `app-file`: what a team writes about its app
- `team-file`: who is in a team, and as what
- `cell-file`: what one app runs with in one place
- `path-contract`: what a golden path asks and promises
- `run-record`: who asked, who agreed, why, and what came out
- `evidence`: the five signed statements about an image
- `rule-card`: one rule, its limits and its test
- `partner-and-exception`: two permissions that end by themselves
- `agent-card`: what an agent may do, and who answers for it
- `image-file`: an image we did not make, and may use
- `release`: what a version promises

### Modified Capabilities

None. This is the first change.

## Impact

- Twelve repositories lean on this one, and can read a contract only once this change is archived. So that comes first, the programs follow.
- The name `pavedroads.dev` stands in every file and every signed statement, so another name would mean a new version of all of them. It is ours, and the public site will stand there (`company-handbook/company-site`).
- To agree, read the scenarios. Nobody has to read a schema.
