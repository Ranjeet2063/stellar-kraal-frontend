import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import InvestorPage from '@/app/investor/page';
import FarmerDashboard from '@/app/farmer/page';
import { AnimalCard } from '@/components/AnimalCard';
import { MobileWalletModal } from '@/components/MobileWalletModal';
import * as api from '@/lib/api';

jest.mock('@/lib/api', () => ({
  getLoans: jest.fn(),
  getMyKraal: jest.fn(),
  registerAnimal: jest.fn(),
}));

jest.mock('@/lib/useFreighter', () => ({
  useFreighter: () => ({ publicKey: null, isConnecting: false, connect: jest.fn() }),
}));

jest.mock('@/lib/useMobileWallet', () => ({
  useMobileWallet: () => ({
    publicKey: null,
    status: 'idle',
    wcUri: null,
    error: null,
    isWalletConnectAvailable: false,
    connect: jest.fn(),
  }),
}));

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('Financial tables & kraal accessibility (#26)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders InvestorPage table with caption, th[scope="col"], units, and accessible status labels', async () => {
    (api.getLoans as jest.Mock).mockResolvedValue([
      {
        id: 'loan-1',
        contractLoanId: 'C1',
        principal: '1000000000', // $100.00
        interestRate: 5,
        status: 'ACTIVE',
        createdAt: '2026-01-01T00:00:00Z',
        livestock: {
          id: 'ani-1',
          rfidTag: 'ZA-001',
          animalType: 'cattle',
          breed: 'Nguni',
          weightKg: 450,
          ageMonths: 36,
          healthStatus: 'HEALTHY',
          appraisedValue: '1500000000', // $150.00
          verificationStatus: 'VERIFIED',
        },
      },
    ]);

    renderWithQuery(<InvestorPage />);

    const table = await screen.findByRole('table', { name: /livestock-backed loan marketplace/i });
    expect(table).toBeInTheDocument();

    const headers = table.querySelectorAll('thead th');
    expect(headers).toHaveLength(7);
    headers.forEach((th) => {
      expect(th).toHaveAttribute('scope', 'col');
    });

    expect(screen.getByText('$150.00')).toBeInTheDocument();
    expect(screen.getByText('$100.00')).toBeInTheDocument();
    expect(screen.getAllByText('USDC').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('loan-to-value')).toBeInTheDocument();
    expect(screen.getByLabelText('Loan status: ACTIVE')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Fund Nguni cattle loan of \$100\.00 USDC/i }),
    ).toBeInTheDocument();
  });

  it('renders AnimalCard with accessible value unit and verification status label', () => {
    render(
      <AnimalCard
        animal={{
          id: 'ani-2',
          rfidTag: 'ZA-002',
          animalType: 'goat',
          breed: 'Boer',
          weightKg: 60,
          ageMonths: 18,
          healthStatus: 'HEALTHY',
          appraisedValue: '500000000',
          verificationStatus: 'PENDING',
        }}
      />,
    );

    expect(screen.getByLabelText('Appraised value 50.00 USDC')).toBeInTheDocument();
    expect(screen.getByLabelText('Verification status: PENDING')).toBeInTheDocument();
  });

  it('traps focus in FarmerDashboard Register Animal modal and restores focus on Escape', async () => {
    (api.getMyKraal as jest.Mock).mockResolvedValue([]);
    renderWithQuery(<FarmerDashboard />);

    const triggerBtn = await screen.findByRole('button', { name: /\+ Register Animal/i });
    triggerBtn.focus();
    expect(document.activeElement).toBe(triggerBtn);

    fireEvent.click(triggerBtn);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(document.activeElement).toBe(dialog);

    // Shift+Tab from dialog container wraps to last focusable element (Cancel button)
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    const cancelBtn = screen.getByRole('button', { name: 'Cancel' });
    expect(document.activeElement).toBe(cancelBtn);

    // Tab from last focusable element wraps back to first focusable element (Species select)
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(screen.getByLabelText('Species'));

    // Escape closes modal and restores focus to triggering button
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(document.activeElement).toBe(triggerBtn);
  });

  it('traps focus in MobileWalletModal and restores focus on close', () => {
    function ModalHarness() {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open Wallet
          </button>
          <MobileWalletModal isOpen={open} onClose={() => setOpen(false)} />
        </>
      );
    }

    render(<ModalHarness />);
    const openBtn = screen.getByRole('button', { name: 'Open Wallet' });
    openBtn.focus();
    fireEvent.click(openBtn);

    const dialog = screen.getByRole('dialog');
    expect(document.activeElement).toBe(dialog);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(openBtn);
  });
});
