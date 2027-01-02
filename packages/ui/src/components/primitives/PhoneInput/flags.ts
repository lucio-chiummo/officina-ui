import { defaultCountries, parseCountry } from 'react-international-phone';

/** `us` → 🇺🇸. Each letter has its own code point, and a pair of them is a flag. */
const emojiFlag = (iso2: string) =>
  String.fromCodePoint(...[...iso2].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 97));

/**
 * The flags of every country, as the emoji of the system. Without these, the library loads a picture
 * per country from a CDN. It takes only addresses of pictures, so each emoji sits in a small one.
 * Windows has no flags and shows the two letters, in a grey that reads on light and dark.
 */
export const flags = /* @__PURE__ */ defaultCountries.map((country) => {
  const { iso2 } = parseCountry(country);
  // Short, and with few escapes: server-rendered HTML holds the whole list.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><text x="12" y="18" font-family="sans-serif" font-size="18" fill="#767676" text-anchor="middle">${emojiFlag(iso2)}</text></svg>`;
  return { iso2, src: `data:image/svg+xml,${svg.replace(/[<>"#]/g, encodeURIComponent)}` };
});
