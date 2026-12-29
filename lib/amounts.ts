// Finds the amounts of money in a sentence. The trip helper uses it to check the AI: a price
// limit must come from the guest, and a price in an answer must come from our data.

export type Amount = {
  value: number;
  isMoney: boolean; // it says dollars, "$" or another currency, or "a night"
  isLimit: boolean; // a word such as "under" or "budget" belongs to it
  isCount: boolean; // it counts something else, such as guests, nights or beds
  isPercent: boolean;
};

const units = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
  "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const tens = ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const large: Record<string, number> = { k: 1000, thousand: 1000, grand: 1000, hazar: 1000, hazaar: 1000, hundred: 100, lakh: 100_000 };

const word = `(?:${[...units, ...tens, "hundred", "thousand", "grand"].join("|")})`;
const written = `(?:a[\\s-]+(?=hundred|thousand|grand))?${word}(?:(?:[\\s-]+and)?[\\s-]+${word})*`;
const amount = new RegExp(
  `(?<![\\w.])(?:(?<digits>\\d+(?:\\.\\d+)?)(?:\\s*(?<large>k|thousand|grand|hazaa?r|hundred|lakh)\\b)?|(?<written>${written})\\b)`,
  "gi",
);

const currency = "dollars?|bucks?|usd|us\\$|euros?|eur|pounds?|gbp|rupees?|rupay|rs|pkr|inr|aed|dirhams?|riyals?|sar|ڈالر|روپے|डॉलर";
const moneyBefore = new RegExp(`(?:[$€£₨₹]|\\b(?:usd|eur|gbp|pkr|inr|aed|sar|rs)\\.?)\\s*$`, "i");
const moneyAfter = new RegExp(`^\\s*(?:[$€£₨₹]|(?:${currency})(?![\\p{L}])|(?:a|per|each|every)\\s+night\\b|/\\s*night\\b|nightly\\b)`, "iu");
const limitBefore =
  /\b(?:under|below|over|above|within|max(?:imum)?|min(?:imum)?|up to|less than|more than|cheaper than|at (?:most|least)|no more than|not more than|starting (?:at|from)|budget|price|cost|costs|spend|pay|between|from|around|about|only)(?:\s+(?:is|of|to|the|a|an|my|our|for|limit|price|budget|around|about|only|just))*\W*$/i;
const limitAfter = /^\s*(?:max(?:imum)?|min(?:imum)?|budget|or (?:less|more|cheaper|under|below)|tops|limit|total|in total)\b/i;
const percentAfter = /^\s*(?:%|percent\b)/i;
// Things that guests count. Some small words may stand in between, such as "2 small kids".
const things = [
  "guests?|people|persons?|adults?|kids?|child(?:ren)?|infants?|bab(?:y|ies)|toddlers?|friends?|couples?|men|women|boys?|girls?|members?|travell?ers?|of us|pax|dogs?|cats?|pets?",
  "nights?|days?|weeks?|months?|years?|hours?|hrs?|minutes?|mins?|km|kilomet(?:er|re)s?|miles?|m2|sqm|am|pm|o'clock",
  "beds?|bedrooms?|rooms?|bathrooms?|baths?|floors?|homes?|houses?|hotels?|villas?|cabins?|cottages?|apartments?|flats?|places?|options?|stars?|star|reviews?",
  "log(?:on)?|afraad|mehma+n|bach+[eya]y?|raat(?:ein|en|on)?|din|kamr[ea]y?",
  "personnes?|personas?|personen|noches?|nuits?|nächte",
  "افراد|لوگ|مہمان|بچے|بچوں|رات|راتیں|راتوں|دن|کمرے|लोग|मेहमान|बच्चे|रात|रातें|दिन|कमरे",
].join("|");
const countAfter = new RegExp(`^[\\s-]*(?:(?:small|young|little|more|other|adult|grown|single|double|king|queen|sofa|twin|big|separate|or \\d+)\\s+)?(?:${things})(?![\\p{L}])`, "iu");

const month = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const day = "\\d{1,2}(?:st|nd|rd|th)?";
const more = `(?:\\s*(?:-|–|to|until|till|and)\\s*(?:${month}\\s+)?${day}(?![\\d]))?`;
const dates = new RegExp(
  `\\b20\\d{2}-\\d{2}-\\d{2}\\b|\\b\\d{1,2}[/.]\\d{1,2}[/.](?:20)?\\d{2}\\b|\\b${month}\\s+${day}${more}\\b|\\b${day}${more}\\s*(?:of\\s+)?${month}(?![a-z])|\\b\\d{1,2}(?:st|nd|rd|th)\\b`,
  "gi",
);

// "1,500" becomes 1500, and Urdu digits become normal ones.
export const plainDigits = (text: string) =>
  text
    .replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .replace(/(\d)[,\u066C](?=\d{3})/g, "$1");

export function readAmounts(sentence: string): Amount[] {
  const text = plainDigits(sentence).replace(dates, " ");
  return [...text.matchAll(amount)].map((match) => {
    const { digits, large: size, written } = match.groups!;
    const before = text.slice(0, match.index);
    const after = text.slice(match.index + match[0].length);
    return {
      value: digits ? Number(digits) * (size ? large[size.toLowerCase()] : 1) : readWritten(written),
      isMoney: moneyBefore.test(before) || moneyAfter.test(after),
      isLimit: limitBefore.test(before) || limitAfter.test(after),
      isCount: countAfter.test(after),
      isPercent: percentAfter.test(after),
    };
  });
}

// "one thousand two hundred and fifty" is 1250. "One fifty" is 150, the way people say prices.
function readWritten(text: string) {
  let total = 0;
  let current = 0;
  for (const part of text.toLowerCase().split(/[\s-]+/)) {
    if (part === "hundred") current = (current || 1) * 100;
    else if (part === "thousand" || part === "grand") {
      total += (current || 1) * 1000;
      current = 0;
    } else if (tens.includes(part)) {
      const value = (tens.indexOf(part) + 2) * 10;
      current = current > 0 && current < 20 ? current * 100 + value : current + value;
    } else if (units.includes(part)) current += units.indexOf(part);
  }
  return total + current;
}
