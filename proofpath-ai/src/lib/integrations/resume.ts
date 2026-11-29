import { createHash } from 'node:crypto';

export const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MiB

export interface ProcessedResume {
  extractedText: string;
  contentHash: string;
  sourceType: 'pasted_text' | 'text' | 'pdf';
}

export function processPastedResumeText(rawText: string): ProcessedResume {
  const cleaned = rawText.replace(/\0/g, '').trim();
  if (cleaned.length < 10) {
    throw new Error('RESUME_EXTRACTION_FAILED: Resume text is too short to extract skills.');
  }
  if (Buffer.byteLength(cleaned, 'utf8') > MAX_RESUME_BYTES) {
    throw new Error('INVALID_INPUT: Resume text exceeds 5 MiB limit.');
  }
  const contentHash = createHash('sha256').update(cleaned).digest('hex');
  return {
    extractedText: cleaned,
    contentHash,
    sourceType: 'pasted_text',
  };
}

export function processUploadedResumeBuffer(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): ProcessedResume {
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_RESUME_BYTES) {
    throw new Error('INVALID_INPUT: Resume file must be between 1 byte and 5 MiB.');
  }

  const lowerName = fileName.toLowerCase();
  const isPdf = mimeType === 'application/pdf' || lowerName.endsWith('.pdf');
  const isText = mimeType.startsWith('text/') || lowerName.endsWith('.txt') || lowerName.endsWith('.md');

  if (!isPdf && !isText) {
    throw new Error('INVALID_INPUT: Only plain text or PDF files are supported.');
  }

  let extractedText = '';
  if (isText) {
    extractedText = buffer.toString('utf8').replace(/\0/g, '').trim();
  } else {
    // Lightweight, safe PDF text stream extraction without executing any embedded scripts
    const raw = buffer.toString('latin1');
    const textMatches = raw.match(/\(([^()]{3,})\)/g) ?? [];
    extractedText = textMatches
      .map((m) => m.slice(1, -1).replace(/\\[nrt]/g, ' '))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  if (extractedText.length < 20) {
    throw new Error(
      'RESUME_EXTRACTION_FAILED: Could not reliably extract readable text from this PDF. Please paste your resume text directly.'
    );
  }

  const contentHash = createHash('sha256').update(extractedText).digest('hex');
  return {
    extractedText,
    contentHash,
    sourceType: isPdf ? 'pdf' : 'text',
  };
}
