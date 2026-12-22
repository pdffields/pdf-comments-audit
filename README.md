# pdf-comments-audit

Zero-dependency Node.js CLI for auditing ISO 32000-1 PDF review comments (`/Text`, `/Popup`, `/Caret`), text markups (`/Highlight`, `/Underline`, `/StrikeOut`, `/Squiggly`), callouts/stamps (`/FreeText`, `/Ink`, `/Stamp`, `/Redact`), reviewer `/T` author identities, and `/IRT` reply threads locally before sharing legal, HR, or client documents.

Interactive browser-local comment scrubber and author anonymizer (0 KB uploaded): [Remove Comments from PDF on PDFFields](https://www.pdffields.com/remove-comments-from-pdf)

## Why audit comments before sending PDFs?

Contracts, proposals, and diligence packets often carry hidden reviewer initials in `/T` fields, collapsed `/Popup` notes, or threaded `/IRT` reply chains that remain inside the PDF even when comment panes are hidden. Meanwhile, naive annotation wipe scripts delete `/Widget` form fields and `/Link` hyperlinks alongside comments.

`pdf-comments-audit` reports:
- Total review annotations by ISO 32000-1 subtype
- Distinct reviewer `/T` author names and `/IRT` reply thread counts
- Preserved `/Widget` form fields and `/Link` annotations
- Document `/Info`, XMP `/Metadata`, and `%%EOF` revision counts

## Quick Start

```bash
git clone https://github.com/pdffields/pdf-comments-audit.git
node pdf-comments-audit/cli.mjs reviewed-contract.pdf
node pdf-comments-audit/cli.mjs reviewed-contract.pdf --json
```

## Run Tests

```bash
cd pdf-comments-audit
npm test
```

## Need Visual Inspection, Selective Removal, or Author Anonymization?

Use the browser-local workbench at [https://www.pdffields.com/remove-comments-from-pdf](https://www.pdffields.com/remove-comments-from-pdf) to highlight every comment box over rendered pages, filter by reviewer or category, anonymize `/T` author names without deleting review notes, export a CWE-1236 safe CSV audit log, and save a clean `1 %%EOF` PDF while preserving AcroForm fields and links.

## License

MIT
