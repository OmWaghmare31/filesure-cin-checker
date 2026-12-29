// Based on SPEC.md and published CIN ownership-code references. Meanings are
// provisional. No live MCA database or full NIC 2008 table is included.
export const companyTypes: Readonly<Record<string, string>> = {
  PLC: 'Public limited company',
  PTC: 'Private limited company',
  OPC: 'One Person Company',
  NPL: 'Not-for-profit company',
  FTC: 'Foreign-related private company classification (provisional)',
  FLC: 'Foreign-related public company classification (provisional)',
  GOI: 'Government of India company',
  SGC: 'State government company',
  ULL: 'Public company with unlimited liability',
  ULT: 'Private company with unlimited liability',
  GAP: 'Public company limited by guarantee',
  GAT: 'Private company limited by guarantee',
}
