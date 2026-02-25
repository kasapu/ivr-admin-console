import React from 'react';
import { Chip, ChipProps } from '@mui/material';
import type { MessageStatus } from '../../types';

const statusConfig: Record<string, { label: string; color: ChipProps['color']; bgcolor: string; textColor: string }> = {
  DRAFT: { label: 'Draft', color: 'default', bgcolor: '#F4F6F8', textColor: '#637381' },
  TEST: { label: 'Test', color: 'warning', bgcolor: '#FFF3E0', textColor: '#E65100' },
  PROD: { label: 'Prod', color: 'success', bgcolor: '#E8F5E9', textColor: '#2E7D32' },
  PENDING: { label: 'Pending', color: 'warning', bgcolor: '#FFF3E0', textColor: '#E65100' },
  APPROVED: { label: 'Approved', color: 'success', bgcolor: '#E8F5E9', textColor: '#2E7D32' },
  REJECTED: { label: 'Rejected', color: 'error', bgcolor: '#FFEBEE', textColor: '#C62828' },
};

interface StatusChipProps {
  status: string;
  size?: 'small' | 'medium';
}

export default function StatusChip({ status, size = 'small' }: StatusChipProps) {
  const config = statusConfig[status] || { label: status, color: 'default', bgcolor: '#F4F6F8', textColor: '#637381' };
  return (
    <Chip
      label={config.label}
      size={size}
      sx={{
        bgcolor: config.bgcolor,
        color: config.textColor,
        fontWeight: 600,
        fontSize: '0.7rem',
        height: size === 'small' ? 22 : 28,
        border: 'none',
      }}
    />
  );
}
