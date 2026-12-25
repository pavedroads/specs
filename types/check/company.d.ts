import { Doc } from './read.js';
import { kinds } from '../words.js';
export type Files = Record<string, string>;
export type Kind = keyof typeof kinds;
export type List = 'accounts' | 'strong-accounts' | 'guests' | 'rota' | 'repositories' | 'build-versions' | 'blocked' | 'versions' | 'stand-in';
export type Known = Doc & {
    kind?: Kind | List;
    name: string;
    home: boolean;
    broken: boolean;
};
/** What kind of file stands at a place, and the name it gives. A name that ends in .yml counts too: the check says that nobody reads it. @param {string} file @returns {{ kind: Kind | List, name: string } | undefined} */
export declare function kindOfPlace(file: string): {
    kind: Kind | List;
    name: string;
} | undefined;
/** Every kind of file that stands in here, by its place. @param {Files} files @returns {Set<Kind | List>} */
export declare const kindsIn: (files: Files) => Set<Kind | List>;
/** Does this file belong to us at all? By its place, or because it begins with our apiVersion. @param {string} file @param {string} text */
export declare const isOurs: (file: string, text: string) => boolean;
export declare class Company {
    sees: Set<"Agent" | "App" | "Cell" | "Exception" | "Image" | "Partner" | "Path" | "Request" | "Rule" | "RunRecord" | "Team" | List>;
    /** @type {Known[]} */
    docs: Known[];
    /** @type {Map<string, Map<string, Known>>} */
    byKind: Map<string, Map<string, Known>>;
    /** @param {Files} files @param {Iterable<Kind | List>} [sees] kinds that count as seen, although there is no file yet */
    constructor(files: Files, sees?: Iterable<Kind | List>);
    /** Every file of one kind, by name. @param {Kind | List} kind @returns {Map<string, Known>} */
    all(kind: Kind | List): Map<string, Known>;
    /** @param {Kind | List} kind @param {string} name */
    one(kind: Kind | List, name: string): Known | undefined;
    /** A plain list of org or guardrails, if it is there and can be read. @param {List} kind @returns {Record<string, any> | undefined} */
    list(kind: List): Record<string, any> | undefined;
    /** The day on which an app ended, if org says so. Its name is never given again. @param {string} app @returns {string | undefined} */
    ended(app: string): string | undefined;
    /** Do we see files of this kind at all? Without them nobody can say that a name does not exist. @param {Kind | List} kind */
    knows(kind: Kind | List): boolean;
}
/** The first two lines. Without them nobody knows how to read the rest. @param {Doc} doc @param {string} kind */
export declare function checkBegin(doc: Doc, kind: string): void;
