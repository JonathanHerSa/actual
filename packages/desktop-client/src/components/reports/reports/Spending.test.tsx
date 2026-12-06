import type { ReactNode } from 'react';

import type { SpendingWidget } from '@actual-app/core/types/models';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Spending } from './Spending';

const mocks = vi.hoisted(() => ({
  createSpendingSpreadsheet: vi.fn(() => async () => undefined),
  useResponsive: vi.fn(() => ({ isNarrowWidth: false })),
}));

const mockReportData = {
  intervalData: Array.from({ length: 28 }, () => ({
    compare: 1000,
    compareTo: 500,
    budget: 800,
    average: 600,
  })),
  averageRange: { months: ['2025-11', '2025-12', '2026-01'] },
};

const savedWidget: SpendingWidget = {
  id: 'spending-1',
  dashboard_page_id: 'page-1',
  type: 'spending-card',
  x: 0,
  y: 0,
  width: 4,
  height: 4,
  tombstone: false,
  meta: {
    compare: '2017-01',
    compareTo: '2016-12',
    isLive: true,
    mode: 'single-month',
  },
};

vi.mock('react-router', async importOriginal => ({
  ...(await importOriginal()),
  useParams: () => ({ id: savedWidget.id }),
}));

vi.mock('@actual-app/components/hooks/useResponsive', () => ({
  useResponsive: mocks.useResponsive,
}));

vi.mock('#components/Page', () => ({
  Page: ({ header, children }: { header: ReactNode; children: ReactNode }) => (
    <div>
      {header}
      {children}
    </div>
  ),
  PageHeader: ({ title }: { title: ReactNode }) => <div>{title}</div>,
  MobilePageHeader: ({ title }: { title: ReactNode }) => <div>{title}</div>,
}));

vi.mock('#components/EditablePageHeaderTitle', () => ({
  EditablePageHeaderTitle: ({ title }: { title: string }) => <div>{title}</div>,
}));

vi.mock('#components/filters/FiltersMenu', () => ({
  FilterButton: () => <button type="button">Filter</button>,
}));

vi.mock('#components/filters/AppliedFilters', () => ({
  AppliedFilters: () => null,
}));

vi.mock('#components/reports/graphs/SpendingGraph', () => ({
  SpendingGraph: () => <div data-testid="spending-graph" />,
}));

vi.mock('#components/reports/spreadsheets/spending-spreadsheet', () => ({
  createSpendingSpreadsheet: mocks.createSpendingSpreadsheet,
}));

vi.mock('#components/reports/useReport', () => ({
  useReport: () => mockReportData,
}));

vi.mock('#hooks/useDashboardWidget', () => ({
  useDashboardWidget: () => ({ data: savedWidget, isLoading: false }),
}));

vi.mock('#hooks/useFormat', () => ({
  useFormat: () => (value: number | string) => String(value),
}));

vi.mock('#hooks/useLocale', async () => {
  const { enUS } = await import('date-fns/locale');
  return { useLocale: () => enUS, useLanguage: () => 'en' };
});

vi.mock('#hooks/useNavigate', () => ({
  useNavigate: () => vi.fn(),
}));

vi.mock('#hooks/useRuleConditionFilters', () => ({
  useRuleConditionFilters: () => ({
    conditions: [],
    conditionsOp: 'and',
    onApply: vi.fn(),
    onDelete: vi.fn(),
    onUpdate: vi.fn(),
    onConditionsOpChange: vi.fn(),
  }),
}));

vi.mock('#hooks/useSyncedPref', () => ({
  useSyncedPref: () => ['envelope'],
}));

vi.mock('#notifications/notificationsSlice', () => ({
  addNotification: vi.fn(),
}));

vi.mock('#redux', () => ({
  useDispatch: () => vi.fn(),
}));

vi.mock('#reports/mutations', () => ({
  useUpdateDashboardWidgetMutation: () => ({ mutate: vi.fn() }),
}));

describe('Spending', () => {
  beforeEach(() => {
    mocks.createSpendingSpreadsheet.mockClear();
    mocks.useResponsive.mockReturnValue({ isNarrowWidth: false });
  });

  it('renders MonthPicker triggers in single-month mode and switches to Static when compare month changes', () => {
    render(<Spending />);

    const triggers = screen.getAllByTestId('month-picker-trigger');
    expect(triggers).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Live' })).toBeInTheDocument();

    fireEvent.click(triggers[0]);
    fireEvent.click(screen.getByRole('button', { name: 'February 2017' }));

    expect(screen.getByRole('button', { name: 'Static' })).toBeInTheDocument();
    expect(mocks.createSpendingSpreadsheet).toHaveBeenLastCalledWith(
      expect.objectContaining({
        compare: '2017-02',
      }),
    );
  });

  it('keeps the compare MonthPicker and renders the comparison Select in Average and Budgeted modes', () => {
    render(<Spending />);

    fireEvent.click(screen.getByRole('button', { name: 'Average' }));
    expect(screen.getAllByTestId('month-picker-trigger')).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: 'Last 3 months' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Budgeted' }));
    expect(screen.getAllByTestId('month-picker-trigger')).toHaveLength(1);
    const budgetedElements = screen.getAllByRole('button', {
      name: 'Budgeted',
    });
    expect(budgetedElements.length).toBeGreaterThanOrEqual(2);
  });
});
