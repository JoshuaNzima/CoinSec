import React, { useState, useEffect } from 'react';
import Modal from '@/Components/Modal';
import { Card, CardContent } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import { safeRoute } from '@/utils/route';

// ── Types ────────────────────────────────────────────────────────────
interface LoyaltyReward {
  id: number;
  name: string;
  description: string;
  type: string;
  points_required: number;
  value: number;
  unit: string;
  quantity_available: number | null;
  quantity_redeemed: number;
  is_limited: boolean;
  requires_approval: boolean;
  is_active: boolean;
  remaining_quantity: number | null;
  can_redeem: boolean;
}

interface Props {
  show: boolean;
  availablePoints: number;
  rewards: LoyaltyReward[];
  onClose: () => void;
  onRedeemed: () => void;
}

// ── Component ────────────────────────────────────────────────────────
export default function LoyaltyRedeemModal({ show, availablePoints, rewards, onClose, onRedeemed }: Props) {
  const [redeeming, setRedeeming] = useState<number | null>(null);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  // Reset message each time the modal opens
  useEffect(() => {
    if (show) {
      setMessage(null);
      setRedeeming(null);
    }
  }, [show]);

  const handleRedeem = async (rewardId: number) => {
    setRedeeming(rewardId);
    setMessage(null);

    try {
      const res = await fetch(safeRoute('client.loyalty.request-redemption'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '',
          Accept: 'application/json',
        },
        credentials: 'same-origin',
        body: JSON.stringify({ reward_id: rewardId }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage({ type: 'error', text: data.message || 'Unable to redeem reward. Please try again.' });
        return;
      }

      setMessage({
        type: 'success',
        text: data.message || 'Reward redeemed successfully!',
      });
      onRedeemed();
    } catch (error) {
      console.error('Error redeeming reward:', error);
      setMessage({ type: 'error', text: 'An unexpected error occurred. Please try again.' });
    } finally {
      setRedeeming(null);
    }
  };

  return (
    <Modal show={show} onClose={onClose} maxWidth="lg">
      <div className="p-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <IconMapper name="Gift" size={20} className="text-amber-600 dark:text-amber-400" />
            Redeem Points
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-300 dark:hover:bg-gray-800 transition-colors"
            aria-label="Close"
          >
            <IconMapper name="X" size={18} />
          </button>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          You have{' '}
          <span className="font-semibold text-amber-600 dark:text-amber-400">{Math.floor(availablePoints)}</span> points
          available. Choose a reward below to redeem.
        </p>

        {message && (
          <div
            className={`mb-4 p-3 rounded-lg border text-sm flex items-start gap-2 ${
              message.type === 'success'
                ? 'bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800 text-green-800 dark:text-green-200'
                : 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
            }`}
          >
            <IconMapper
              name={message.type === 'success' ? 'CheckCircle' : 'AlertCircle'}
              size={16}
              className="mt-0.5 shrink-0"
            />
            <span>{message.text}</span>
          </div>
        )}

        {rewards.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center text-gray-500 dark:text-gray-400">
              <p>No rewards available at this time</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
            {rewards.map((reward) => {
              const canRedeem = reward.can_redeem && availablePoints >= reward.points_required;
              return (
                <div
                  key={reward.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    canRedeem
                      ? 'border-green-200 dark:border-green-900 bg-green-50/40 dark:bg-green-950/10'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/40 dark:bg-gray-900'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-gray-900 dark:text-gray-100">{reward.name}</p>
                        <Badge variant={canRedeem ? 'success' : 'outline'}>
                          {Math.floor(reward.points_required)} pts
                        </Badge>
                        {reward.requires_approval && (
                          <Badge variant="warning">
                            <IconMapper name="Clock" size={12} className="mr-1" />
                            Requires approval
                          </Badge>
                        )}
                      </div>
                      {reward.description && (
                        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{reward.description}</p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                        <span className="text-gray-500 dark:text-gray-400">
                          Value:{' '}
                          <span className="font-medium text-gray-900 dark:text-gray-100">
                            {reward.value} {reward.unit}
                          </span>
                        </span>
                        {reward.is_limited && reward.remaining_quantity !== null && (
                          <span className="text-xs text-orange-600 dark:text-orange-400">
                            Only {reward.remaining_quantity} left
                          </span>
                        )}
                      </div>
                    </div>
                    <Button
                      className="shrink-0"
                      disabled={!canRedeem || redeeming === reward.id}
                      onClick={() => handleRedeem(reward.id)}
                    >
                      {redeeming === reward.id ? (
                        <>
                          <IconMapper name="Loader2" size={16} className="mr-1.5 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <IconMapper name="Gift" size={16} className="mr-1.5" />
                          Redeem
                        </>
                      )}
                    </Button>
                  </div>
                  {!canRedeem && (
                    <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                      Need {Math.floor(reward.points_required) - Math.floor(availablePoints)} more points
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
