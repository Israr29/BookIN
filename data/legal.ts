// What only the owner of BookIN knows. The privacy, terms, cookies and cancellation pages
// show these. Leave a line empty ("") until you are sure: the pages then say that the
// detail is missing, and mark themselves as a draft.
export const legal = {
  updatedOn: "December 29, 2026", // change it when the text of a page changes
  owner: "Israr Ahmed", // your full name, or your company's name
  email: "im.israrahmed29@gmail.com", // where guests can write to you
  countries: "guests in Pakistan", // who BookIN is for, such as "guests in Pakistan"
  law: "Pakistan", // the country whose law counts, such as "Pakistan"
  replyTime: "within 7 days", // how fast you answer, such as "within 7 days"
  keepAccounts: "until you ask us to delete them", // how long you keep accounts and bookings, such as "until you ask us to delete them"
  keepBackups: "deleted after 3 months", // how long you keep the files from "npm run backup", such as "deleted after 3 months"
};

export type LegalDetail = Exclude<keyof typeof legal, "updatedOn">;

export const missingNames: Record<LegalDetail, string> = {
  owner: "the owner's name",
  email: "a contact email",
  countries: "the countries BookIN is for",
  law: "the country whose law counts",
  replyTime: "how fast we answer",
  keepAccounts: "how long we keep accounts and bookings",
  keepBackups: "how long we keep backups",
};

// Also used by the footer.
export const legalPages = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Cookies", href: "/cookies" },
  { label: "Cancellation and refunds", href: "/cancellation" },
] as const;
