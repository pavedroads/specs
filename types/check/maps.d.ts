/** @param {any} value @returns {value is Record<string, any>} */
export declare const isMap: (value: any) => value is Record<string, any>;
/** @param {any} value @returns {Record<string, any>} */
export declare const mapOf: (value: any) => Record<string, any>;
/** Did somebody write this key? Never ask with `in`: every map has a `constructor`, although nobody wrote one. @param {any} map @param {string} key */
export declare const has: (map: any, key: string) => boolean;
/** What somebody wrote under a key. @param {any} map @param {string} key */
export declare const under: (map: any, key: string) => any;
/** @param {any} value @returns {string[]} */
export declare const listOf: (value: any) => string[];
