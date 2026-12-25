export type Data = string | Data[] | {
    [key: string]: Data;
};
export type Place = (string | number)[];
export type Remark = {
    line: number;
    message: string;
    place?: string;
    about?: string;
    follows?: string;
};
/** Stands in place of the text when somebody put a link where a file belongs. */
export declare const link = "\0link";
/** One file: its values as text, the line of each, and what was wrong with the reading itself. */
export declare class Doc {
    #private;
    file: string;
    text: string;
    whenEmpty: Data | undefined;
    /** Everybody looks for .yaml only. */
    wrongEnding: boolean;
    /** @type {any} */
    data: any;
    /** @type {Remark[]} */
    problems: Remark[];
    /** @type {Remark[]} */
    notes: Remark[];
    /** @type {Map<string, number>} */
    lines: Map<string, number>;
    /** @param {string} file @param {string} text @param {Data} [whenEmpty] what a file without a value means. Without it an empty file is a mistake. */
    constructor(file: string, text: string, whenEmpty?: Data);
    /** The line of a place, or of the nearest one around it. @param {Place} at */
    line(at: Place): number;
    /** @param {Place} at @param {string} message @param {{ about?: string, follows?: string }} [more] */
    say(at: Place, message: string, more?: {
        about?: string;
        follows?: string;
    }): void;
    /** @param {number} line @param {string} message */
    sayOnLine(line: number, message: string): void;
    /** @param {Place} at @param {string} message @param {{ follows?: string }} [more] */
    note(at: Place, message: string, more?: {
        follows?: string;
    }): void;
}
/** @param {string} text @param {string} [file] */
export declare const read: (text: string, file?: string) => Doc;
