import { useParams, Link } from 'react-router-dom';
import { useSeoMeta } from '@unhead/react';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAttestrContract } from '@/hooks/useAttestrContracts';
import { ContractDetailDialog } from '@/components/attestr/ContractDetailDialog';
import { RelaySelector } from '@/components/RelaySelector';

export function ContractPage() {
  const { uuid } = useParams<{ uuid: string }>();
  const { data: contract, isLoading, error } = useAttestrContract(uuid!);

  useSeoMeta({
    title: contract
      ? `Contract ${contract.uuid.split('-')[1]?.slice(0, 8)} - Attestr`
      : 'Contract - Attestr',
    description: contract?.text
      ? `${contract.text.slice(0, 150)}...`
      : 'View contract details on Attestr',
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
        <div className="container mx-auto px-4 py-8 pb-safe-area-inset-bottom">
          <div className="mb-6">
            <Link to="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Contracts
              </Button>
            </Link>
          </div>

          <Card>
            <CardContent className="p-8">
              <div className="space-y-6">
                <div className="space-y-2">
                  <Skeleton className="h-8 w-64" />
                  <Skeleton className="h-4 w-48" />
                </div>
                <Skeleton className="h-32 w-full" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error || !contract) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
        <div className="container mx-auto px-4 py-8 pb-safe-area-inset-bottom">
          <div className="mb-6">
            <Link to="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Contracts
              </Button>
            </Link>
          </div>

          <Card className="border-dashed">
            <CardContent className="py-12 px-8 text-center">
              <div className="max-w-sm mx-auto space-y-6">
                <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto" />
                <div>
                  <h3 className="text-lg font-semibold mb-2">Contract not found</h3>
                  <p className="text-muted-foreground mb-4">
                    The contract you're looking for doesn't exist or couldn't be loaded.
                    Try switching to a different relay.
                  </p>
                  <RelaySelector className="w-full mb-4" />
                  <Link to="/">
                    <Button>Return to Contracts</Button>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8 pb-safe-area-inset-bottom">
        <div className="mb-6">
          <Link to="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Contracts
            </Button>
          </Link>
        </div>

        {/* Use the existing ContractDetailDialog as a full-page view */}
        <ContractDetailDialog
          contract={contract}
          open={true}
          onOpenChange={() => {
            // Navigate back when dialog is closed
            window.history.back();
          }}
        />
      </div>
    </div>
  );
}