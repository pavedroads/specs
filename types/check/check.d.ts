export type Files = import('./company.js').Files;
export type Known = import('./company.js').Known;
export type Remark = {
    file: string;
    line: number;
    message: string;
    about?: string;
    page?: string;
};
export type Said = Remark & {
    follows?: string;
    place?: string;
};
export type Answer = {
    ok: boolean;
    files: number;
    problems: Remark[];
    notes: Remark[];
};
export type Options = {
    today?: string;
};
/** So begins a note about a trouble that stood there already. */
export declare const wrongBefore = "This was wrong before, so it holds nothing up: ";
/** All files of the company at once, each against all others. @param {Files} files @param {Options} [options] @returns {Answer} */
export declare const checkCompany: (files: Files, { today }?: Options) => Answer;
/** One file by itself: what stands in it, and nothing about the others. @param {string} file where it lies, such as product-api-refunds/app.yaml @param {string} text @param {Options} [options] @returns {Answer} */
export declare function checkFile(file: string, text: string, { today }?: Options): Answer;
/**
 * What a change does to the company. It is refused only for a problem that it adds: an old one is a note.
 * @param {Files} before all files as they are on main @param {Files} after the same files with the change @param {Options} [options] @returns {Answer}
 */
export declare function checkChange(before: Files, after: Files, { today }?: Options): Answer;
/**
 * One repository as somebody wants to have it, against all others as they are on main. Of the same app nothing else may lie beside it:
 * for a minute main still has it under the name of before, or already under the new one.
 * @param {Files} main @param {string} repository @param {Files} files  what lies in it now, each file as repository and path @param {Options} [options] @returns {Answer}
 */
export declare function checkRepository(main: Files, repository: string, files: Files, options?: Options): Answer;
