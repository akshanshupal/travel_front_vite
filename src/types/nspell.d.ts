/**
 * Minimal type declarations for `nspell`, which ships no TypeScript types.
 * Only the surface actually used by the offline spell checker is declared.
 */
declare module "nspell" {
    export interface NSpell {
        /** True when the word is spelled correctly. */
        correct(word: string): boolean;
        /** Candidate corrections, most likely first. */
        suggest(word: string): string[];
        /** Adds a word to the in-memory dictionary. */
        add(word: string): NSpell;
        /** Removes a word from the in-memory dictionary. */
        remove(word: string): NSpell;
    }

    export default function nspell(dictionary: {
        aff: string | Uint8Array;
        dic: string | Uint8Array;
    }): NSpell;
}
