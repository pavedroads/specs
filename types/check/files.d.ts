export type Files = import('./company.js').Files;
/** A folder that holds one folder for each repository. @param {string} folder @returns {Files} */
export declare const readCompany: (folder: string) => Files;
/** One repository. Its name decides what kind of file stands where. @param {string} folder @param {string} repository @returns {Files} */
export declare const readRepository: (folder: string, repository: string) => Files;
