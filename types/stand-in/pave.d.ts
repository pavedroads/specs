#!/usr/bin/env node
export type Call = import('../api/description.js').Call;
export type Asked = {
    method: string;
    path: string;
    headers?: Record<string, string | string[] | undefined>;
    body?: any;
};
export type Answer = {
    status: number;
    body: any;
    headers?: Record<string, string>;
};
export type Caller = {
    name: string;
    kind: 'person' | 'agent' | 'pave-approval' | 'letterbox' | 'task' | 'agents-place' | 'model-door' | 'look-door';
    signedInAt?: number;
    me?: any;
};
export declare class StandIn {
    #private;
    now: () => number;
    until: string | undefined;
    /** Every call that came in, for a test that wants to see what was asked. @type {(Asked & { who?: string })[]} */
    asked: (Asked & {
        who?: string;
    })[];
    /** One answer for a call until somebody takes it away: { release: 'a-serious-flaw' }. @type {Record<string, string>} */
    prefer: Record<string, string>;
    /** @type {Record<string, string>} */
    apps: Record<string, string>;
    /** The repository of each app. A new one gets its name from its type. @type {Record<string, string>} */
    homes: Record<string, string>;
    /** @type {Map<string, { text: string, answer: Answer }>} */
    keys: Map<string, {
        text: string;
        answer: Answer;
    }>;
    /** @type {Map<string, number>} */
    firstSeen: Map<string, number>;
    /** @type {Map<string, number>} */
    turns: Map<string, number>;
    /** Records of this run that no example tells. @type {Map<string, any>} */
    records: Map<string, any>;
    /** @param {{ now?: () => number, until?: string }} [options] until: the last day of this version, once there is a newer one */
    constructor({ now, until }?: {
        now?: () => number;
        until?: string;
    });
    /** @param {Asked} asked @returns {Answer} */
    answer(asked: Asked): Answer;
    /** Listens on this computer only. Port 0 takes a free one. @param {number} [port] @returns {Promise<{ port: number, address: string, close: () => Promise<void> }>} */
    listen(port?: number): Promise<{
        port: number;
        address: string;
        close: () => Promise<void>;
    }>;
}
/** A stand-in that listens already. @param {{ port?: number, now?: () => number, until?: string }} [options] */
export declare function standIn({ port, ...options }?: {
    port?: number;
    now?: () => number;
    until?: string;
}): Promise<StandIn & {
    port: number;
    address: string;
    close: () => Promise<void>;
}>;
