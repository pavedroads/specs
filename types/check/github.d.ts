export type Files = import('./company.js').Files;
/** GitHub did not answer, or not in the way we know. It is not the fault of whoever asked. */
export declare class Unreadable extends Error {
}
/** The files of a packed repository, without the folder that GitHub puts around them. @param {Uint8Array} packed @returns {Files} */
export declare function unpack(packed: Uint8Array): Files;
/**
 * Everything on main that a check compares with: teams, partners, rules, images, agents, paths, cells and every app.yaml.
 * @param {typeof fetch} [ask] @param {number[]} [waits] @returns {Promise<Files>}
 */
export declare function companyOnMain(ask?: typeof fetch, waits?: number[]): Promise<Files>;
