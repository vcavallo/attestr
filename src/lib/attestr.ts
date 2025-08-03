import { NostrEvent } from '@nostrify/nostrify';

// Attestr Protocol Constants
export const ATTESTR_KINDS = {
  DRAFT: 18973,
  COMMITMENT: 30677,
  OUTCOME: 35319,
} as const;

// Attestr Event Types
export interface AttestrDraft extends NostrEvent {
  kind: typeof ATTESTR_KINDS.DRAFT;
}

export interface AttestrCommitment extends NostrEvent {
  kind: typeof ATTESTR_KINDS.COMMITMENT;
}

export interface AttestrOutcome extends NostrEvent {
  kind: typeof ATTESTR_KINDS.OUTCOME;
}

export type AttestrEvent = AttestrDraft | AttestrCommitment | AttestrOutcome;

// Contract Status Types
export type ContractStatus =
  | 'draft'
  | 'pending_commitment'
  | 'mutually_agreed'
  | 'honored'
  | 'disputed'
  | 'incomplete';

export type OutcomeStatus = 'honored' | 'disputed';

// Contract Data Structure
export interface ContractData {
  uuid: string;
  text: string;
  agreementHash?: string;
  parties: string[];
  status: ContractStatus;
  createdAt: number;
  expirationDate?: string;
  drafts: AttestrDraft[];
  commitments: AttestrCommitment[];
  outcomes: AttestrOutcome[];
}

// Utility Functions
export function generateContractUuid(): string {
  return `attestr-${crypto.randomUUID()}`;
}

export async function computeAgreementHash(contractText: string): Promise<string> {
  const normalized = contractText.trim().replace(/\r\n/g, '\n');
  const encoder = new TextEncoder();
  const data = encoder.encode(normalized);

  // Use Web Crypto API for SHA-256
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export function getTagValue(event: NostrEvent, tagName: string): string | undefined {
  const tag = event.tags.find(([name]) => name === tagName);
  return tag?.[1];
}

export function verifyMutualAgreement(commitments: AttestrCommitment[], uuid: string): {
  status: 'mutually_agreed' | 'incomplete';
  hash?: string;
  signers?: string[];
} {
  const relevantCommitments = commitments.filter(
    (event) => getTagValue(event, 'd') === uuid
  );

  const hashGroups: Record<string, Set<string>> = {};

  for (const commitment of relevantCommitments) {
    const hash = getTagValue(commitment, 'sha256');
    if (hash) {
      if (!hashGroups[hash]) {
        hashGroups[hash] = new Set();
      }
      hashGroups[hash].add(commitment.pubkey);
    }
  }

  for (const [hash, signers] of Object.entries(hashGroups)) {
    if (signers.size >= 2) {
      return {
        status: 'mutually_agreed' as const,
        hash,
        signers: Array.from(signers),
      };
    }
  }

  return { status: 'incomplete' };
}

export function resolveOutcome(outcomes: AttestrOutcome[], uuid: string): ContractStatus {
  const relevantOutcomes = outcomes.filter(
    (event) => getTagValue(event, 'd') === uuid
  );

  const verdicts: Record<string, string> = {};
  for (const outcome of relevantOutcomes) {
    verdicts[outcome.pubkey] = outcome.content;
  }

  const verdictValues = Object.values(verdicts);

  if (verdictValues.length === 0) {
    return 'mutually_agreed'; // No outcomes yet
  }

  if (verdictValues.every((v) => v === 'honored')) {
    return 'honored';
  }

  if (verdictValues.some((v) => v === 'disputed')) {
    return 'disputed';
  }

  return 'mutually_agreed'; // Partial outcomes
}

export function getLatestDraftsByParty(drafts: AttestrDraft[]): Record<string, AttestrDraft> {
  const draftsByParty: Record<string, AttestrDraft> = {};

  for (const draft of drafts) {
    const existing = draftsByParty[draft.pubkey];
    if (!existing || draft.created_at > existing.created_at) {
      draftsByParty[draft.pubkey] = draft;
    }
  }

  return draftsByParty;
}

export function determineContractStatus(
  drafts: AttestrDraft[],
  commitments: AttestrCommitment[],
  outcomes: AttestrOutcome[],
  uuid: string
): ContractStatus {
  // Check for mutual agreement first
  const agreementResult = verifyMutualAgreement(commitments, uuid);

  if (agreementResult.status === 'mutually_agreed') {
    // Check outcomes
    return resolveOutcome(outcomes, uuid);
  }

  // Check if there are any commitments
  const relevantCommitments = commitments.filter(
    (event) => getTagValue(event, 'd') === uuid
  );

  if (relevantCommitments.length > 0) {
    return 'pending_commitment';
  }

  // Check if there are drafts
  const relevantDrafts = drafts.filter(
    (event) => getTagValue(event, 'd') === uuid
  );

  if (relevantDrafts.length > 0) {
    return 'draft';
  }

  return 'incomplete';
}

export function validateAttestrEvent(event: NostrEvent): boolean {
  const kind = event.kind;

  // Check if it's an Attestr event kind
  if (!Object.values(ATTESTR_KINDS).includes(kind as typeof ATTESTR_KINDS[keyof typeof ATTESTR_KINDS])) {
    return false;
  }

  // All Attestr events require a 'd' tag (UUID)
  const uuid = getTagValue(event, 'd');
  if (!uuid || !uuid.startsWith('attestr-')) {
    return false;
  }

  // Validate based on specific kind
  switch (kind) {
    case ATTESTR_KINDS.DRAFT: {
      // Drafts require 'p' tag for counterparty
      return !!getTagValue(event, 'p');
    }

    case ATTESTR_KINDS.COMMITMENT: {
      // Commitments require 'sha256' and 'p' tags
      const hash = getTagValue(event, 'sha256');
      const counterparty = getTagValue(event, 'p');
      return !!hash && !!counterparty && event.content.startsWith('agreement_hash=');
    }

    case ATTESTR_KINDS.OUTCOME: {
      // Outcomes require 'sha256' and 'p' tags, content must be 'honored' or 'disputed'
      const outcomeHash = getTagValue(event, 'sha256');
      const outcomeCounterparty = getTagValue(event, 'p');
      const validContent = event.content === 'honored' || event.content === 'disputed';
      return !!outcomeHash && !!outcomeCounterparty && validContent;
    }

    default:
      return false;
  }
}