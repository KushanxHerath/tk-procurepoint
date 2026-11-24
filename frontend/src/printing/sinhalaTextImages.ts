/**
 * QZ Tray's HTML renderer cannot shape Sinhala correctly: two-part vowel signs
 * (e.g. "ො" in "පොල්") and al-lakuna conjuncts (e.g. "ඔට්ටපාලු") break apart
 * and print as "ප ොල්" / "ඔට ්ටපාලු".
 *
 * The browser shapes Sinhala perfectly in Canvas 2D `fillText`, so before sending
 * an invoice to QZ Tray we replace every Sinhala word with a small, high-resolution
 * PNG `<img>` of that word. Everything else (layout, Latin text, numbers, logo)
 * stays as normal HTML, so QZ Tray prints the invoice exactly as before.
 */

const SINHALA_RUN_REGEX = /[\u0D80-\u0DFF\u200C\u200D]+/g;
const SINHALA_TEST_REGEX = /[\u0D80-\u0DFF]/;
const SINHALA_FONT_STACK =
    '"Nirmala UI", "Iskoola Pota", "Noto Sans Sinhala", sans-serif';
/** Render words at 4x so they stay sharp on 203/300 dpi printers */
const RENDER_SCALE = 4;

interface WordImage {
    src: string;
    width: number;
    height: number;
    descent: number;
}

function waitForMs(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function renderSinhalaWordImage(
    word: string,
    fontSizePx: number,
    fontWeight: string,
    fontStyle: string,
    color: string,
    cache: Map<string, WordImage>,
): WordImage | null {
    const cacheKey = `${word}|${fontSizePx}|${fontWeight}|${fontStyle}|${color}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    const font = `${fontStyle} ${fontWeight} ${fontSizePx}px ${SINHALA_FONT_STACK}`;

    const measureCanvas = document.createElement("canvas");
    const measureCtx = measureCanvas.getContext("2d");
    if (!measureCtx) return null;
    measureCtx.font = font;
    const metrics = measureCtx.measureText(word);

    const ascent = Math.ceil(
        Math.max(
            metrics.fontBoundingBoxAscent || 0,
            metrics.actualBoundingBoxAscent || 0,
            fontSizePx * 0.9,
        ),
    );
    const descent = Math.ceil(
        Math.max(
            metrics.fontBoundingBoxDescent || 0,
            metrics.actualBoundingBoxDescent || 0,
            fontSizePx * 0.3,
        ),
    );
    const leftOverflow = Math.max(0, Math.ceil(metrics.actualBoundingBoxLeft || 0));
    const width = Math.max(
        1,
        Math.ceil(
            Math.max(
                metrics.width,
                (metrics.actualBoundingBoxRight || 0) + leftOverflow,
            ),
        ) + 1,
    );
    const height = Math.max(1, ascent + descent);

    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width * RENDER_SCALE);
    canvas.height = Math.ceil(height * RENDER_SCALE);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Opaque white background keeps thermal / monochrome drivers from
    // treating transparent pixels as black.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(RENDER_SCALE, RENDER_SCALE);
    ctx.font = font;
    ctx.fillStyle = color || "#111111";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(word, leftOverflow, ascent);

    const image: WordImage = {
        src: canvas.toDataURL("image/png"),
        width,
        height,
        descent,
    };
    cache.set(cacheKey, image);
    return image;
}

/**
 * Returns a copy of the given HTML document string where every Sinhala word
 * has been replaced with an inline PNG image rendered by the browser.
 * Returns the original HTML unchanged if it contains no Sinhala text.
 */
export async function replaceSinhalaTextWithImages(
    htmlContent: string,
): Promise<string> {
    if (!SINHALA_TEST_REGEX.test(htmlContent)) return htmlContent;

    // Make sure the Sinhala font is ready for canvas drawing
    try {
        await document.fonts.load(`16px ${SINHALA_FONT_STACK}`, "පොල්");
        await document.fonts.load(`bold 16px ${SINHALA_FONT_STACK}`, "පොල්");
    } catch {
        // System fonts (Nirmala UI / Iskoola Pota) are available regardless
    }

    // Lay out the invoice in an off-screen iframe so computed font sizes,
    // weights and colours can be read for every Sinhala text run.
    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.tabIndex = -1;
    iframe.style.position = "fixed";
    iframe.style.left = "-10000px";
    iframe.style.top = "0";
    iframe.style.width = "820px";
    iframe.style.height = "1000px";
    iframe.style.border = "0";
    iframe.style.pointerEvents = "none";
    document.body.appendChild(iframe);

    try {
        const doc = iframe.contentDocument;
        if (!doc) return htmlContent;

        doc.open();
        doc.write(htmlContent);
        doc.close();

        for (let i = 0; i < 40 && doc.readyState !== "complete"; i++) {
            await waitForMs(25);
        }

        const view = doc.defaultView || window;
        const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
        const sinhalaTextNodes: Text[] = [];
        let current = walker.nextNode();
        while (current) {
            const textNode = current as Text;
            const parentTag = textNode.parentElement?.tagName;
            if (
                parentTag !== "STYLE" &&
                parentTag !== "SCRIPT" &&
                parentTag !== "TITLE" &&
                SINHALA_TEST_REGEX.test(textNode.data)
            ) {
                sinhalaTextNodes.push(textNode);
            }
            current = walker.nextNode();
        }

        if (sinhalaTextNodes.length === 0) return htmlContent;

        const cache = new Map<string, WordImage>();

        for (const textNode of sinhalaTextNodes) {
            const parent = textNode.parentElement;
            if (!parent) continue;

            const computed = view.getComputedStyle(parent);
            const fontSizePx = parseFloat(computed.fontSize) || 12;
            const fontWeight = computed.fontWeight || "400";
            const fontStyle = computed.fontStyle || "normal";
            const color = computed.color || "#111111";

            const text = textNode.data;
            const fragment = doc.createDocumentFragment();
            let lastIndex = 0;

            for (const match of text.matchAll(SINHALA_RUN_REGEX)) {
                const run = match[0];
                const start = match.index ?? 0;

                if (start > lastIndex) {
                    fragment.appendChild(
                        doc.createTextNode(text.slice(lastIndex, start)),
                    );
                }

                const wordImage = SINHALA_TEST_REGEX.test(run)
                    ? renderSinhalaWordImage(
                          run,
                          fontSizePx,
                          fontWeight,
                          fontStyle,
                          color,
                          cache,
                      )
                    : null;

                if (wordImage) {
                    const img = doc.createElement("img");
                    img.setAttribute("src", wordImage.src);
                    img.setAttribute("alt", run);
                    img.setAttribute("width", String(wordImage.width));
                    img.setAttribute("height", String(wordImage.height));
                    img.setAttribute(
                        "style",
                        `width:${wordImage.width}px;height:${wordImage.height}px;` +
                            `vertical-align:-${wordImage.descent}px;` +
                            "display:inline;border:0;margin:0;padding:0;",
                    );
                    fragment.appendChild(img);
                } else {
                    fragment.appendChild(doc.createTextNode(run));
                }

                lastIndex = start + run.length;
            }

            if (lastIndex < text.length) {
                fragment.appendChild(doc.createTextNode(text.slice(lastIndex)));
            }

            parent.replaceChild(fragment, textNode);
        }

        return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
    } finally {
        iframe.remove();
    }
}
