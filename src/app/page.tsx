"use client";

import { useEffect, useState, type ChangeEvent } from "react";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [extractedText, setExtractedText] = useState("");
  const [findings, setFindings] = useState<
    { type: string; value: string; index: number }[]
  >([]);
  const [redactedText, setRedactedText] = useState("");
  const [documentPurpose, setDocumentPurpose] = useState("");
  const [isReading, setIsReading] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    if (!selected) return;

    setError("");
    const allowedTypes = ["application/pdf", "image/png", "image/jpeg"];

    if (!allowedTypes.includes(selected.type)) {
      setError("Please select a PDF, PNG, or JPG file.");
      event.target.value = "";
      return;
    }

    if (selected.size > 15 * 1024 * 1024) {
      setError("File size must be 15 MB or less.");
      event.target.value = "";
      return;
    }

    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  }

  function removeFile() {
    setFile(null);
    setPreviewUrl("");
    setError("");
  }

  async function readPdfText() {
    if (!file || file.type !== "application/pdf") {
      setError("Please select a PDF file first.");
      return;
    }

    setIsReading(true);
    setError("");
    setExtractedText("");

    try {
      const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");

      pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      const pdf = await pdfjsLib.getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
      }).promise;

      let fullText = "";

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();

        const textItems = content.items.filter(
          (item) => "str" in item && "transform" in item
        );

        const lines: { y: number; text: string }[] = [];

        for (const item of textItems) {
          if (!("str" in item) || !("transform" in item)) continue;

        const y = Math.round(item.transform[5]);
        const existingLine = lines.find(
          (line) => Math.abs(line.y - y) <= 3
        );

        if (existingLine) {
          existingLine.text += " " + item.str;
        } else {
          lines.push({ y, text: item.str });
        }
      }

      lines.sort((a, b) => b.y - a.y);

      const pageText = lines
        .map((line) => line.text.trim())
        .join("\n");

        fullText += `Page ${pageNumber}\n${pageText}\n\n`;
      }

      setExtractedText(fullText.trim());

      if (!fullText.trim()) {
        setError(
          "No selectable text found. This may be a scanned PDF; OCR is not added yet."
        );
      }
    } catch (err) {
      console.error(err);
      setError("Could not read this PDF. Please try another PDF file.");
    } finally {
      setIsReading(false);
    }
  }
  function detectSensitiveInfo() {
    if (!extractedText.trim()) {
      setError("Please read a PDF before scanning it.");
      return;
    }

    const patterns = [
      {
        type: "Email Address",
        regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
      },
      {
        type: "Indian Phone Number",
        regex: /(?:\+91[\s-]?|91[\s-]?)?[6-9]\d{9}\b/g,
      },
      {
        type: "PAN Number",
        regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/gi,
      },
    ];

    const results: { type: string; value: string; index: number }[] = [];

    for (const pattern of patterns) {
      pattern.regex.lastIndex = 0;

      for (const match of extractedText.matchAll(pattern.regex)) {
        results.push({
          type: pattern.type,
          value: match[0],
          index: match.index ?? 0,
        });
      }
    }

    results.sort((a, b) => a.index - b.index);

    setFindings(results);
    setError("");
  }
  function redactSensitiveInfo() {
    if (!extractedText.trim()) {
      setError("Please read a PDF before redacting it.");
      return;
    }

    if (findings.length === 0) {
      setError("Please scan the document first.");
      return;
    }

    let result = extractedText;

    const replacementLabels: Record<string, string> = {
      "Email Address": "[REDACTED EMAIL]",
      "Indian Phone Number": "[REDACTED PHONE]",
      "PAN Number": "[REDACTED PAN]",
    };

    const uniqueFindings = [...findings].sort(
      (a, b) => b.index - a.index
    );

    for (const item of uniqueFindings) {
      const label = replacementLabels[item.type] ?? "[REDACTED]";
      result =
        result.slice(0, item.index) +
        label +
        result.slice(item.index + item.value.length);
    }

    setRedactedText(result);
    setError("");
  }
  function downloadRedactedText() {
    if (!redactedText.trim()) {
      setError("Please redact the document first.");
      return;
    }

    const exportContent = [
      "ZERO TRACE — Redacted Document",
      `Purpose: ${documentPurpose.trim() || "Not specified"}`,
      "",
      redactedText,
    ].join("\n");

    const blob = new Blob([exportContent], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ZERO_TRACE_redacted.txt";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }
  return (
    <main className="min-h-screen bg-[#0b0d12] text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <a href="/" className="text-2xl font-bold tracking-tight">
            ZERO<span className="text-cyan-400">TRACE</span>
          </a>
          <span className="rounded-full border border-cyan-400/30 px-4 py-2 text-xs text-cyan-300">
            PRIVACY FIRST
          </span>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-16">
        <div className="mb-12 text-center">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-cyan-400">
            Your documents. Your privacy.
          </p>
          <h1 className="text-4xl font-bold leading-tight md:text-6xl">
            Share the document.
            <br />
            <span className="text-cyan-400">Not your identity.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-gray-400">
            Find sensitive information, protect your personal details, and prepare
            safer documents for sharing. This prototype previews documents locally
            in your browser.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-[1fr_0.85fr]">
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 md:p-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10 text-xl text-cyan-300">
                ↑
              </div>
              <div>
                <h2 className="text-lg font-semibold">Upload your document</h2>
                <p className="text-sm text-gray-400">PDF, PNG or JPG · Maximum 15 MB</p>
              </div>
            </div>

            <label className="flex min-h-52 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-700 bg-black/20 p-6 text-center transition hover:border-cyan-400">
              <span className="mb-4 text-4xl text-cyan-400">⇧</span>
              <span className="font-medium">Click to choose a file</span>
              <span className="mt-2 text-sm text-gray-500">
                Select a PDF or image from your device
              </span>
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {error && <p role="alert" className="mt-4 text-sm text-red-400">{error}</p>}

            {file && (
              <div className="mt-5 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-4">
                <div className="flex flex-col gap-4">
                  <div className="min-w-0">
                    <p className="break-words font-medium text-base">{file.name}</p>
                    <p className="mt-1 text-sm text-gray-400">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                    <p className="mt-2 text-xs text-cyan-300">
                      ✓ Selected locally in your browser
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={removeFile}
                    className="self-start rounded-lg border border-gray-600 px-3 py-2 text-sm text-gray-300 hover:text-white"
                  >
                    Remove
                  </button>
                  <button
                    type="button"
                    onClick={readPdfText}
                    disabled={!file || file.type !== "application/pdf" || isReading}
                    className="self-start rounded-lg bg-blue-600 px-4 py-3 text-white hover:bg-blue-500 disabled:opacity-50"
                  >
                    {isReading ? "Reading PDF..." : "Read PDF Text"}
                  </button>
                  <div className="mt-4 w-full min-w-0 basis-full">
                    <label
                      htmlFor="document-purpose"
                      className="mb-2 block text-sm font-medium"
                    >
                      Purpose of Document
                    </label>

                    <input
                      id="document-purpose"
                      type="text"
                      value={documentPurpose}
                      onChange={(event) => setDocumentPurpose(event.target.value)}
                      placeholder="e.g. Hostel Admission"
                      className="w-full rounded-lg border border-gray-600 bg-transparent px-3 py-2 text-sm outline-none focus:border-blue-500"
                    />

                    <p className="mt-1 text-xs text-gray-500">
                      Record why this document is being prepared.
                    </p>
                  </div>
                  <div className="mt-4 flex w-full flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={detectSensitiveInfo}
                      disabled={!extractedText.trim()}
                      className="rounded-lg bg-emerald-600 px-4 py-3 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      Scan for Sensitive Information
                    </button>

                    <button
                      type="button"
                      onClick={redactSensitiveInfo}
                      disabled={findings.length === 0}
                      className="rounded-lg bg-red-600 px-4 py-3 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
                    >
                      Redact Sensitive Information
                    </button>
                  </div>
                </div>
                {extractedText && (
                  <div className="mt-4 rounded-lg border border-gray-300 p-4">
                    <h3 className="mb-2 font-semibold">Extracted PDF Text</h3>
                    <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words text-sm">
                      {extractedText}
                    </pre>
                  </div>
                )}
                {findings.length > 0 && (
                  <div className="mt-4 rounded-lg border border-emerald-500/40 p-4">
                    <h3 className="mb-3 font-semibold">
                      Detected Sensitive Information ({findings.length})
                    </h3>

                    <div className="space-y-2">
                      {findings.map((item, index) => (
                        <div
                          key={`${item.type}-${item.index}-${index}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-gray-100 p-3 text-sm text-gray-900"
                        >
                          <span className="font-medium">{item.type}</span>
                          <code className="break-all">{item.value}</code>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {redactedText && (
                  <div className="mt-4 rounded-lg border border-red-500/40 p-4">
                    <h3 className="mb-3 font-semibold">Redacted Text Preview</h3>

                    <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-md bg-gray-100 p-3 text-sm text-gray-900">
                      {redactedText}
                    </pre>

                    <p className="mt-3 text-xs text-gray-500">
                      This is a redacted text preview only. The original PDF has not been modified.
                    </p>
                    <button
                      type="button"
                      onClick={downloadRedactedText}
                      className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-500"
                    >
                      Download Redacted Text
                    </button>
                  </div>
                )}


                {extractedText.trim() && findings.length === 0 && (
                  <p className="mt-4 text-sm text-gray-500">
                    No sensitive information detected yet. Run the scan to check this document.
                  </p>
                )}
              </div>
            )}

            <p className="mt-5 text-xs leading-5 text-gray-500">
              This first-stage upload component does not send your selected document
              to a backend. Detection and secure export are not implemented yet.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 md:p-8">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Document preview</h2>
              <span className="text-xs text-gray-500">LOCAL PREVIEW</span>
            </div>

            {file && previewUrl ? (
              file.type === "application/pdf" ? (
                <iframe src={previewUrl} title="Selected PDF preview" className="h-80 w-full rounded-lg bg-white" />
              ) : (
                <div className="flex h-80 items-center justify-center overflow-hidden rounded-lg bg-black/30 p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl} alt="Selected document preview" className="max-h-full max-w-full object-contain" />
                </div>
              )
            ) : (
              <div className="flex h-80 flex-col items-center justify-center rounded-lg border border-white/5 bg-black/20 text-center">
                <span className="text-5xl text-gray-700">▤</span>
                <p className="mt-4 text-sm text-gray-400">Your document preview will appear here.</p>
              </div>
            )}

            <div className="mt-5 flex items-center gap-3 rounded-xl bg-white/[0.04] p-4">
              <span className="text-xl text-cyan-400">◈</span>
              <div>
                <p className="text-sm font-medium">Privacy by design</p>
                <p className="text-xs text-gray-500">No document upload to a server in this stage.</p>
              </div>
            </div>
          </section>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            { number: "01", title: "Detect", description: "Find sensitive information." },
            { number: "02", title: "Protect", description: "Choose what to hide." },
            { number: "03", title: "Share safely", description: "Export a protected document." },
          ].map((item) => (
            <div key={item.number} className="rounded-xl border border-white/10 p-5">
              <p className="text-sm text-cyan-400">{item.number}</p>
              <h3 className="mt-3 font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm text-gray-400">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/10 px-6 py-6 text-center text-sm text-gray-500">
        ZERO TRACE · Share the document. Not your identity.
      </footer>
    </main>
  );
}
