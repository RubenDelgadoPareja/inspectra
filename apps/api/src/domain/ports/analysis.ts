import {
  Analysis,
  AnalysisFailureReason,
  AnalysisResult,
} from '../analysis/analysis';
import { SecurityObservations } from '../security/security-findings';
import { SeoObservations } from '../seo/seo-findings';

export interface AnalysisRepository {
  /** @throws AnalysisAlreadyActiveError if the website has an active one */
  createPending(id: string, websiteId: string, now: Date): Promise<Analysis>;
  /** Moves pending to running. Null when it is no longer pending. */
  claim(id: string, now: Date): Promise<{ url: string } | null>;
  /** Stores the result atomically. Does nothing unless it is running. */
  complete(id: string, result: AnalysisResult, now: Date): Promise<void>;
  /** Does nothing unless it is active. */
  fail(id: string, reason: AnalysisFailureReason, now: Date): Promise<void>;
  /** Fails analyses active since before `cutoff`; returns how many. */
  failStale(cutoff: Date, now: Date): Promise<number>;
  findLatest(websiteId: string): Promise<Analysis | null>;
}

export interface AnalysisQueue {
  enqueue(analysisId: string): Promise<void>;
}

export interface SiteInspection extends SecurityObservations {
  readonly statusCode: number;
  /** Null when the page could not be read, which leaves SEO out */
  readonly seo: SeoObservations | null;
}

export interface SiteInspector {
  /** @throws SiteInspectionError when the website cannot be analyzed */
  inspect(url: string, signal: AbortSignal): Promise<SiteInspection>;
}
