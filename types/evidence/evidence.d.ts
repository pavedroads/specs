export type Statement = {
    _type: string;
    subject: {
        name: string;
        digest: {
            sha256: string;
        };
    }[];
    predicateType: string;
    predicate: Record<string, any>;
};
export type Expected = {
    statement: 'copy' | 'ready' | 'permit';
    /**
     * what it has to be about: sha256: and 64 characters
     */
    digest: string;
    now?: Date;
    /**
     * somebody asks for production or says yes right now. Only then the date of `ready` is read, never when a program starts.
     */
    deciding?: boolean;
    /**
     * what has to stand in it, such as { app: 'refunds', environment: 'production' }
     */
    same?: Record<string, unknown>;
};
/** What is said about an image, by its name at GitHub: product-api-refunds is ghcr.io/pavedroads/product-api-refunds, and images/java-25 is ghcr.io/pavedroads/images/java-25. @param {{ name: string, digest: string, statement: 'copy' | 'ready' | 'permit', predicate: Record<string, any> }} what @returns {Statement} */
export declare function statementOf({ name, digest, statement, predicate }: {
    name: string;
    digest: string;
    statement: 'copy' | 'ready' | 'permit';
    predicate: Record<string, any>;
}): Statement;
/** Which of the four permits this is. @param {Record<string, any>} predicate */
export declare const kindOfPermit: (predicate: Record<string, any>) => "app" | "look" | "package" | "secret";
/** Every reason why this statement does not count. An empty list: it does. @param {unknown} said @param {Expected} expected @returns {string[]} */
export declare function wrongWith(said: unknown, { statement, digest, now, deciding, same }: Expected): string[];
/** The forms of the three, for whoever makes a page from them. */
export declare const forms: {
    copy: any;
    ready: any;
    permit: any;
};
