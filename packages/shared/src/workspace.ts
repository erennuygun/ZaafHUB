export interface Area {
  id: string;
  name: string;
  description: string;
  items: [name: string, owner: string, status: string][];
  caseIds: string[];
}

export const AREAS: Area[] = [
  {
    id: 'documents',
    name: 'Product catalog',
    description: 'Product pages, reviews, media and catalog exports.',
    items: [
      ['Product catalog', 'Support', 'Published'],
      ['Seasonal collection export', 'Operations', 'Ready'],
      ['Product review attachments', 'Product', 'In review'],
    ],
    caseIds: ['web-01', 'web-02', 'web-04', 'web-05', 'web-06', 'web-07', 'web-08', 'web-10', 'api-05'],
  },
  {
    id: 'billing',
    name: 'Checkout and billing',
    description: 'Invoices, checkout requests and stock reservations.',
    items: [
      ['Invoice NS-1042', 'Finance', 'Paid'],
      ['Invoice NS-1043', 'Finance', 'Open'],
      ['Stock reservation review', 'Operations', 'Awaiting review'],
    ],
    caseIds: ['api-01', 'api-06', 'api-07'],
  },
  {
    id: 'accounts',
    name: 'Accounts',
    description: 'Workspace membership, identity and account settings.',
    items: [
      ['Alex Morgan', 'Finance', 'Approver'],
      ['Jamie Park', 'Operations', 'Member'],
      ['Sam Rivera', 'Engineering', 'Administrator'],
    ],
    caseIds: [
      'web-09',
      'web-11',
      'web-12',
      'web-16',
      'web-19',
      'web-20',
      'api-02',
      'api-03',
      'api-04',
      'api-12',
    ],
  },
  {
    id: 'operations',
    name: 'Integrations',
    description: 'Gateway, background services, deployments and supplier integrations.',
    items: [
      ['Shipping provider', 'Operations', 'Connected'],
      ['Document import worker', 'Engineering', 'Healthy'],
      ['Release pipeline', 'Engineering', 'Passing'],
    ],
    caseIds: [
      'web-03',
      'web-13',
      'web-14',
      'web-15',
      'web-17',
      'web-18',
      'api-08',
      'api-09',
      'api-10',
      'api-11',
    ],
  },
  {
    id: 'mobile',
    name: 'Mobile',
    description: 'Device diagnostics, application settings and release checks.',
    items: [
      ['iOS client', 'Workspace Apps', 'Available'],
      ['Android client', 'Workspace Apps', 'Available'],
      ['Release checklist', 'Release Engineering', 'In review'],
    ],
    caseIds: Array.from({ length: 20 }, (_, index) => `mobile-${String(index + 1).padStart(2, '0')}`),
  },
  {
    id: 'assistant',
    name: 'Assistant',
    description: 'Document retrieval, model configuration and workflow review.',
    items: [
      ['Support assistant', 'Support', 'Available'],
      ['Workspace search index', 'Engineering', 'Current'],
      ['Model registry', 'Release Engineering', 'Approved'],
    ],
    caseIds: Array.from({ length: 8 }, (_, index) => `ai-${String(index + 1).padStart(2, '0')}`),
  },
];

export function areaForCase(id: string) {
  return AREAS.find((area) => area.caseIds.includes(id));
}
