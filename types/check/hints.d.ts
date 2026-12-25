/** What an answer may repeat. Answers stand in public logs, and everything that does not look like a word may be a secret. @param {unknown} value */
export declare const shown: (value: unknown) => string;
/** Fills a sentence with words from a file: tell`${used} is not in this app.` @param {TemplateStringsArray} parts @param {unknown[]} values */
export declare const tell: (parts: TemplateStringsArray, ...values: unknown[]) => string;
/**
 * @param {string} word what somebody wrote
 * @param {Record<string, readonly string[]>} known our words, each with those of other tools
 */
export declare function meant(word: string, known: Record<string, readonly string[]>): string;
/** " Did you mean copies?", or " Leave it out, the platform does it.", or nothing. @param {string} word @param {Record<string, readonly string[]>} known @param {readonly string[]} [leaveOut] */
export declare function didYouMean(word: string, known: Record<string, readonly string[]>, leaveOut?: readonly string[]): string;
/** Nobody knows this app: a guess when it is only a slip of the pen or the name of its repository, and otherwise what to do now. @param {string} who @param {Iterable<string>} apps */
export declare function noApp(who: string, apps: Iterable<string>): string;
/** The nearest name, if it is near enough. @param {string} word @param {readonly string[]} names */
export declare function near(word: string, names: readonly string[]): string;
/** "within: write 500 ms." for 500ms. @param {string} key @param {string} value */
export declare function rightTime(key: string, value: string): string;
/** How many minutes "45 minutes" or "5 years" are. @param {unknown} value @returns {number | undefined} */
export declare function minutes(value: unknown): number | undefined;
