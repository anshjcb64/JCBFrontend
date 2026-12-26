'use client';

import type { FormEvent, ReactNode } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';

interface FormModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg';
  submitLabel: string;
  pending?: boolean;
  onClose: () => void;
  onSubmit: () => void | Promise<void>;
  children: ReactNode;
}

/** Modal + form + Cancel/Submit footer, shared by every create/edit dialog. */
export function FormModal({ open, title, subtitle, size, submitLabel, pending, onClose, onSubmit, children }: FormModalProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void onSubmit();
  };
  return (
    <Modal open={open} title={title} subtitle={subtitle} size={size} onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        {children}
        <div className="form-actions">
          <Button variant="outline" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" loading={pending}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
