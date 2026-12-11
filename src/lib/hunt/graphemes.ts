const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
/** One visible letter/syllable cluster per tile, never a detached combining mark. */
export const huntLetters = (word: string) => Array.from(segmenter.segment(word.normalize('NFC')), part => part.segment);