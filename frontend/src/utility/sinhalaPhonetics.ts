/**
 * Sinhala Unicode to Roman (Singlish) phonetic transliteration and matching utility.
 * Supports matching:
 *  1. English text (e.g. "rubber", "Rubber", "ottapalu")
 *  2. Sinhala Unicode text (e.g. "රබර්", "ඔට්ටපාලු", "වී", "පොල් ඉරටු")
 *  3. Sinhala Phonetic / Singlish text (e.g. "rabar" -> "රබර්", "vee"/"wi" -> "වී", "pol iratu" -> "පොල් ඉරටු")
 */

const INDEPENDENT_VOWELS: Record<string, string[]> = {
    අ: ["a"],
    ආ: ["aa", "a"],
    ඇ: ["ae", "a", "e"],
    ඈ: ["aae", "ae", "a"],
    ඉ: ["i"],
    ඊ: ["ee", "i", "ii"],
    උ: ["u"],
    ඌ: ["oo", "u", "uu"],
    ඍ: ["ru", "ri"],
    එ: ["e"],
    ඒ: ["e", "ee", "ei"],
    ඓ: ["ai"],
    ඔ: ["o"],
    ඕ: ["o", "oo"],
    ඖ: ["au", "ou"],
};

const CONSONANTS: Record<string, string[]> = {
    ක: ["k", "c"],
    ඛ: ["kh", "k"],
    ග: ["g"],
    ඝ: ["gh", "g"],
    ඞ: ["ng", "n"],
    ඟ: ["ng", "g"],
    ච: ["ch", "c"],
    ඡ: ["ch", "c"],
    ජ: ["j"],
    ඣ: ["jh", "j"],
    ඤ: ["ny", "kn", "gn"],
    ඥ: ["gn", "gy"],
    ඦ: ["nj", "j"],
    ට: ["t"],
    ඨ: ["th", "t"],
    ඩ: ["d"],
    ඪ: ["dh", "d"],
    ණ: ["n"],
    ඬ: ["nd", "d"],
    ත: ["th", "t"],
    ථ: ["th", "t"],
    ද: ["d", "dh"],
    ධ: ["dh", "d"],
    න: ["n"],
    ඳ: ["nd", "d", "n"],
    ප: ["p"],
    ඵ: ["ph", "p", "f"],
    බ: ["b"],
    භ: ["bh", "b"],
    ම: ["m"],
    ඹ: ["mb", "b"],
    ය: ["y"],
    ර: ["r"],
    ල: ["l"],
    ව: ["w", "v"],
    ශ: ["sh", "s"],
    ෂ: ["sh", "s"],
    ස: ["s"],
    හ: ["h"],
    ළ: ["l"],
    ෆ: ["f", "p"],
};

const VOWEL_SIGNS: Record<string, string[]> = {
    "\u0DCA": [""], // ් (al-lakuna removes inherent 'a')
    "\u0DCF": ["aa", "a"], // ා
    "\u0DD0": ["ae", "a", "e"], // ැ
    "\u0DD1": ["aae", "ae", "a"], // ෑ
    "\u0DD2": ["i"], // ි
    "\u0DD3": ["ee", "i", "ii"], // ී
    "\u0DD4": ["u"], // ු
    "\u0DD6": ["oo", "u", "uu"], // ූ
    "\u0DD8": ["ru", "ri"], // ෘ
    "\u0DD9": ["e"], // ෙ
    "\u0DDA": ["e", "ee", "ei"], // ේ
    "\u0DDB": ["ai"], // ෛ
    "\u0DDC": ["o"], // ො
    "\u0DDD": ["o", "oo"], // ෝ
    "\u0DDE": ["au", "ou"], // ෞ
    "\u0DF2": ["ruu", "ru"], // ෲ
};

const SPECIAL_SIGNS: Record<string, string> = {
    "\u0D82": "n", // ං (anusvara)
    "\u0D83": "h", // ඃ (visarga)
    "\u200D": "", // ZWJ
    "\u200C": "", // ZWNJ
};

/**
 * Converts a Sinhala Unicode string into its primary Roman phonetic string
 * plus a variant string using alternative common Singlish spellings (e.g. v/w, ee/i, t/th).
 */
