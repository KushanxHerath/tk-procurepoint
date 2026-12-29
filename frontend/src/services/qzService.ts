import * as qz from "qz-tray";
import { replaceSinhalaTextWithImages } from "../printing/sinhalaTextImages";

const API_BASE = "http://localhost:5000/api";

let cachedCertPem: string | null = null;
let securityConfigured = false;
const statusListeners = new Set<(connected: boolean) => void>();

function notifyListeners(connected: boolean) {
    statusListeners.forEach((fn) => fn(connected));
}

export function onQzConnectionChange(
    listener: (connected: boolean) => void,
): () => void {
    statusListeners.add(listener);
    return () => {
        statusListeners.delete(listener);
    };
}

export function isQzConnected(): boolean {
    return qz.websocket.isActive();
}

export async function fetchQzCertificate(): Promise<string> {
    if (cachedCertPem) return cachedCertPem;
    const res = await fetch(`${API_BASE}/qz/certificate`);
    if (!res.ok) {
        throw new Error("Failed to fetch QZ Tray certificate from backend.");
    }
    cachedCertPem = await res.text();
    return cachedCertPem;
}

export async function signQzMessage(toSign: string): Promise<string> {
    const res = await fetch(`${API_BASE}/qz/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toSign }),
    });
    if (!res.ok) {
        throw new Error("Failed to sign QZ Tray payload.");
    }
    const data = await res.json();
    return data.signature;
}

function configureQzSecurity() {
    if (securityConfigured) return;
    securityConfigured = true;

    qz.security.setCertificatePromise(
        (resolve: (cert: string) => void, reject: (err: any) => void) => {
            fetchQzCertificate().then(resolve).catch(reject);
        },
    );

    qz.security.setSignatureAlgorithm("SHA512");

    qz.security.setSignaturePromise((toSign: string) => {
        return (
            resolve: (sig: string) => void,
            reject: (err: any) => void,
        ) => {
            signQzMessage(toSign).then(resolve).catch(reject);
        };
    });

    qz.websocket.setClosedCallbacks(() => {
        notifyListeners(false);
    });

    qz.websocket.setErrorCallbacks(() => {
        notifyListeners(false);
    });
}

/**
 * Connects to QZ Tray using the official qz-tray SDK and signed certificate handshake.
 */
export async function connectToQzTray(): Promise<boolean> {
    configureQzSecurity();

    if (isQzConnected()) {
        notifyListeners(true);
        return true;
    }

    try {
        await qz.websocket.connect({ retries: 1, delay: 1 });
        notifyListeners(true);
        return true;
    } catch {
        notifyListeners(false);
        return false;
    }
}

export function disconnectQzTray() {
    if (isQzConnected()) {
        qz.websocket.disconnect().catch(() => {
            // ignore
        });
        notifyListeners(false);
    }
}

export async function getQzVersion(): Promise<string> {
    if (!isQzConnected()) {
        const ok = await connectToQzTray();
        if (!ok) throw new Error("QZ Tray is not running or unreachable.");
    }
    const version = await qz.api.getVersion();
    return String(version || "2.3.0");
}

export async function getQzPrinters(): Promise<string[]> {
    if (!isQzConnected()) {
        const ok = await connectToQzTray();
        if (!ok) throw new Error("QZ Tray is not running or unreachable.");
    }
    const result = await qz.printers.find();
    if (Array.isArray(result)) {
        return result.map(String);
    }
    if (typeof result === "string" && result.trim()) {
        return [result.trim()];
    }
    return [];
}

export async function getQzDefaultPrinter(): Promise<string> {
    if (!isQzConnected()) {
        const ok = await connectToQzTray();
        if (!ok) throw new Error("QZ Tray is not running or unreachable.");
    }
    try {
        const result = await qz.printers.getDefault();
        return typeof result === "string" ? result : "";
    } catch {
        return "";
    }
}

/**
 * Converts relative or local image URLs in HTML to inline Base64 data URIs
 * so QZ Tray's offline HTML renderer can display logos reliably.
 */
async function inlineImagesAsBase64(html: string): Promise<string> {
    const imgSrcRegex = /(<img\b[^>]*\bsrc=["'])([^"']+)(["'][^>]*>)/gi;
    const matches = Array.from(html.matchAll(imgSrcRegex));
    if (matches.length === 0) return html;

    let result = html;
    for (const match of matches) {
        const [fullMatch, prefix, src, suffix] = match;
        if (src.startsWith("data:")) continue;

        try {
            const resolvedUrl = new URL(src, window.location.origin).href;
            const response = await fetch(resolvedUrl);
            if (!response.ok) continue;

            const blob = await response.blob();
            const dataUri = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(String(reader.result));
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });

            result = result.replace(fullMatch, `${prefix}${dataUri}${suffix}`);
        } catch {
            // Keep original src if fetching fails
        }
    }

    return result;
}

export interface PrintDocumentNamingOptions {
    pdfBaseName?: string;
    pdfFileName?: string;
}

function isMicrosoftPrintToPdf(printerName: string): boolean {
    return /^microsoft\s+print\s+to\s+pdf$/i.test((printerName || "").trim());
}

async function prepareMicrosoftPdfFilename(
    fileName: string,
    timeoutSeconds = 20,
): Promise<void> {
    if (!fileName) return;
    try {
        await fetch(`${API_BASE}/qz/prepare-pdf-filename`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fileName, timeoutSeconds }),
        });
    } catch {
        // Non-fatal helper if backend watcher is unavailable
    }
}

/**
 * Sends an HTML document to QZ Tray for direct silent printing without a dialog box.
 */
export async function printHtmlViaQzTray(
    htmlContent: string,
    printerName?: string,
    naming?: PrintDocumentNamingOptions,
): Promise<void> {
    if (!isQzConnected()) {
        const ok = await connectToQzTray();
        if (!ok) {
            throw new Error("QZ Tray is not running or unreachable.");
        }
    }

    let targetPrinter = (printerName || "").trim();
    if (!targetPrinter) {
        targetPrinter = await getQzDefaultPrinter();
    }
    if (!targetPrinter) {
        const all = await getQzPrinters();
        targetPrinter = all[0] || "";
    }
    if (!targetPrinter) {
        throw new Error("No printer available in QZ Tray.");
    }

    const htmlWithEmbeddedImages = await inlineImagesAsBase64(htmlContent);

    // QZ Tray cannot shape Sinhala (vowel signs / al-lakuna split apart),
    // so Sinhala words are swapped for browser-rendered inline images.
    let htmlForQz = htmlWithEmbeddedImages;
    try {
        htmlForQz = await replaceSinhalaTextWithImages(htmlWithEmbeddedImages);
    } catch (sinhalaErr) {
        console.warn("Sinhala text-to-image conversion failed:", sinhalaErr);
    }

    const targetIsMsPdf = isMicrosoftPrintToPdf(targetPrinter);
    const desiredPdfFileName = naming?.pdfFileName || "";

    if (targetIsMsPdf && desiredPdfFileName) {
        await prepareMicrosoftPdfFilename(desiredPdfFileName, 20);
    }

    const config = qz.configs.create(targetPrinter, {
        colorType: "color",
        copies: 1,
        density: 450,
        duplex: false,
        encoding: "UTF-8",
        interpolation: "bicubic",
        jobName: desiredPdfFileName || "TK ProcurePoint Invoice",
        margins: { top: 0, right: 0, bottom: 0, left: 0 },
        rasterize: false,
        rotation: 0,
        scaleContent: true,
        units: "mm",
    });

    const data: qz.PrintData[] = [
        {
            type: "pixel",
            format: "html",
            flavor: "plain",
            data: htmlForQz,
        },
    ];

    await qz.print(config, data);
}

/**
 * Fallback: Opens the browser's native print dialog for the rendered HTML invoice.
 */
export function printHtmlViaBrowserDialog(
    htmlContent: string,
    naming?: PrintDocumentNamingOptions,
): void {
    const existingFrame = document.getElementById("tk-print-fallback-iframe");
    if (existingFrame) {
        existingFrame.remove();
    }

    if (naming?.pdfFileName) {
        void prepareMicrosoftPdfFilename(naming.pdfFileName, 30);
    }

    const iframe = document.createElement("iframe");
    iframe.id = "tk-print-fallback-iframe";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.visibility = "hidden";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
        return;
    }

    doc.open();
    doc.write(htmlContent);
    doc.close();

    let printed = false;
    const triggerPrint = () => {
        if (printed) return;
        printed = true;
        const previousTitle = document.title;
        if (naming?.pdfBaseName) {
            document.title = naming.pdfBaseName;
        }
        const restoreTitle = () => {
            if (naming?.pdfBaseName && document.title === naming.pdfBaseName) {
                document.title = previousTitle;
            }
        };
        try {
            window.addEventListener("afterprint", restoreTitle, { once: true });
            iframe.contentWindow?.addEventListener("afterprint", restoreTitle, {
                once: true,
            });
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
        } catch (err) {
            console.error("Browser print dialog error:", err);
        } finally {
            setTimeout(restoreTitle, 1500);
        }
    };

    iframe.onload = () => {
        setTimeout(triggerPrint, 180);
    };

    setTimeout(triggerPrint, 500);
}
