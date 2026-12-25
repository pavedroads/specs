export type Company = import('./company.js').Company;
export type Known = import('./company.js').Known;
export type Place = import('./read.js').Place;
/** @param {any} value @returns {Record<string, any>} */
export declare const mapOf: (value: any) => Record<string, any>;
/** Did somebody write this key? Never ask with `in`: every map has a `constructor`, although nobody wrote one. @param {any} map @param {string} key */
export declare const has: (map: any, key: string) => boolean;
/** What somebody wrote under a key. @param {any} map @param {string} key */
export declare const under: (map: any, key: string) => any;
/** @param {any} value @returns {string[]} */
export declare const listOf: (value: any) => string[];
/** An app's own file. Without the company we check only what stands in it. @param {Known} doc @param {Company} [company] */
export declare function checkApp(doc: Known, company?: Company): void;
/** The team in a line of org/repositories.yaml: `checkout`, or `{team: checkout, retired: 2027-03-01}`. @param {any} line @returns {string | undefined} */
export declare const teamOfLine: (line: any) => string | undefined;
/** A team by its name, or by the name it had before. @param {Company} company @param {string} name */
export declare const teamOf: (company: Company, name: string) => import("./company.js").Known | undefined;
/** @param {Company} company @param {string} name */
export declare const hasTeam: (company: Company, name: string) => boolean;
/** What is wrong with the five fields of cron, and how many minutes lie between two starts, at least. @param {string} schedule @returns {{ wrong?: string, gap: number }} */
export declare function clock(schedule: string): {
    wrong?: string;
    gap: number;
};
/** Does this app let somebody in? @param {Known} doc @param {string} who */
export declare const opensTo: (doc: Known, who: string) => boolean;
/** Does this app call it? @param {Known} doc @param {string} whom */
export declare const callsIt: (doc: Known, whom: string) => boolean;
/** A way opens when both sides agree. The called side opens first: an open door that nobody uses yet is a note, a call to a closed door is refused. @param {Company} company */
export declare function checkBothSides(company: Company): void;
/** Answers of a called app or partner, for a laptop and for tests. @param {Known} doc @param {Company} [company] */
export declare function checkStandIn(doc: Known, company?: Company): void;
