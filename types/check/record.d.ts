export type Known = import('./company.js').Known;
/** @typedef {import('./company.js').Known} Known */
/** The same content gives the same text, whatever the order of its keys. @param {any} value @returns {string} */
export declare function sorted(value: any): string;
/** SHA-256 over an entry as JSON with sorted keys, without its own digest. @param {Record<string, any>} entry */
export declare function digestOf(entry: Record<string, any>): string;
/** The next entry of a record, with its number, the digest of the one before, and its own. @param {Record<string, any>[]} entries @param {{ at: string, who: string, what: string, data: Record<string, any> }} said */
export declare function nextEntry(entries: Record<string, any>[], said: {
    at: string;
    who: string;
    what: string;
    data: Record<string, any>;
}): {
    at: string;
    who: string;
    what: string;
    data: Record<string, any>;
    n: any;
    before: any;
    digest: string;
};
/** Does the chain hold? Gives the number of the first entry that does not fit any more. @param {Record<string, any>[]} entries @returns {number | undefined} */
export declare function brokenAt(entries: Record<string, any>[]): number | undefined;
/** @param {Known} doc */
export declare function checkRecord(doc: Known): void;
