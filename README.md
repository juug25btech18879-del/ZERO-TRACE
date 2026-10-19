# ZERO TRACE

**Tagline:** Share the document. Not your identity.

This is the first-stage Next.js prototype for the ZERO TRACE hackathon project.

## Current features
- Responsive landing page
- Local PDF, PNG, and JPG selection
- Local browser preview
- File type and 15 MB size checks

## Not implemented yet
- Sensitive-data detection / OCR
- Redaction and secure flattened export
- Purpose watermark
- Exposure scoring and export verification

## Requirements
- Node.js LTS
- npm
- VS Code (recommended)

## Run locally
1. Extract the ZIP.
2. Open the extracted `zerotrace` folder in VS Code.
3. Open Terminal > New Terminal.
4. Run `npm install`.
5. Run `npm run dev`.
6. Open http://localhost:3000.

The app does not upload the selected document in this first stage. This is a prototype, not yet a complete secure-redaction product.
