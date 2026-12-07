import React, { useEffect, useState } from 'react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { resolveDialog, subscribeToDialogs, type DialogRequest } from '@/Components/ui/dialog-service';

export default function DialogHost() {
  const [request, setRequest] = useState<DialogRequest | null>(null);
  const [promptValue, setPromptValue] = useState('');

  useEffect(() => subscribeToDialogs(setRequest), []);
  useEffect(() => {
    setPromptValue(request?.defaultValue ?? '');
  }, [request?.defaultValue, request?.id]);

  const dismiss = () => {
    if (!request) return;
    resolveDialog(request.id, request.kind === 'confirm' ? false : request.kind === 'prompt' ? null : undefined);
  };

  const complete = () => {
    if (!request) return;
    resolveDialog(request.id, request.kind === 'prompt' ? promptValue : request.kind === 'confirm');
  };

  return (
    <Dialog open={request !== null} onOpenChange={(open) => !open && dismiss()}>
      {request && (
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>{request.title}</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-4 text-sm text-gray-700 dark:text-gray-300">
            <p className="whitespace-pre-wrap">{request.message}</p>
            {request.kind === 'prompt' && (
              <Input
                autoFocus
                aria-label={request.message || 'Response'}
                value={promptValue}
                onChange={(event) => setPromptValue(event.target.value)}
              />
            )}
          </DialogBody>
          <DialogFooter>
            {request.kind !== 'alert' && (
              <Button type="button" variant="outline" onClick={dismiss}>
                Cancel
              </Button>
            )}
            <Button
              type="button"
              variant={request.kind === 'confirm' ? 'destructive' : 'default'}
              onClick={complete}
            >
              {request.kind === 'alert' ? 'OK' : request.kind === 'confirm' ? 'Continue' : 'Submit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}
