const crypto = require("crypto");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

let activePdfWatcherProc = null;

const CERTS_DIR = path.join(__dirname, "..", "certs");
const CERT_PATH = path.join(CERTS_DIR, "qz-public-cert.pem");
const KEY_PATH = path.join(CERTS_DIR, "qz-private-key.pem");

/* ---------- Pure Node.js ASN.1 DER Helpers for Self-Signed X.509 Certificate ---------- */

function encodeLength(len) {
    if (len < 128) return Buffer.from([len]);
    const bytes = [];
    let temp = len;
    while (temp > 0) {
        bytes.unshift(temp & 0xff);
        temp >>= 8;
    }
    return Buffer.from([0x80 | bytes.length, ...bytes]);
}

function derTag(tag, contentBuf) {
    return Buffer.concat([
        Buffer.from([tag]),
        encodeLength(contentBuf.length),
        contentBuf,
    ]);
}

function derSequence(...items) {
    return derTag(0x30, Buffer.concat(items));
}

function derSet(...items) {
    return derTag(0x31, Buffer.concat(items));
}

function derInteger(buf) {
    let b = Buffer.isBuffer(buf) ? buf : Buffer.from([buf]);
    if (b[0] & 0x80) {
        b = Buffer.concat([Buffer.from([0x00]), b]);
    }
    return derTag(0x02, b);
}

function derBitString(buf) {
    return derTag(0x03, Buffer.concat([Buffer.from([0x00]), buf]));
}

function derOctetString(buf) {
    return derTag(0x04, buf);
}

function derNull() {
    return Buffer.from([0x05, 0x00]);
}

function derOid(oidStr) {
    const parts = oidStr.split(".").map((n) => parseInt(n, 10));
    const bytes = [40 * parts[0] + parts[1]];
    for (let i = 2; i < parts.length; i++) {
        let v = parts[i];
        if (v === 0) {
            bytes.push(0);
            continue;
        }
        const sub = [];
        while (v > 0) {
            sub.unshift(v & 0x7f);
            v = Math.floor(v / 128);
        }
        for (let j = 0; j < sub.length - 1; j++) {
            sub[j] |= 0x80;
        }
        bytes.push(...sub);
    }
    return derTag(0x06, Buffer.from(bytes));
}

function derUtf8String(str) {
    return derTag(0x0c, Buffer.from(str, "utf8"));
}

function derPrintableString(str) {
    return derTag(0x13, Buffer.from(str, "ascii"));
}

function derUtcTime(dateStr) {
    return derTag(0x17, Buffer.from(dateStr, "ascii"));
}

function derExplicit(tagNum, innerBuf) {
    return derTag(0xa0 | tagNum, innerBuf);
}

function buildDistinguishedName() {
    const attr = (oid, val, isCountry = false) =>
        derSet(
            derSequence(
                derOid(oid),
                isCountry ? derPrintableString(val) : derUtf8String(val),
            ),
        );

    return derSequence(
        attr("2.5.4.6", "LK", true), // C=LK
        attr("2.5.4.10", "TK Hardware ProcurePoint"), // O=TK Hardware ProcurePoint
        attr("2.5.4.11", "Procurement POS"), // OU=Procurement POS
        attr("2.5.4.3", "localhost"), // CN=localhost
    );
}

function generateSelfSignedCertAndKey() {
    const { publicKey: spkiDer, privateKey: privateKeyPem } =
        crypto.generateKeyPairSync("rsa", {
            modulusLength: 2048,
            publicKeyEncoding: { type: "spki", format: "der" },
            privateKeyEncoding: { type: "pkcs8", format: "pem" },
        });

    // SHA256withRSA algorithm identifier (1.2.840.113549.1.1.11)
    const sha256WithRSA = derSequence(
        derOid("1.2.840.113549.1.1.11"),
        derNull(),
    );

    const version = derExplicit(0, derInteger(2)); // v3
    const serial = derInteger(crypto.randomBytes(12));
    const name = buildDistinguishedName();
    const validity = derSequence(
        derUtcTime("240101000000Z"),
        derUtcTime("391231235959Z"),
    );

    // BasicConstraints (CA:FALSE) & KeyUsage (digitalSignature | keyEncipherment)
    const basicConstraintsExt = derSequence(
        derOid("2.5.29.19"),
        derOctetString(derSequence()),
    );
    const extensions = derExplicit(3, derSequence(basicConstraintsExt));

    const tbsCertificate = derSequence(
        version,
        serial,
        sha256WithRSA,
        name,
        validity,
        name,
        spkiDer,
        extensions,
    );

    const signature = crypto.sign("sha256", tbsCertificate, privateKeyPem);
    const certDer = derSequence(
        tbsCertificate,
        sha256WithRSA,
        derBitString(signature),
    );

    const b64 = certDer.toString("base64");
    const lines = b64.match(/.{1,64}/g) || [];
    const certPem = `-----BEGIN CERTIFICATE-----\n${lines.join("\n")}\n-----END CERTIFICATE-----\n`;

    return { certPem, privateKeyPem };
}

