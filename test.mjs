import test from 'node:test';
import assert from 'node:assert/strict';
import { auditPdfComments } from './cli.mjs';

test('detects sticky notes, highlights, replies, authors, and preserved widgets/links', () => {
  const sample = Buffer.from(
    '%PDF-1.7\n' +
    '1 0 obj << /Type /Annot /Subtype /Text /T (J. Martinez) /Contents (Check clause 2) >> endobj\n' +
    '2 0 obj << /Type /Annot /Subtype /Highlight /T (S. Patel) /IRT 1 0 R >> endobj\n' +
    '3 0 obj << /Type /Annot /Subtype /Widget /T (SignerName) >> endobj\n' +
    '4 0 obj << /Type /Annot /Subtype /Link /A << /URI (https://www.pdffields.com) >> >> endobj\n' +
    '%%EOF\n',
    'latin1'
  );
  const res = auditPdfComments(sample);
  assert.equal(res.commentCount, 2);
  assert.equal(res.replyCount, 1);
  assert.deepEqual(res.uniqueAuthors, ['J. Martinez', 'S. Patel']);
  assert.equal(res.preservedCounts.widgets, 1);
  assert.equal(res.preservedCounts.links, 1);
  assert.equal(res.safeToShareExternally, false);
});

test('marks clean PDF without comments as safe to share externally', () => {
  const clean = Buffer.from(
    '%PDF-1.7\n1 0 obj << /Type /Annot /Subtype /Widget >> endobj\n%%EOF\n',
    'latin1'
  );
  const res = auditPdfComments(clean);
  assert.equal(res.commentCount, 0);
  assert.equal(res.preservedCounts.widgets, 1);
  assert.equal(res.safeToShareExternally, true);
});

test('rejects non-PDF buffer', () => {
  assert.throws(() => auditPdfComments(Buffer.from('not a pdf')), /%PDF-/);
});