export function transliterateSinhalaToRoman(sinhalaText: string): string[] {
    if (!sinhalaText) return [];

    const chars = Array.from(sinhalaText);
    let primary = "";
    let alt = "";

    let i = 0;
    while (i < chars.length) {
        const ch = chars[i];

        if (INDEPENDENT_VOWELS[ch]) {
            const variants = INDEPENDENT_VOWELS[ch];
            primary += variants[0];
            alt += variants[variants.length > 1 ? 1 : 0];
            i++;
            continue;
        }

        if (CONSONANTS[ch]) {
            const cVariants = CONSONANTS[ch];
            const cPrimary = cVariants[0];
            const cAlt = cVariants[cVariants.length > 1 ? 1 : 0];

            const next = chars[i + 1];
            if (next && VOWEL_SIGNS[next]) {
                const vVariants = VOWEL_SIGNS[next];
                const vPrimary = vVariants[0];
                const vAlt = vVariants[vVariants.length > 1 ? 1 : 0];
                primary += cPrimary + vPrimary;
                alt += cAlt + vAlt;
                i += 2;
            } else {
                // Inherent vowel 'a'
                primary += cPrimary + "a";
                alt += cAlt + "a";
                i++;
            }
            continue;
        }

        if (SPECIAL_SIGNS[ch] !== undefined) {
            primary += SPECIAL_SIGNS[ch];
            alt += SPECIAL_SIGNS[ch];
            i++;
            continue;
        }

        if (VOWEL_SIGNS[ch]) {
            const vVariants = VOWEL_SIGNS[ch];
            primary += vVariants[0];
            alt += vVariants[vVariants.length > 1 ? 1 : 0];
            i++;
            continue;
        }

        primary += ch.toLowerCase();
        alt += ch.toLowerCase();
        i++;
    }

    return Array.from(new Set([primary.trim(), alt.trim()].filter(Boolean)));
}

/**
 * Normalizes a Latin phonetic string so common Singlish spelling variations
 * (e.g. rabar / raber / rubber, vee / wee / wi / vi, ottapalu / ottapaalu / otapalu)
 * reduce to a consistent phonetic key.
 */
export function normalizePhoneticLatin(input: string): string {
    return input
        .toLowerCase()
        .replace(/v/g, "w")
        .replace(/c(?=[aou])/g, "k")
        .replace(/ch/g, "c")
        .replace(/sh/g, "s")
        .replace(/th/g, "t")
        .replace(/dh/g, "d")
        .replace(/ph/g, "p")
        .replace(/bh/g, "b")
        .replace(/kh/g, "k")
        .replace(/gh/g, "g")
        .replace(/aa+/g, "a")
        .replace(/ae/g, "a")
        .replace(/ee+/g, "i")
        .replace(/ii+/g, "i")
        .replace(/oo+/g, "u")
        .replace(/uu+/g, "u")
        .replace(/er\b/g, "ar")
        .replace(/([bcdfghjklmnpqrstwxyz])\1+/g, "$1")
        .trim();
}

/**
 * Checks whether an item name (e.g. "Rubber | රබර්") matches a user's search query
 * across English, Sinhala Unicode, and Sinhala Phonetic (Singlish).
 */
export function matchesItemPhoneticQuery(
    itemName: string,
    rawQuery: string,
): boolean {
    const query = rawQuery.trim().toLowerCase();
    if (!query) return true;

    const fullLower = itemName.toLowerCase();

    // 1. Direct substring match on full itemName (covers English and Sinhala Unicode)
    if (fullLower.includes(query)) {
        return true;
    }

    const parts = itemName.split("|");
    const englishPart = (parts[0] || "").trim().toLowerCase();
    const sinhalaPart = (parts[1] || parts[0] || "").trim();

    // 2. Transliterate the Sinhala part into Roman phonetics (e.g. "රබර්" -> ["rabar"])
    const romanVariants = transliterateSinhalaToRoman(sinhalaPart);
    const queryNoSpaces = query.replace(/\s+/g, "");

    for (const variant of romanVariants) {
        if (
            variant.includes(query) ||
            variant.replace(/\s+/g, "").includes(queryNoSpaces)
        ) {
            return true;
        }
    }

    // 3. Normalized phonetic comparison (handles Singlish spelling variations)
    const normQuery = normalizePhoneticLatin(query);
    const normQueryNoSpaces = normQuery.replace(/\s+/g, "");

    if (normQuery) {
        for (const variant of romanVariants) {
            const normVariant = normalizePhoneticLatin(variant);
            if (
                normVariant.includes(normQuery) ||
                normVariant.replace(/\s+/g, "").includes(normQueryNoSpaces)
            ) {
                return true;
            }
        }

        if (englishPart) {
            const normEnglish = normalizePhoneticLatin(englishPart);
            if (
                normEnglish.includes(normQuery) ||
                normEnglish.replace(/\s+/g, "").includes(normQueryNoSpaces)
            ) {
                return true;
            }
        }
    }

    return false;
}
