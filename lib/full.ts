/**
 * The browser cuts what is too long without a word. A picture like a smile counts as two letters, and it never cuts one in half.
 * So with one letter free the field can be full already.
 */
export const isFull = (text: string, most: number) => text.length >= most || (text.length === most - 1 && /[\ud800-\udfff]/.test(text))
