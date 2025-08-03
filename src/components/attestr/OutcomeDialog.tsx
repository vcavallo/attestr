import { useState } from 'react';
import { Loader2, ThumbsUp, ThumbsDown, AlertTriangle } from 'lucide-react';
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ContractData, OutcomeStatus } from '@/lib/attestr';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useCreateOutcome } from '@/hooks/useAttestrPublish';
import { useToast } from '@/hooks/useToast';

interface OutcomeDialogProps {
  contract: ContractData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OutcomeDialog({ contract, open, onOpenChange }: OutcomeDialogProps) {
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const { mutateAsync: createOutcome, isPending } = useCreateOutcome();
  const [outcome, setOutcome] = useState<OutcomeStatus>('honored');
  const [confirmed, setConfirmed] = useState(false);

  const counterparty = contract.parties.find(p => p !== user?.pubkey);

  const handleSubmit = async () => {
    if (!user || !counterparty || !contract.agreementHash) return;

    try {
      await createOutcome({
        uuid: contract.uuid,
        agreementHash: contract.agreementHash,
        counterpartyPubkey: counterparty,
        outcome,
      });

      toast({
        title: 'Outcome reported successfully',
        description: `You have marked this contract as ${outcome}.`,
      });

      onOpenChange(false);
      setConfirmed(false);
      setOutcome('honored');
    } catch (error) {
      console.error('Failed to report outcome:', error);
      toast({
        title: 'Failed to report outcome',
        description: 'There was an error reporting the contract outcome. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setConfirmed(false);
    setOutcome('honored');
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Report Contract Outcome</DialogTitle>
          <DialogDescription>
            Report whether the contract terms were honored or if there was a dispute.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Contract Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Contract Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="whitespace-pre-wrap text-sm bg-muted p-4 rounded-md max-h-32 overflow-y-auto">
                {contract.text}
              </div>
            </CardContent>
          </Card>

          {/* Outcome Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Select Outcome</CardTitle>
              <CardDescription>
                Choose the outcome that best describes what happened with this contract.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup value={outcome} onValueChange={(value) => setOutcome(value as OutcomeStatus)}>
                <div className="flex items-center space-x-2 p-4 border rounded-lg">
                  <RadioGroupItem value="honored" id="honored" />
                  <Label htmlFor="honored" className="flex-1 cursor-pointer">
                    <div className="flex items-center space-x-2">
                      <ThumbsUp className="h-4 w-4 text-green-600" />
                      <div>
                        <div className="font-medium">Honored</div>
                        <div className="text-sm text-muted-foreground">
                          All contract terms were fulfilled as agreed
                        </div>
                      </div>
                    </div>
                  </Label>
                </div>

                <div className="flex items-center space-x-2 p-4 border rounded-lg">
                  <RadioGroupItem value="disputed" id="disputed" />
                  <Label htmlFor="disputed" className="flex-1 cursor-pointer">
                    <div className="flex items-center space-x-2">
                      <ThumbsDown className="h-4 w-4 text-red-600" />
                      <div>
                        <div className="font-medium">Disputed</div>
                        <div className="text-sm text-muted-foreground">
                          Contract terms were not fulfilled or there was a disagreement
                        </div>
                      </div>
                    </div>
                  </Label>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Warning */}
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Important:</strong> This outcome report will be permanently recorded
              on the Nostr network and cannot be changed. Make sure your assessment is accurate.
            </AlertDescription>
          </Alert>

          {/* Confirmation */}
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="confirm-outcome"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="rounded border-gray-300"
            />
            <label htmlFor="confirm-outcome" className="text-sm">
              I confirm that this outcome assessment is accurate and understand
              that it will be permanently recorded.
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
            onClick={handleSubmit}
            disabled={!confirmed || isPending}
            variant={outcome === 'disputed' ? 'destructive' : 'default'}
          >
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {outcome === 'honored' ? (
              <ThumbsUp className="mr-2 h-4 w-4" />
            ) : (
              <ThumbsDown className="mr-2 h-4 w-4" />
            )}
            Report as {outcome === 'honored' ? 'Honored' : 'Disputed'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}