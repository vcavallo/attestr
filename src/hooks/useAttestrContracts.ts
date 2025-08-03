import { useQuery } from '@tanstack/react-query';
import { useNostr } from '@nostrify/react';
import {
  ATTESTR_KINDS,
  AttestrEvent,
  ContractData,
  validateAttestrEvent,
  getTagValue,
  determineContractStatus
} from '@/lib/attestr';

export function useAttestrContracts() {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['attestr-contracts'],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(5000)]);

      // Query all Attestr events
      const events = await nostr.query([
        {
          kinds: [ATTESTR_KINDS.DRAFT, ATTESTR_KINDS.COMMITMENT, ATTESTR_KINDS.OUTCOME],
          limit: 500,
        }
      ], { signal });

      // Filter and validate events
      const validEvents = events.filter(validateAttestrEvent) as AttestrEvent[];

      // Group events by contract UUID
      const contractMap = new Map<string, ContractData>();

      for (const event of validEvents) {
        const uuid = getTagValue(event, 'd')!;

        if (!contractMap.has(uuid)) {
          contractMap.set(uuid, {
            uuid,
            text: '',
            parties: [],
            status: 'incomplete',
            createdAt: 0,
            drafts: [],
            commitments: [],
            outcomes: [],
          });
        }

        const contract = contractMap.get(uuid)!;

        // Add parties
        const counterparty = getTagValue(event, 'p');
        if (counterparty && !contract.parties.includes(counterparty)) {
          contract.parties.push(counterparty);
        }
        if (!contract.parties.includes(event.pubkey)) {
          contract.parties.push(event.pubkey);
        }

        // Update creation time
        if (event.created_at < contract.createdAt || contract.createdAt === 0) {
          contract.createdAt = event.created_at;
        }

        // Categorize events
        switch (event.kind) {
          case ATTESTR_KINDS.DRAFT: {
            contract.drafts.push(event);
            // Use the most recent draft text from all parties
            const latestDraft = contract.drafts.reduce((latest, current) =>
              current.created_at > latest.created_at ? current : latest
            );
            contract.text = latestDraft.content;
            break;
          }

          case ATTESTR_KINDS.COMMITMENT: {
            contract.commitments.push(event);
            // Set agreement hash from commitments
            const hash = getTagValue(event, 'sha256');
            if (hash) {
              contract.agreementHash = hash;
            }
            break;
          }

          case ATTESTR_KINDS.OUTCOME:
            contract.outcomes.push(event);
            break;
        }

        // Set expiration date if available
        const expiration = getTagValue(event, 'attestr-conclusion-date');
        if (expiration) {
          // Convert UNIX timestamp back to ISO string
          const timestamp = parseInt(expiration);
          if (!isNaN(timestamp)) {
            contract.expirationDate = new Date(timestamp * 1000).toISOString();
          }
        }
      }

      // Determine status for each contract
      for (const contract of contractMap.values()) {
        contract.status = determineContractStatus(
          contract.drafts,
          contract.commitments,
          contract.outcomes,
          contract.uuid
        );
      }

      // Convert to array and sort by creation time (newest first)
      return Array.from(contractMap.values()).sort((a, b) => b.createdAt - a.createdAt);
    },
  });
}

export function useAttestrContract(uuid: string) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['attestr-contract', uuid],
    queryFn: async (c) => {
      const signal = AbortSignal.any([c.signal, AbortSignal.timeout(3000)]);

      // Query events for specific contract UUID
      const events = await nostr.query([
        {
          kinds: [ATTESTR_KINDS.DRAFT, ATTESTR_KINDS.COMMITMENT, ATTESTR_KINDS.OUTCOME],
          '#d': [uuid],
          limit: 100,
        }
      ], { signal });

      // Filter and validate events
      const validEvents = events.filter(validateAttestrEvent) as AttestrEvent[];

      if (validEvents.length === 0) {
        return null;
      }

      // Build contract data
      const contract: ContractData = {
        uuid,
        text: '',
        parties: [],
        status: 'incomplete',
        createdAt: 0,
        drafts: [],
        commitments: [],
        outcomes: [],
      };

      for (const event of validEvents) {
        // Add parties
        const counterparty = getTagValue(event, 'p');
        if (counterparty && !contract.parties.includes(counterparty)) {
          contract.parties.push(counterparty);
        }
        if (!contract.parties.includes(event.pubkey)) {
          contract.parties.push(event.pubkey);
        }

        // Update creation time
        if (event.created_at < contract.createdAt || contract.createdAt === 0) {
          contract.createdAt = event.created_at;
        }

        // Categorize events
        switch (event.kind) {
          case ATTESTR_KINDS.DRAFT:
            contract.drafts.push(event);
            break;

          case ATTESTR_KINDS.COMMITMENT: {
            contract.commitments.push(event);
            const hash = getTagValue(event, 'sha256');
            if (hash) {
              contract.agreementHash = hash;
            }
            break;
          }

          case ATTESTR_KINDS.OUTCOME:
            contract.outcomes.push(event);
            break;
        }

        // Set expiration date if available
        const expiration = getTagValue(event, 'attestr-conclusion-date');
        if (expiration) {
          // Convert UNIX timestamp back to ISO string
          const timestamp = parseInt(expiration);
          if (!isNaN(timestamp)) {
            contract.expirationDate = new Date(timestamp * 1000).toISOString();
          }
        }
      }

      // Use the most recent draft text
      if (contract.drafts.length > 0) {
        const latestDraft = contract.drafts.reduce((latest, current) =>
          current.created_at > latest.created_at ? current : latest
        );
        contract.text = latestDraft.content;
      }

      // Determine status
      contract.status = determineContractStatus(
        contract.drafts,
        contract.commitments,
        contract.outcomes,
        contract.uuid
      );

      return contract;
    },
    enabled: !!uuid,
  });
}