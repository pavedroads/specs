#!/usr/bin/env node
export type Wrong = {
    call: string;
    says: string;
    at: string[];
};
/** Fields that a form does not name. A form is open, so nothing else would find them. @param {any} form @param {any} value @param {any} [home] @param {string} [at] @returns {string[]} */
export declare function notNamed(form: any, value: any, home?: any, at?: string): string[];
/** Asks one Pave everything. @param {string} address @param {string} pass the pass of one person @returns {Promise<{ asked: number, wrong: Wrong[] }>} */
export declare function against(address: string, pass: string): Promise<{
    asked: number;
    wrong: Wrong[];
}>;
