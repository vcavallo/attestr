import React, { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CalendarIcon, Loader2, Edit } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useToast } from '@/hooks/useToast';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useCreateDraft } from '@/hooks/useAttestrPublish';
import { ContractData, getTagValue } from '@/lib/attestr';
import { cn } from '@/lib/utils';
import { nip19 } from 'nostr-tools';

const editDraftSchema = z.object({
  contractText: z.string().min(10, 'Contract text must be at least 10 characters'),
  expirationDate: z.date().optional(),
});

type EditDraftForm = z.infer<typeof editDraftSchema>;

interface EditDraftDialogProps {
  contract: ContractData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditDraftDialog({ contract, open, onOpenChange }: EditDraftDialogProps) {
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const { mutateAsync: createDraft, isPending } = useCreateDraft();
  const [calendarOpen, setCalendarOpen] = useState(false);

  // Get the user's latest draft to populate the form
  const userLatestDraft = useMemo(() => {
    return user ? contract.drafts
      .filter(draft => draft.pubkey === user.pubkey)
      .sort((a, b) => b.created_at - a.created_at)[0] : null;
  }, [user, contract.drafts]);

  // Get expiration date from user's latest draft
  const userExpirationDate = useMemo(() => {
    const userDraftExpiration = userLatestDraft ? getTagValue(userLatestDraft, 'attestr-conclusion-date') : null;
    return userDraftExpiration ? new Date(parseInt(userDraftExpiration) * 1000) : undefined;
  }, [userLatestDraft]);

  const form = useForm<EditDraftForm>({
    resolver: zodResolver(editDraftSchema),
    defaultValues: {
      contractText: userLatestDraft?.content || contract.text || '',
      expirationDate: userExpirationDate,
    },
  });

  const onSubmit = async (data: EditDraftForm) => {
    try {
      // Find the counterparty (the other party in the contract)
      // If there are multiple parties, find one that's not the current user
      let counterparty = contract.parties.find(p => p !== user?.pubkey) || contract.parties[0];

      // Convert npub to hex if needed (though this shouldn't happen in stored data)
      if (counterparty.startsWith('npub1')) {
        try {
          const decoded = nip19.decode(counterparty);
          if (decoded.type === 'npub') {
            counterparty = decoded.data;
          }
        } catch {
          throw new Error('Invalid counterparty npub format');
        }
      }

      await createDraft({
        contractText: data.contractText,
        counterpartyPubkey: counterparty,
        uuid: contract.uuid, // Use existing UUID to update the draft
        expirationDate: data.expirationDate ? Math.floor(data.expirationDate.getTime() / 1000).toString() : undefined,
      });

      toast({
        title: 'Draft updated',
        description: 'Your contract draft has been updated successfully.',
      });

      onOpenChange(false);
    } catch (error) {
      console.error('Failed to update draft:', error);
      toast({
        title: 'Failed to update draft',
        description: 'There was an error updating your draft. Please try again.',
        variant: 'destructive',
      });
    }
  };

  // Reset form when dialog opens
  React.useEffect(() => {
    if (open) {
      form.reset({
        contractText: userLatestDraft?.content || contract.text || '',
        expirationDate: userExpirationDate,
      });
    }
  }, [open, contract, form, userLatestDraft, userExpirationDate]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Edit className="h-5 w-5" />
            <span>Edit Contract Draft</span>
          </DialogTitle>
          <DialogDescription>
            Update your contract draft. This will publish a new version that replaces your previous draft.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="contractText"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contract Text</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter the contract terms and conditions..."
                      className="min-h-[120px]"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Update the contract terms, obligations, and conditions.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="expirationDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Expiration Date (Optional)</FormLabel>
                  <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            'w-full pl-3 text-left font-normal',
                            !field.value && 'text-muted-foreground'
                          )}
                        >
                          {field.value ? (
                            format(field.value, 'PPP')
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={(date) => {
                          field.onChange(date);
                          setCalendarOpen(false);
                        }}
                        disabled={(date) =>
                          date < new Date() || date < new Date('1900-01-01')
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormDescription>
                    When this contract should expire or be fulfilled.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <Edit className="mr-2 h-4 w-4" />
                Update Draft
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}