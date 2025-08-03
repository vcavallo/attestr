import { useSeoMeta } from '@unhead/react';
import { AttestrApp } from '@/components/attestr/AttestrApp';

const Index = () => {
  useSeoMeta({
    title: 'Attestr - Mutual Agreement Protocol on Nostr',
    description: 'Create, sign, and verify mutual agreements on the Nostr protocol. Build trust through cryptographic commitments.',
  });

  return <AttestrApp />;
};

export default Index;
