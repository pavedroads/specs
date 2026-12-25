export type Call = {
    method: string;
    path: string;
    form: RegExp;
    names: string[];
    operation: Record<string, any>;
};
export type Example = {
    status: number;
    name: string;
    value: any;
    when?: 'never' | Record<string, string>;
    would: boolean;
};
/** The whole file, as it is written. @type {Record<string, any>} */
export declare const description: Record<string, any>;
/** One form by its name, such as NewApp, as a JSON Schema that stands alone. @param {string} name @returns {any} */
export declare function formOf(name: string): any;
/** @param {any} part @returns {any} the part that a `$ref` inside the file leads to */
export declare const follow: (part: any) => any;
/** @param {any} schema @returns {string} the name of a form: App */
export declare const nameOfForm: (schema: any) => string;
/** Every call, with a pattern for its address. @type {Call[]} */
export declare const calls: Call[];
/** The call behind an address, and the words in it: { app: 'refunds' }. @param {string} method @param {string} path @returns {{ call: Call, words: Record<string, string> } | undefined} */
export declare function callFor(method: string, path: string): {
    call: Call;
    words: Record<string, string>;
} | undefined;
/** Everything that is wrong with what somebody sent, as sentences for them. An empty list: it fits. @param {Call} call @param {unknown} body @returns {string[]} */
export declare function wrongWithAsk({ operation }: Call, body: unknown): string[];
/** Every example of a call, with its answer code. @param {Record<string, any>} operation @returns {Example[]} */
export declare const examplesOf: (operation: Record<string, any>) => Example[];
