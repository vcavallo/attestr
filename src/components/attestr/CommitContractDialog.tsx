import React, { useState } from 'react';
import { Loader2, AlertTriangle, Signature, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ContractData } from '@/lib/attestr';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useCreateCommitment } from '@/hooks/useAttestrPublish';
import { useToast } from '@/hooks/useToast';
import { computeAgreementHash } from '@/lib/attestr';

interface CommitContractDialogProps {
  contract: ContractData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommitContractDialog({ contract, open, onOpenChange }: CommitContractDialogProps) {
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const { mutateAsync: createCommitment, isPending } = useCreateCommitment();
  const [confirmed, setConfirmed] = useState(false);

  const counterparty = contract.parties.find(p => p !== user?.pubkey);
  const [agreementHash, setAgreementHash] = useState<string>('');

  // Compute agreement hash when dialog opens
  React.useEffect(() => {
    if (open && contract.text) {
      computeAgreementHash(contract.text).then(setAgreementHash);
    }
  }, [open, contract.text]);

  const handleCommit = async () => {
    if (!user || !counterparty) return;

    try {
      await createCommitment({
        uuid: contract.uuid,
        contractText: contract.text,
        counterpartyPubkey: counterparty,
        expirationDate: contract.expirationDate ? Math.floor(new Date(contract.expirationDate).getTime() / 1000).toString() : undefined,
      });

      toast({
        title: 'Contract signed successfully',
        description: 'Your commitment has been published to the network.',
      });

      onOpenChange(false);
      setConfirmed(false);
    } catch (error) {
      console.error('Failed to commit to contract:', error);
      toast({
        title: 'Failed to sign contract',
        description: 'There was an error signing the contract. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setConfirmed(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Signature className="h-5 w-5" />
            <span>Sign Contract</span>
          </DialogTitle>
          <DialogDescription>
            Review the contract terms and create your cryptographic commitment.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Contract Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Contract Terms</CardTitle>
              <CardDescription>
                Please review the final contract text carefully before signing.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="whitespace-pre-wrap text-sm bg-muted p-4 rounded-md max-h-40 overflow-y-auto">
                {contract.text}
              </div>
            </CardContent>
          </Card>

          {/* Contract Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Agreement Hash */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Agreement Hash</CardTitle>
                <CardDescription>
                  Cryptographic hash of the contract text.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="font-mono text-xs bg-muted p-3 rounded break-all">
                  {agreementHash}
                </div>
              </CardContent>
            </Card>

            {/* Due Date */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center space-x-2">
                  <Calendar className="h-4 w-4" />
                  <span>Due Date</span>
                </CardTitle>
                <CardDescription>
                  When this contract should be fulfilled.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {contract.expirationDate ? (
                  <div className="text-sm font-medium">
                    {format(new Date(contract.expirationDate), 'EEEE, MMMM d, yyyy')}
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground">
                    No due date specified
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Warning */}
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Important:</strong> By signing this contract, you are creating a permanent,
              cryptographic commitment on the Nostr network. This action cannot be undone.
              Make sure you understand and agree to all terms before proceeding.
            </AlertDescription>
          </Alert>

          {/* Confirmation */}
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="confirm-commit"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="rounded border-gray-300"
            />
            <label htmlFor="confirm-commit" className="text-sm">
              I have read and agree to the contract terms, and I understand that this creates
              a permanent cryptographic commitment.
            </label>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCommit}
            disabled={!confirmed || isPending}
          >
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <Signature className="mr-2 h-4 w-4" />
            Sign Contract
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}