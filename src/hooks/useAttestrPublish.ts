import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNostrPublish } from '@/hooks/useNostrPublish';
import {
  ATTESTR_KINDS,
  generateContractUuid,
  computeAgreementHash,
  OutcomeStatus
} from '@/lib/attestr';

interface CreateDraftParams {
  contractText: string;
  counterpartyPubkey: string;
  uuid?: string;
  expirationDate?: string;
}

interface CreateCommitmentParams {
  uuid: string;
  contractText: string;
  counterpartyPubkey: string;
  expirationDate?: string;
}

interface CreateOutcomeParams {
  uuid: string;
  agreementHash: string;
  counterpartyPubkey: string;
  outcome: OutcomeStatus;
}

export function useCreateDraft() {
  const { mutateAsync: publishEvent } = useNostrPublish();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: CreateDraftParams) => {
      const uuid = params.uuid || generateContractUuid();

      const tags: string[][] = [
        ['d', uuid],
        ['p', params.counterpartyPubkey],
        ['alt', 'Attestr contract draft'],
      ];

      if (params.expirationDate) {
        tags.push(['attestr-conclusion-date', params.expirationDate]);
      }

      await publishEvent({
        kind: ATTESTR_KINDS.DRAFT,
        content: params.contractText,
        tags,
      });

      return uuid;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attestr-contracts'] });
    },
  });
}

export function useCreateCommitment() {
  const { mutateAsync: publishEvent } = useNostrPublish();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: CreateCommitmentParams) => {
      const agreementHash = await computeAgreementHash(params.contractText);

      const tags: string[][] = [
        ['d', params.uuid],
        ['sha256', agreementHash],
        ['p', params.counterpartyPubkey],
        ['alt', 'Attestr agreement commitment'],
      ];

      if (params.expirationDate) {
        tags.push(['attestr-conclusion-date', params.expirationDate]);
      }

      await publishEvent({
        kind: ATTESTR_KINDS.COMMITMENT,
        content: `agreement_hash=${agreementHash}`,
        tags,
      });

      return agreementHash;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['attestr-contracts'] });
      queryClient.invalidateQueries({ queryKey: ['attestr-contract', variables.uuid] });
    },
  });
}

export function useCreateOutcome() {
  const { mutateAsync: publishEvent } = useNostrPublish();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: CreateOutcomeParams) => {
      const tags: string[][] = [
        ['d', params.uuid],
        ['sha256', params.agreementHash],
        ['p', params.counterpartyPubkey],
        ['alt', 'Attestr outcome attestation'],
      ];

      await publishEvent({
        kind: ATTESTR_KINDS.OUTCOME,
        content: params.outcome,
        tags,
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['attestr-contracts'] });
      queryClient.invalidateQueries({ queryKey: ['attestr-contract', variables.uuid] });
    },
  });
}