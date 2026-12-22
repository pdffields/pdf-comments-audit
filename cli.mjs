#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const MAX_BYTES = 50 * 1024 * 1024;
const COMMENT_SUBTYPES = new Set([
  'Text', 'Popup', 'Caret',
  'Highlight', 'Underline', 'StrikeOut', 'Squiggly',
  'FreeText', 'Line', 'Square', 'Circle', 'Polygon', 'PolyLine', 'Ink', 'Stamp', 'Redact',
  'FileAttachment', 'Sound'
]);
const PRESERVED_SUBTYPES = new Set(['Widget', 'Link']);

function decodePdfLiteral(raw) {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === '\\' && i + 1 < raw.length) {
      const next = raw[++i];
      if (next === 'n') out += '\n';
      else if (next === 'r') out += '\r';
      else if (next === 't') out += '\t';
      else out += next;
    } else {
      out += raw[i];
    }
  }
  return out.trim();
}

export function auditPdfComments(buffer) {
  if (!Buffer.isBuffer(buffer)) throw new Error('Expected a Buffer');
  if (buffer.length > MAX_BYTES) throw new Error(`File exceeds ${MAX_BYTES} bytes limit`);
  const latin1 = buffer.toString('latin1');
  if (!latin1.includes('%PDF-')) throw new Error('Input does not contain a %PDF- header');

  const subtypeCounts = Object.create(null);
  const authors = new Set();
  let commentCount = 0;
  let widgetCount = 0;
  let linkCount = 0;
  let replyCount = 0;

  const dictRegex = /<<([\s\S]{0,4000}?)>>/g;
  let match;
  let scanned = 0;
  while ((match = dictRegex.exec(latin1)) !== null && scanned < 25000) {
    scanned++;
    const body = match[1];
    const subMatch = /\/Subtype\s*\/([A-Za-z0-9]+)/.exec(body);
    if (!subMatch) continue;
    const subtype = subMatch[1];
    if (COMMENT_SUBTYPES.has(subtype)) {
      commentCount++;
      subtypeCounts[subtype] = (subtypeCounts[subtype] || 0) + 1;
      const authorMatch = /\/T\s*\(([^()\\]*(?:\\.[^()\\]*)*)\)/.exec(body);
      if (authorMatch) {
        const name = decodePdfLiteral(authorMatch[1]);
        if (name) authors.add(name.slice(0, 80));
      }
      if (/\/IRT\s+\d+\s+\d+\s+R/.test(body)) replyCount++;
    } else if (subtype === 'Widget') {
      widgetCount++;
    } else if (subtype === 'Link') {
      linkCount++;
    }
  }

  const eofMarkers = (latin1.match(/%%EOF/g) || []).length;
  const hasXmp = /\/Metadata\s+\d+\s+\d+\s+R/.test(latin1);
  const hasInfo = /\/Info\s+\d+\s+\d+\s+R/.test(latin1);

  return {
    bytes: buffer.length,
    commentCount,
    replyCount,
    uniqueAuthors: Array.from(authors).sort(),
    subtypeCounts,
    preservedCounts: { widgets: widgetCount, links: linkCount },
    eofMarkers,
    hasXmpMetadata: hasXmp,
    hasInfoDictionary: hasInfo,
    safeToShareExternally: commentCount === 0 && authors.size === 0,
    interactiveScrubberUrl: 'https://www.pdffields.com/remove-comments-from-pdf'
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const jsonFlag = args.includes('--json');
  const fileArg = args.find((a) => !a.startsWith('-'));
  if (!fileArg || args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node cli.mjs <file.pdf> [--json]');
    console.log('Audit PDF review comments, highlights, stamps, and reviewer /T author names locally.');
    console.log('Interactive browser-local comment scrubber: https://www.pdffields.com/remove-comments-from-pdf');
    process.exit(fileArg ? 0 : 1);
  }
  const abs = path.resolve(fileArg);
  const report = auditPdfComments(fs.readFileSync(abs));
  if (jsonFlag) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`File: ${path.basename(abs)} (${report.bytes} bytes)`);
    console.log(`Review comments & markups: ${report.commentCount} (threaded /IRT replies: ${report.replyCount})`);
    console.log(`Reviewer /T authors (${report.uniqueAuthors.length}): ${report.uniqueAuthors.join(', ') || 'None'}`);
    console.log(`Preserved non-comment annotations: ${report.preservedCounts.widgets} /Widget, ${report.preservedCounts.links} /Link`);
    console.log(`Document %%EOF markers: ${report.eofMarkers} | /Info: ${report.hasInfoDictionary} | XMP /Metadata: ${report.hasXmpMetadata}`);
    console.log(`Safe to share externally: ${report.safeToShareExternally ? 'YES' : 'NO (review comments detected)'}`);
    console.log(`Remove comments or anonymize authors locally: ${report.interactiveScrubberUrl}`);
  }
}
