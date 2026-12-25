/** What stands in a text that must not be kept: "a card number", or nothing. The text itself is never repeated. @param {string} text @returns {string | undefined} */
export declare function privateIn(text: string): string | undefined;
/** The sentence for whoever wrote it. @param {string} text @returns {string | undefined} */
export declare const tooMuchIn: (text: string) => string | undefined;
