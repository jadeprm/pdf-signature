/**
 * On-device PDF encryption (AES-256) and password removal powered by qpdf WASM.
 *
 * Security rules:
 * - Runs strictly in-browser (or Node tests); PDF bytes and passwords never leave the device.
 * - `unlockPdf` ALWAYS requires the user's password; it never bypasses or cracks encryption.
 */

export interface ProtectPdfOptions {
  userPassword: string;
  ownerPassword?: string;
  allowPrint?: boolean;
  allowCopy?: boolean;
  allowModify?: boolean;
  wasmUrl?: string;
}

export interface UnlockPdfOptions {
  password: string;
  wasmUrl?: string;
}

interface QpdfRuntime {
  callMain: (args: string[]) => number;
  FS: {
    writeFile: (path: string, data: Uint8Array) => void;
    readFile: (path: string) => Uint8Array;
    unlink: (path: string) => void;
  };
}

type QpdfFactory = (opts: {
  locateFile: (file: string) => string;
  noInitialRun?: boolean;
  print?: (s: string) => void;
  printErr?: (s: string) => void;
}) => Promise<QpdfRuntime>;

async function loadQpdf(wasmUrl?: string): Promise<{
  qpdf: QpdfRuntime;
  stderr: string[];
}> {
  const mod = (await import("@neslinesli93/qpdf-wasm")) as unknown as {
    default?: QpdfFactory;
  } & QpdfFactory;
  const factory: QpdfFactory =
    typeof mod.default === "function" ? mod.default : (mod as unknown as QpdfFactory);

  const stderr: string[] = [];
  const qpdf = await factory({
    noInitialRun: true,
    locateFile: (file: string) => {
      if (wasmUrl) return wasmUrl;
      if (typeof window !== "undefined" || typeof self !== "undefined") {
        return `/qpdf/${file}`;
      }
      return file;
    },
    print: () => {},
    printErr: (s: string) => {
      stderr.push(String(s));
    },
  });

  return { qpdf, stderr };
}

function safeUnlink(qpdf: QpdfRuntime, path: string) {
  try {
    qpdf.FS.unlink(path);
  } catch {
    // ignore missing temp files
  }
}

export async function protectPdf(
  input: Uint8Array,
  options: ProtectPdfOptions
): Promise<Uint8Array> {
  const userPw = options.userPassword;
  if (!userPw || userPw.length === 0) {
    throw new Error("PASSWORD_REQUIRED");
  }
  const ownerPw = options.ownerPassword && options.ownerPassword.length > 0
    ? options.ownerPassword
    : userPw;

  const { qpdf } = await loadQpdf(options.wasmUrl);
  const inPath = "/in.pdf";
  const outPath = "/out.pdf";

  try {
    qpdf.FS.writeFile(inPath, input);
    const args = [
      "--encrypt",
      userPw,
      ownerPw,
      "256",
      `--print=${options.allowPrint === false ? "none" : "full"}`,
      `--extract=${options.allowCopy === false ? "n" : "y"}`,
      `--modify=${options.allowModify ? "all" : "none"}`,
      "--",
      inPath,
      outPath,
    ];
    const rc = qpdf.callMain(args);
    if (rc !== 0 && rc !== 3) {
      throw new Error("PROCESS_FAILED");
    }
    return new Uint8Array(qpdf.FS.readFile(outPath));
  } finally {
    safeUnlink(qpdf, inPath);
    safeUnlink(qpdf, outPath);
  }
}

export async function unlockPdf(
  input: Uint8Array,
  options: UnlockPdfOptions
): Promise<Uint8Array> {
  const pw = options.password;
  if (!pw || pw.length === 0) {
    throw new Error("PASSWORD_REQUIRED");
  }

  const { qpdf } = await loadQpdf(options.wasmUrl);
  const inPath = "/in.pdf";
  const outPath = "/out.pdf";

  try {
    qpdf.FS.writeFile(inPath, input);
    const args = ["--decrypt", `--password=${pw}`, "--", inPath, outPath];
    const rc = qpdf.callMain(args);
    if (rc !== 0 && rc !== 3) {
      throw new Error("WRONG_PASSWORD");
    }
    return new Uint8Array(qpdf.FS.readFile(outPath));
  } finally {
    safeUnlink(qpdf, inPath);
    safeUnlink(qpdf, outPath);
  }
}
