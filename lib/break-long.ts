const longest = 28; // letters. The widest ones, such as W, still fit in half a page of the PDF

// Puts a very long word, such as an email address, on more than one line. An email goes to
// the next line before its "@" when that is enough. The PDF would let it run into the text beside it.
export function breakLong(text: string) {
  return text
    .split(" ")
    .map((word) => (word.length <= longest ? word : word.split(/(?=@)/).flatMap((part) => part.match(/.{1,28}/g) ?? []).join("\n")))
    .join(" ");
}
