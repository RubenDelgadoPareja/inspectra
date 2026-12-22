import { Finding, FindingModule, FindingSeverity } from './analysis';

export interface CatalogueEntry {
  severity: FindingSeverity;
  title: string;
  description: string;
  impact: string;
  recommendation: string;
  referenceUrl: string;
}

const MAX_EVIDENCE_LENGTH = 500;
// PostgreSQL rejects NUL in text, and none of these help the reader
// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]+/g;

/** Collects the findings of one module, with their texts from its catalogue. */
export function createReport<Key extends string>(
  module: FindingModule,
  catalogue: Record<Key, CatalogueEntry>,
) {
  const findings: Finding[] = [];
  const report = (key: Key, evidence: string | null = null) => {
    findings.push({
      module,
      key,
      ...catalogue[key],
      evidence:
        evidence
          ?.slice(0, MAX_EVIDENCE_LENGTH)
          .replace(CONTROL_CHARACTERS, ' ') ?? null,
    });
  };
  return { findings, report };
}
