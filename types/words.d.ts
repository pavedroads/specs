export declare const apiVersion = "pavedroads.dev/v1";
export declare const organisation = "pavedroads";
/** Kinds of file that begin with apiVersion and kind, and the contract that describes each one. */
export declare const kinds: {
    readonly App: 'app-file';
    readonly Cell: 'cell-file';
    readonly Team: 'team-file';
    readonly Partner: 'partner-and-exception';
    readonly Exception: 'partner-and-exception';
    readonly Image: 'image-file';
    readonly Agent: 'agent-card';
    readonly Rule: 'rule-card';
    readonly Path: 'path-contract';
    readonly Request: 'pave-api';
    readonly RunRecord: 'run-record';
};
export declare const environments: readonly ['development', 'staging', 'production'];
export declare const tiers: readonly ['critical', 'standard', 'low'];
export declare const dataWords: readonly ['public', 'internal', 'confidential'];
export declare const componentTypes: readonly ['api', 'web', 'worker', 'job', 'custom'];
export declare const resourceTypes: readonly ['database', 'topic', 'files'];
export declare const sizes: readonly ['small', 'medium', 'large'];
/** Who may come in besides apps, team/NAME and partner/NAME. */
export declare const everybodyWords: readonly ['public', 'staff', 'agents'];
export declare const longestName = 20;
export declare const roles: readonly ['engineer', 'approver', 'product', 'platform', 'security'];
/** These two roles stand only in the file of the team with the same name. */
export declare const rolesOfOneTeam: readonly ['platform', 'security'];
/** What nobody wrote is filled in with these. */
export declare const defaults: {
    readonly copies: {
        readonly development: 1;
        readonly staging: 1;
        readonly production: 2;
        readonly preview: 1;
    };
    readonly size: 'small';
    readonly availability: {
        readonly critical: '99.9%';
        readonly standard: '99.5%';
        readonly low: '99%';
    };
    readonly within: {
        readonly api: '1 s';
        readonly web: '2.5 s';
        readonly worker: '1 minute';
        readonly job: '1 hour';
        readonly custom: '1 s';
    };
};
export declare const imageUses: readonly ['base', 'tool', 'as-is'];
export declare const rulePlaces: readonly ['pull-request', 'staging', 'release', 'start', 'while-it-runs', 'every-day'];
export declare const agentLevels: readonly [0, 1, 2, 3];
/** All that a card can allow. A yes, a secret, a shell, a rule, a right or a partner is never among them. */
export declare const agentMay: readonly ['read-code', 'read-records', 'read-logs', 'answer', 'comment', 'open-issue', 'open-pull-request', 'run-checks', 'merge', 'ask-for-release'];
export declare const noSecondPerson = "no second person";
/** Others install what these seven make, so they have versions. Shared file: tool.yml. */
export declare const tools: readonly ['platform-agents', 'platform-archetypes', 'platform-cli', 'platform-clusters', 'platform-workflows', 'security-guardrails', 'security-scanning'];
/** No versions here, main is the truth. Shared file: repository.yml. Every repository team-NAME belongs to them too. */
export declare const plain: readonly ['.github', 'company-handbook', 'company-org', 'company-specs', 'platform-deployments', 'platform-images', 'security-scanning-results'];
/** What our repositories hold, in one word, and three things of ours with a name of their own: `pave` lives in platform-cli, `golden-paths` in platform-archetypes, and `porthos`, our scanner, in security-scanning. No app is called so. Some of these names are images in our own store, and nobody should take one thing for the other. */
export declare const ourThings: readonly string[];
/** Which shared file a repository has to call follows from its name alone. @param {string} repository @returns {'tool.yml' | 'repository.yml' | 'app.yml'} */
export declare function sharedFileOf(repository: string): 'tool.yml' | 'repository.yml' | 'app.yml';
/** Programs of ours whose image is called like none of `ourThings`: `images:` in the tool.yaml of platform-cli and platform-clusters, and those of security-guardrails and security-scanning. Our own store keeps the image of an app under the app's name, so an app called `people` would lie in the place of our sign-in. */
export declare const programs: readonly ['agents-place', 'blocked', 'by-hand', 'last-check-test', 'letterbox', 'look', 'look-door', 'outward', 'pave-approval', 'people', 'portal', 'porthos-test', 'staff-door'];
/** No app, component or resource can be called like one of these words. `constructor`: JavaScript finds it in every map, although nobody wrote it there. `k3s`: the clusters take a pass with this name for their own. */
export declare const takenWords: readonly string[];
/** OpenRiti's own objects end like this, so no component or resource can. */
export declare const takenEndings: readonly ['-next', '-rw', '-ro', '-r'];
/** Can no app be called so? It is a word, a repository or a program of ours, or begins like a repository. @param {string} name */
export declare const isTakenForApps: (name: string) => boolean;
/** The repository of the shared build, whose name stands in each of its signatures. Up to v1.1.0 it was called workflows, and what those versions signed still runs. @param {string} version */
export declare const buildHome: (version: string) => "platform-workflows" | "workflows";
/** The repository of an app: product-api-payments. @param {string} type one of componentTypes: what the app was made as, for good @param {string} app */
export declare const appRepository: (type: string, app: string) => string;
/**
 * The app that lives in a repository: payments for product-api-payments, and for each name that the repository had before.
 * Nothing for a repository of ours, and nothing for a name that no app can have: product-api-pave is not the app pave. @param {string} repository @returns {string | undefined}
 */
