export type Doc = {
    data: any;
    say: (at: Place, message: string, more?: {
        about?: string;
    }) => void;
};
export type Place = import('./read.js').Place;
/** Every schema by its short name: app, cell, team. @type {Record<string, any>} */
export declare const schemas: Record<string, any>;
/** Adds a schema that lies elsewhere, such as the form of an ask in Pave's API. @param {any} schema */
export declare function addSchema(schema: any): any;
/**
 * Checks one document against a schema, and puts what is wrong into the document.
 * @param {Doc} doc @param {string | Record<string, any>} name one of `schemas`, or a schema that was added
 */
export declare function checkSchema(doc: Doc, name: string | Record<string, any>): void;
