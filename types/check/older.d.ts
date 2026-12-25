export type Files = Record<string, any>;
/** @typedef {Record<string, any>} Files  each schema and each description by its path, such as contracts/app-file/v1/app.schema.json */
/** Every schema and the API below a folder. @param {string} root @returns {Files} */
export declare function contractsIn(root: string): Files;
/** What the change takes away, in sentences. Nothing: it is a small change. @param {Files} before @param {Files} after @returns {string[]} */
export declare function takenAway(before: Files, after: Files): string[];
export type Whole = {
    doc: any;
    all: Files;
    file: string;
};
export type Part = Whole & {
    node: any;
};
export type Say = (place: string, what: string) => void;
/** What fitted before, and is refused by the check of today: the example company, the records and the signed statements of before. @param {string} root @returns {string[]} */
export declare function refusedNow(root: string): string[];