export declare function appOf(repository: string): string | undefined;
/** The name behind the front, also a wrong one: `appOf` says whether an app can be called so. @param {string} repository */
export declare function withoutFront(repository: string): string;
/**
 * Every name that the repository of an app has had, the newest first, such as product-api-payments. An image, a signature or
 * a record from before carries an older one, and nobody else ever gets it. Only for what is there already: whatever is made now has the first name.
 * @param {string} repository @returns {string[]}
 */
export declare function namesOf(repository: string): string[];
/** The one address of the demo. Everything else is made from it. */
export declare const address = "pavedroads.localhost:7080";
/**
 * Every name in front of the address, and where it leads. `platform-clusters` compares its files with this list.
 * `tls`: the door only passes it on. `closed`: nothing answers there yet.
 * @type {Record<string, { to: 'door' | 'platform' | 'nonprod' | 'production' | 'files' | 'approval', port?: number, tls?: true, closed?: true, what: string }>}
 */
export declare const addresses: Record<string, {
    to: 'door' | 'platform' | 'nonprod' | 'production' | 'files' | 'approval';
    port?: number;
    tls?: true;
    closed?: true;
    what: string;
}>;
/** Where images lie. Cells take them from `signed` only. */
export declare const stores: {
    readonly registry: 'ghcr.io/pavedroads';
    readonly signed: 'store.pavedroads.internal/pavedroads';
    readonly images: 'images:5000';
};
/** http://portal.pavedroads.localhost:7080 @param {string} name @param {string} [at] */
export declare const addressOf: (name: string, at?: string) => string;
/** http://refunds.staging.pavedroads.localhost:7080 @param {string} app @param {string} environment @param {string} [at] */
export declare const appAddress: (app: string, environment: string, at?: string) => string;
/** The page for a yes: of a run record, or of a pull request. @param {string} recordOrRepository @param {number} [number] @param {string} [at] */
export declare const requestPage: (recordOrRepository: string, number?: number, at?: string) => string;
/** Our name on the internet. The types of signed statements and the `$id` of each schema begin with it, for good: nobody has to open them. */
export declare const site = "https://pavedroads.dev";
/** Where people open the handbook. Every no, every alarm and every signed statement names a page there. Write `site` here on the day the owner has set the name records of pavedroads.dev. */
export declare const handbook = "https://pavedroads.github.io/company-handbook";
/** Words for a no that is no rule: /no/<word>/. */
export declare const noWords: readonly ['not-a-word', 'name-is-taken', 'name-does-not-fit', 'not-found', 'already-under-way', 'door-is-closed', 'still-called', 'type-is-for-good', 'looks-like-a-secret', 'sign-in-again', 'not-your-role', 'nobody-else-read-it', 'an-agent-never-says-yes', 'over-the-budget', 'not-healthy-yet', 'nobody-looked-at-it', 'calls-an-app-that-is-not-there', 'too-old-to-go-back-to', 'would-be-lost', 'something-private', 'base-not-ours', 'action-without-commit', 'a-key-got-out', 'our-turn', 'not-ready-yet', 'too-many-calls', 'not-looked'];
/** Words for an alarm: /alarms/<word>/. */
export declare const alarmWords: readonly ['calls-fail', 'calls-are-slow', 'no-copy-ready', 'page-does-not-open', 'message-waits', 'job-did-not-end', 'no-figures', 'pave-is-silent', 'start-without-permit-worked', 'many-blocked-calls', 'commit-came-past-us', 'timed-run-missing', 'strong-account-used', 'blocked-image-runs', 'blocked-list-not-read', 'nobody-looks', 'copies-stopped'];
/** The page for people: pageOf.rule('SEC-04') is <handbook>/rules/sec-04/. */
export declare const pageOf: {
    /** @param {string} rule */ rule: (rule: string) => string;
    /** @param {string} word one of noWords */ no: (word: string) => string;
    /** @param {string} word one of alarmWords */ alarm: (word: string) => string;
    /** @param {string} path */ path: (path: string) => string;
    /** @param {string} contract a folder of contracts/ */ contract: (contract: string) => string;
};
export declare const signIn: {
    readonly realm: 'pavedroads';
    /** Every client of the sign-in, and for whom its pass is good. */
    readonly clients: {
        readonly pave: {
            readonly audience: readonly ['pave'];
            readonly minutes: 10;
        };
        readonly approval: {
            readonly audience: readonly ['pave-approval'];
            readonly minutes: 10;
        };
        readonly portal: {
            readonly audience: readonly ['openriti', 'pave'];
            readonly minutes: 4;
        };
        readonly 'portal-catalog': {
            readonly audience: readonly ['openriti'];
            readonly minutes: 4;
        };
        readonly riti: {
            readonly audience: readonly ['openriti'];
            readonly minutes: 4;
        };
        readonly observer: {
            readonly audience: readonly ['openriti'];
            readonly minutes: 4;
        };
        readonly 'pave-api': {
            readonly audience: readonly ['openriti'];
            readonly minutes: 4;
        };
        readonly people: {
            readonly audience: readonly ['admin'];
            readonly minutes: 10;
        };
        readonly 'sign-in-settings': {
            readonly audience: readonly ['admin'];
            readonly minutes: 10;
        };
    };
};
/** Groups that the sign-in makes from company-org, besides one for each team. A person gets `me-` and their name, and one for each team and role, such as checkout-approver. */
export declare const groups: {
    readonly everybody: 'everyone';
    readonly onCall: 'on-call';
    readonly guests: 'guests';
    readonly me: 'me-';
};
/** Would a team with this name give its people the rights of another group? @param {string} name */
export declare const isTakenForTeams: (name: string) => boolean;
/** Namespaces of ours in each cluster. Everything else counts as a cell. */
export declare const namespaces: {
    readonly platform: readonly ['kube-system', 'kyverno', 'cert-manager', 'openbao', 'cnpg-system', 'flux-system', 'openriti-control-plane', 'openriti-observability-plane', 'sign-in', 'pave', 'check', 'agents', 'agent-tasks', 'agents-check'];
    readonly nonprod: readonly ['kube-system', 'kyverno', 'cert-manager', 'external-secrets', 'openbao', 'cnpg-system', 'data', 'flux-system', 'openriti-data-plane', 'openriti-observability-plane', 'check', 'check-staging', 'outward', 'look-door'];
    readonly production: readonly ['kube-system', 'kyverno', 'cert-manager', 'external-secrets', 'openbao', 'cnpg-system', 'data', 'flux-system', 'openriti-data-plane', 'openriti-observability-plane', 'check', 'outward', 'by-hand', 'look-door'];
};
/** Our five Apps. On GitHub each name begins with "pavedroads-". */
export declare const githubApps: {
    readonly pave: 6385407;
    readonly 'pave-approval': 6385411;
    readonly 'org-admin': 6385413;
    readonly 'org-settings': 6385415;
    readonly porthos: 6385416;
};
/** The one check that a rule on main asks for. Only the App pave-approval can set it. */
export declare const approvalCheck = "approval";
/** Our own check, as GitHub shows it. */
export declare const ownChecks: {
    readonly 'app.yml': 'app / check';
    readonly 'tool.yml': 'tool / check';
    readonly 'repository.yml': 'repository / check';
};
/** size: of a change. alarm: something rings. holds: a finding that stops a release. keyIsChanged: a person has seen that a key which got out is refused now. */
export declare const labels: {
    readonly size: readonly ['patch', 'minor', 'major'];
    readonly alarm: 'alarm';
    readonly holds: 'holds';
    readonly keyIsChanged: 'key-is-changed';
};
/** GitHub's own words for a release, and what they say here. */
export declare const releaseWords: readonly ['Draft', 'Pre-release', 'Latest'];
/** Pave starts a workflow of ours with one of these events, and nothing else does. */
export declare const events: {
    readonly people: 'company-org';
    readonly settings: 'company-org';
    readonly look: 'security-scanning';
    readonly release: 'a tool';
    readonly site: 'company-handbook';
    readonly tests: 'platform-agents';
};
/** The branch of a pull request that Pave opened. @param {string} record */
export declare const branchOf: (record: string) => string;
/** Last lines of a text that Pave or a build writes on GitHub, read back by the others. */
export declare const lines: {
    readonly image: 'Image: ';
    readonly commit: 'Commit: ';
    readonly record: 'Run record: ';
    readonly wentBack: 'Went back: ';
};
/** Commands that a workflow may ask Pave for, in pave-request.json. */
export declare const asks: readonly ['image', 'preview', 'version', 'copy', 'site', 'news'];
/** Name of the artifact, and of the one file in it. */
export declare const request: {
    readonly artifact: 'pave-request';
    readonly file: 'pave-request.json';
};
/** The hand-over between Pave, the cell maker and the release controller. */
export declare const release: {
    readonly configMap: 'pave-release-<app>-<environment>';
    readonly previewMap: 'pave-preview-<app>-pr-<number>';
    readonly namespace: 'pavedroads';
    readonly keys: {
        readonly wish: 'pave-cells';
        readonly state: 'pave-releases';
        readonly says: 'pave-releases';
        readonly ask: 'pave-api';
    };
    /** What the cell maker could not do: key `troubles`, a place and a sentence. */
    readonly troublesMap: 'pave-cells';
    /** Steps of a release in production, in their order, then those of going back. */
    readonly steps: readonly ['new', 'closed', 'starting', 'ten', 'fifty', 'all', 'settling', 'moving', 'latest'];
    readonly aside: readonly ['silent', 'back', 'returning', 'returned', 'retired'];
    /** Steps everywhere else. */
    readonly elsewhere: readonly ['checking', 'healthy', 'unhealthy'];
    readonly asks: readonly ['rollback', 'gone-back', 'pause', 'resume', 'run', 'go-on', 'retire'];
};
export declare const clusterLabels: {
    readonly app: 'pavedroads.dev/app';
    readonly component: 'pavedroads.dev/component';
    readonly resource: 'pavedroads.dev/resource';
    readonly release: 'pavedroads.dev/release';
    readonly preview: 'pavedroads.dev/preview';
    readonly gateway: 'pavedroads.dev/gateway';
    readonly byHand: 'pavedroads.dev/by-hand';
    readonly back: 'pavedroads.dev/back';
    readonly environment: 'openriti.dev/environment';
};
/** What came out of an ask. */
export declare const recordStates: readonly ['open', 'done', 'refused', 'taken-back', 'failed', 'gone-back'];
export declare const recordNotes: readonly ['rehearsal', 'no second person'];
/** The number of a run record begins with one of these. */
export declare const recordPrefixes: {
    readonly 'R-': 'every other ask';
    readonly 'P-': 'a partner';
    readonly 'E-': 'an exception';
    readonly 'INC-': 'an alarm, or a failure of ours';
};
export declare const recordPattern: RegExp;
/** What the command returns for each answer of Pave. */
export declare const exitCodes: {
    readonly 200: 0;
    readonly 202: 10;
    readonly 400: 3;
    readonly 401: 4;
    readonly 403: 5;
    readonly 404: 3;
    readonly 409: 3;
    readonly 422: 6;
    readonly 503: 9;
};
/** The exit codes with which a golden path can fail. */
export declare const failures: readonly [3, 4, 5, 6, 9];
/** Signed statements about an image: the address of each type. It is a name first: whoever checks a statement compares it letter by letter. */
export declare const statements: {
    readonly buildRecord: 'https://slsa.dev/provenance/v1';
    readonly partsList: 'https://spdx.dev/Document/v2.3';
    readonly copy: 'https://pavedroads.dev/evidence/copy/v1';
    readonly ready: 'https://pavedroads.dev/evidence/ready/v1';
    readonly permit: 'https://pavedroads.dev/evidence/permit/v1';
};
/** Every name of a team, person or thing that a sentence begins with: checkout is Checkout. @param {string} name */
export declare const title: (name: string) => string;
export declare const words: {
    apiVersion: string;
    organisation: string;
    kinds: {
        readonly App: 'app-file';
        readonly Cell: 'cell-file';
        readonly Team: 'team-file';
        readonly Partner: 'partner-and-exception';
        readonly Exception: 'partner-and-exception';
        readonly Image: 'image-file';
        readonly Agent: 'agent-card';
        readonly Rule: 'rule-card';
        readonly Path: 'path-contract';
        readonly Request: 'pave-api';
        readonly RunRecord: 'run-record';
    };
    environments: readonly ["development", "staging", "production"];
    tiers: readonly ["critical", "standard", "low"];
    dataWords: readonly ["public", "internal", "confidential"];
    componentTypes: readonly ["api", "web", "worker", "job", "custom"];
    resourceTypes: readonly ["database", "topic", "files"];
    sizes: readonly ["small", "medium", "large"];
    everybodyWords: readonly ["public", "staff", "agents"];
    longestName: number;
    roles: readonly ["engineer", "approver", "product", "platform", "security"];
    rolesOfOneTeam: readonly ["platform", "security"];
    defaults: {
        readonly copies: {
            readonly development: 1;
            readonly staging: 1;
            readonly production: 2;
            readonly preview: 1;
        };
        readonly size: 'small';
        readonly availability: {
            readonly critical: '99.9%';
            readonly standard: '99.5%';
            readonly low: '99%';
        };
        readonly within: {
            readonly api: '1 s';
            readonly web: '2.5 s';
            readonly worker: '1 minute';
            readonly job: '1 hour';
            readonly custom: '1 s';
        };
    };
    imageUses: readonly ["base", "tool", "as-is"];
    rulePlaces: readonly ["pull-request", "staging", "release", "start", "while-it-runs", "every-day"];
    agentLevels: readonly [0, 1, 2, 3];
    agentMay: readonly ["read-code", "read-records", "read-logs", "answer", "comment", "open-issue", "open-pull-request", "run-checks", "merge", "ask-for-release"];
    noSecondPerson: string;
    tools: readonly ["platform-agents", "platform-archetypes", "platform-cli", "platform-clusters", "platform-workflows", "security-guardrails", "security-scanning"];
    plain: readonly [".github", "company-handbook", "company-org", "company-specs", "platform-deployments", "platform-images", "security-scanning-results"];
    ourThings: readonly string[];
    programs: readonly ["agents-place", "blocked", "by-hand", "last-check-test", "letterbox", "look", "look-door", "outward", "pave-approval", "people", "portal", "porthos-test", "staff-door"];
    takenWords: readonly string[];
    takenEndings: readonly ["-next", "-rw", "-ro", "-r"];
    address: string;
    addresses: Record<string, {
        to: 'door' | 'platform' | 'nonprod' | 'production' | 'files' | 'approval';
        port?: number;
        tls?: true;
        closed?: true;
        what: string;
    }>;
    stores: {
        readonly registry: 'ghcr.io/pavedroads';
        readonly signed: 'store.pavedroads.internal/pavedroads';
        readonly images: 'images:5000';
    };
    site: string;
    handbook: string;
    noWords: readonly ["not-a-word", "name-is-taken", "name-does-not-fit", "not-found", "already-under-way", "door-is-closed", "still-called", "type-is-for-good", "looks-like-a-secret", "sign-in-again", "not-your-role", "nobody-else-read-it", "an-agent-never-says-yes", "over-the-budget", "not-healthy-yet", "nobody-looked-at-it", "calls-an-app-that-is-not-there", "too-old-to-go-back-to", "would-be-lost", "something-private", "base-not-ours", "action-without-commit", "a-key-got-out", "our-turn", "not-ready-yet", "too-many-calls", "not-looked"];
    alarmWords: readonly ["calls-fail", "calls-are-slow", "no-copy-ready", "page-does-not-open", "message-waits", "job-did-not-end", "no-figures", "pave-is-silent", "start-without-permit-worked", "many-blocked-calls", "commit-came-past-us", "timed-run-missing", "strong-account-used", "blocked-image-runs", "blocked-list-not-read", "nobody-looks", "copies-stopped"];
    signIn: {
        readonly realm: 'pavedroads';
        /** Every client of the sign-in, and for whom its pass is good. */
        readonly clients: {
            readonly pave: {
                readonly audience: readonly ['pave'];
                readonly minutes: 10;
            };
            readonly approval: {
                readonly audience: readonly ['pave-approval'];
                readonly minutes: 10;
            };
            readonly portal: {
                readonly audience: readonly ['openriti', 'pave'];
                readonly minutes: 4;
            };
            readonly 'portal-catalog': {
                readonly audience: readonly ['openriti'];
                readonly minutes: 4;
            };
            readonly riti: {
                readonly audience: readonly ['openriti'];
                readonly minutes: 4;
            };
            readonly observer: {
                readonly audience: readonly ['openriti'];
                readonly minutes: 4;
            };
            readonly 'pave-api': {
                readonly audience: readonly ['openriti'];
                readonly minutes: 4;
            };
            readonly people: {
                readonly audience: readonly ['admin'];
                readonly minutes: 10;
            };
            readonly 'sign-in-settings': {
                readonly audience: readonly ['admin'];
                readonly minutes: 10;
            };
        };
    };
    groups: {
        readonly everybody: 'everyone';
        readonly onCall: 'on-call';
        readonly guests: 'guests';
        readonly me: 'me-';
    };
    namespaces: {
        readonly platform: readonly ['kube-system', 'kyverno', 'cert-manager', 'openbao', 'cnpg-system', 'flux-system', 'openriti-control-plane', 'openriti-observability-plane', 'sign-in', 'pave', 'check', 'agents', 'agent-tasks', 'agents-check'];
        readonly nonprod: readonly ['kube-system', 'kyverno', 'cert-manager', 'external-secrets', 'openbao', 'cnpg-system', 'data', 'flux-system', 'openriti-data-plane', 'openriti-observability-plane', 'check', 'check-staging', 'outward', 'look-door'];
        readonly production: readonly ['kube-system', 'kyverno', 'cert-manager', 'external-secrets', 'openbao', 'cnpg-system', 'data', 'flux-system', 'openriti-data-plane', 'openriti-observability-plane', 'check', 'outward', 'by-hand', 'look-door'];
    };
    githubApps: {
        readonly pave: 6385407;
        readonly 'pave-approval': 6385411;
        readonly 'org-admin': 6385413;
        readonly 'org-settings': 6385415;
        readonly porthos: 6385416;
    };
    approvalCheck: string;
    ownChecks: {
        readonly 'app.yml': 'app / check';
        readonly 'tool.yml': 'tool / check';
        readonly 'repository.yml': 'repository / check';
    };
    labels: {
        readonly size: readonly ['patch', 'minor', 'major'];
        readonly alarm: 'alarm';
        readonly holds: 'holds';
        readonly keyIsChanged: 'key-is-changed';
    };
    releaseWords: readonly ["Draft", "Pre-release", "Latest"];
    events: {
        readonly people: 'company-org';
        readonly settings: 'company-org';
        readonly look: 'security-scanning';
        readonly release: 'a tool';
        readonly site: 'company-handbook';
        readonly tests: 'platform-agents';
    };
    lines: {
        readonly image: 'Image: ';
        readonly commit: 'Commit: ';
        readonly record: 'Run record: ';
        readonly wentBack: 'Went back: ';
    };
    asks: readonly ["image", "preview", "version", "copy", "site", "news"];
    request: {
        readonly artifact: 'pave-request';
        readonly file: 'pave-request.json';
    };
    release: {
        readonly configMap: 'pave-release-<app>-<environment>';
        readonly previewMap: 'pave-preview-<app>-pr-<number>';
        readonly namespace: 'pavedroads';
        readonly keys: {
            readonly wish: 'pave-cells';
            readonly state: 'pave-releases';
            readonly says: 'pave-releases';
            readonly ask: 'pave-api';
        };
        /** What the cell maker could not do: key `troubles`, a place and a sentence. */
        readonly troublesMap: 'pave-cells';
        /** Steps of a release in production, in their order, then those of going back. */
        readonly steps: readonly ['new', 'closed', 'starting', 'ten', 'fifty', 'all', 'settling', 'moving', 'latest'];
        readonly aside: readonly ['silent', 'back', 'returning', 'returned', 'retired'];
        /** Steps everywhere else. */
        readonly elsewhere: readonly ['checking', 'healthy', 'unhealthy'];
        readonly asks: readonly ['rollback', 'gone-back', 'pause', 'resume', 'run', 'go-on', 'retire'];
    };
    clusterLabels: {
        readonly app: 'pavedroads.dev/app';
        readonly component: 'pavedroads.dev/component';
        readonly resource: 'pavedroads.dev/resource';
        readonly release: 'pavedroads.dev/release';
        readonly preview: 'pavedroads.dev/preview';
        readonly gateway: 'pavedroads.dev/gateway';
        readonly byHand: 'pavedroads.dev/by-hand';
        readonly back: 'pavedroads.dev/back';
        readonly environment: 'openriti.dev/environment';
    };
    recordStates: readonly ["open", "done", "refused", "taken-back", "failed", "gone-back"];
    recordNotes: readonly ["rehearsal", "no second person"];
    recordPrefixes: {
        readonly 'R-': 'every other ask';
        readonly 'P-': 'a partner';
        readonly 'E-': 'an exception';
        readonly 'INC-': 'an alarm, or a failure of ours';
    };
    exitCodes: {
        readonly 200: 0;
        readonly 202: 10;
        readonly 400: 3;
        readonly 401: 4;
        readonly 403: 5;
        readonly 404: 3;
        readonly 409: 3;
        readonly 422: 6;
        readonly 503: 9;
    };
    failures: readonly [3, 4, 5, 6, 9];
    statements: {
        readonly buildRecord: 'https://slsa.dev/provenance/v1';
        readonly partsList: 'https://spdx.dev/Document/v2.3';
        readonly copy: 'https://pavedroads.dev/evidence/copy/v1';
        readonly ready: 'https://pavedroads.dev/evidence/ready/v1';
        readonly permit: 'https://pavedroads.dev/evidence/permit/v1';
    };
};
/** The kinds of file, as a list. */
export declare const kindNames: ("Agent" | "App" | "Cell" | "Exception" | "Image" | "Partner" | "Path" | "Request" | "Rule" | "RunRecord" | "Team")[];
