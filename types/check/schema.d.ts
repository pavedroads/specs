export type Doc = import('./read.js').Doc;
export type Place = import('./read.js').Place;
/** Every schema by its short name: app, cell, team. @type {Record<string, any>} */
export declare const schemas: Record<string, any>;
/**
 * Checks one document against a schema, and puts what is wrong into the document.
 * @param {Doc} doc @param {string} name
 */
export declare function checkSchema(doc: Doc, name: string): void;
