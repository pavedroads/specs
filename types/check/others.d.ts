export type Company = import('./company.js').Company;
export type Known = import('./company.js').Known;
/** @param {string} from @param {string} to  whole days between two days like 2027-03-31 */
export declare const daysBetween: (from: string, to: string) => number;
/** Does this day exist? 2027-02-30 does not. @param {unknown} text */
export declare const isDay: (text: unknown) => boolean;
/** @param {Known} doc @param {Company} [company] */
export declare function checkTeam(doc: Known, company?: Company): void;
/** @param {Known} doc @param {Company | undefined} company @param {string} today */
export declare function checkPartner(doc: Known, company: Company | undefined, today: string): void;
/** @param {Known} doc @param {Company | undefined} company @param {string} today */
export declare function checkException(doc: Known, company: Company | undefined, today: string): void;
/** @param {Known} doc @param {Company} [company] */
export declare function checkImage(doc: Known, company?: Company): void;
/** @param {Known} doc @param {Company | undefined} company @param {string} today */
export declare function checkAgent(doc: Known, company: Company | undefined, today: string): void;
/** @param {Known} doc @param {Company | undefined} company @param {string} today */
export declare function checkRule(doc: Known, company: Company | undefined, today: string): void;
/** @param {Known} doc @param {Company} [company] */
export declare function checkPath(doc: Known, company?: Company): void;
/** @param {Known} doc @param {Company} [company] */
export declare function checkCell(doc: Known, company?: Company): void;
/** @param {Known} doc @param {Company | undefined} company @param {string} today */
export declare function checkList(doc: Known, company: Company | undefined, today: string): void;