function ensureQzCredentials() {
    if (!fs.existsSync(CERTS_DIR)) {
        fs.mkdirSync(CERTS_DIR, { recursive: true });
    }

    if (fs.existsSync(CERT_PATH) && fs.existsSync(KEY_PATH)) {
        return {
            certPem: fs.readFileSync(CERT_PATH, "utf8"),
            privateKeyPem: fs.readFileSync(KEY_PATH, "utf8"),
        };
    }

    const { certPem, privateKeyPem } = generateSelfSignedCertAndKey();
    fs.writeFileSync(CERT_PATH, certPem, "utf8");
    fs.writeFileSync(KEY_PATH, privateKeyPem, "utf8");
    return { certPem, privateKeyPem };
}

// GET /api/qz/certificate
function getQzCertificate(req, res) {
    try {
        const { certPem } = ensureQzCredentials();
        if (req.query.download === "1") {
            res.setHeader(
                "Content-Disposition",
                'attachment; filename="tk-procurepoint-qz-cert.pem"',
            );
        }
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        return res.status(200).send(certPem);
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}

// POST /api/qz/sign
function signQzPayload(req, res) {
    try {
        const toSign = req.body?.toSign ?? req.query?.request;
        if (!toSign || typeof toSign !== "string") {
            return res.status(400).json({
                success: false,
                message: "Missing payload 'toSign' for QZ signature.",
            });
        }

        const { privateKeyPem } = ensureQzCredentials();
        const signer = crypto.createSign("SHA512");
        signer.update(toSign);
        signer.end();

        const signature = signer.sign(privateKeyPem, "base64");
        return res.status(200).json({
            success: true,
            signature,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}

// POST /api/qz/prepare-pdf-filename
// Pre-fills Windows' "Save Print Output As" dialog opened by "Microsoft Print to PDF"
// with `${billId}-${isOriginal ? "original" : "duplicate"}.pdf`.
function preparePdfSaveFilename(req, res) {
    try {
        const rawName = String(req.body?.fileName || "")
            .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
            .trim();

        if (!rawName) {
            return res.status(400).json({
                success: false,
                message: "Missing fileName.",
            });
        }

        const safeFileName = /\.pdf$/i.test(rawName)
            ? rawName
            : `${rawName}.pdf`;

        const timeoutSec = Math.max(
            5,
            Math.min(45, Number(req.body?.timeoutSeconds) || 20),
        );

        if (process.platform === "win32") {
            if (activePdfWatcherProc && !activePdfWatcherProc.killed) {
                try {
                    activePdfWatcherProc.kill();
                } catch {
                    // ignore
                }
                activePdfWatcherProc = null;
            }

            const escapedPsLiteral = safeFileName.replace(/'/g, "''");
            const psScript = `
$ErrorActionPreference = 'SilentlyContinue'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
$target = '${escapedPsLiteral}'
$deadline = (Get-Date).AddSeconds(${timeoutSec})
$root = [System.Windows.Automation.AutomationElement]::RootElement
$dlgCond = New-Object System.Windows.Automation.AndCondition(
    (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ClassNameProperty, '#32770')),
    (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Save Print Output As'))
)
$editCond = New-Object System.Windows.Automation.AndCondition(
    (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Edit)),
    (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::AutomationIdProperty, '1001'))
)
while ((Get-Date) -lt $deadline) {
    $dlg = $root.FindFirst([System.Windows.Automation.TreeScope]::Children, $dlgCond)
    if ($null -ne $dlg) {
        $edit = $dlg.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $editCond)
        if ($null -ne $edit) {
            $vp = $null
            if ($edit.TryGetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern, [ref]$vp)) {
                $curr = [string]$vp.Current.Value
                if ([string]::IsNullOrWhiteSpace($curr) -or $curr -eq '*.pdf') {
                    $vp.SetValue($target)
                    $edit.SetFocus()
                }
                break
            }
        }
    }
    Start-Sleep -Milliseconds 120
}
`.trim();

            const encoded = Buffer.from(psScript, "utf16le").toString("base64");
            const child = spawn(
                "powershell.exe",
                [
                    "-NoProfile",
                    "-NonInteractive",
                    "-WindowStyle",
                    "Hidden",
                    "-EncodedCommand",
                    encoded,
                ],
                {
                    detached: false,
                    stdio: "ignore",
                    windowsHide: true,
                },
            );
            child.unref();
            activePdfWatcherProc = child;
            child.on("exit", () => {
                if (activePdfWatcherProc === child) {
                    activePdfWatcherProc = null;
                }
            });
        }

        return res.status(200).json({
            success: true,
            fileName: safeFileName,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}

module.exports = {
    getQzCertificate,
    signQzPayload,
    preparePdfSaveFilename,
    ensureQzCredentials,
};
