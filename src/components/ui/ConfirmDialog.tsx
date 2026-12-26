'use client';

import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  /** When set, the user must type a reason (min 3 characters) that is passed to onConfirm. */
  requireReason?: boolean;
  pending?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void | Promise<void>;
}

const MIN_REASON_LENGTH = 3;

export function ConfirmDialog({ open, title, message, confirmLabel, requireReason, pending, onClose, onConfirm }: ConfirmDialogProps) {
  const [reason, setReason] = useState('');
  const close = () => {
    setReason('');
    onClose();
  };
  const reasonValid = !requireReason || reason.trim().length >= MIN_REASON_LENGTH;

  return (
    <Modal open={open} title={title} size="sm" onClose={close}>
      <div className="confirm-body">
        <div className="confirm-icon">
          <AlertTriangle size={28} />
        </div>
        <p className="muted">{message}</p>
        {requireReason && (
          <textarea
            className="input"
            rows={3}
            placeholder="Reason (required)"
            value={reason}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
          />
        )}
        <div className="form-actions w-full">
          <Button variant="outline" onClick={close} disabled={pending}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={pending}
            disabled={!reasonValid}
            onClick={async () => {
              await onConfirm(reason.trim());
              setReason('');
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
