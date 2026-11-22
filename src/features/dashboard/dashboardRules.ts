import { can } from '../auth/permissions';

export type PendingRow = {
  key: string;
  label: string;
  count: number;
  detail: string;
  action: 'Review' | 'View';
  link: string;
};

export type DepartmentSlice = {
  name: string;
  count: number;
  percent: number;
  departments?: number;
};

export type OverviewCount = {
  name: string;
  count: number;
};

export type EmployeeOverview = {
  total: number;
  recordStatus: OverviewCount[];
  employmentType: OverviewCount[];
};

export type DashboardSummary = {
  approvals: PendingRow[];
  departments: { total: number; slices: DepartmentSlice[] } | null;
  employeeOverview: EmployeeOverview | null;
};

export const RECORD_STATUSES = ['Active', 'Inactive', 'On Leave', 'Resigned'];
export const EMPLOYMENT_TYPES = ['Regular', 'Probationary', 'Part-Time', 'Contractual', 'Project-Based', 'Temporary'];

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function pendingApprovals(
  _user?: { id?: string; role?: string },
  data: { claims?: unknown[]; runs?: unknown[]; hmo?: { enrollments: number; dependents: number } } = {}
): PendingRow[] {
  const rows: PendingRow[] = [];
  const claims = Array.isArray(data.claims) ? data.claims : [];
  const runs = Array.isArray(data.runs) ? data.runs : [];
  const hmo = data.hmo ?? { enrollments: 0, dependents: 0 };

  if (can('claims.view')) {
    const count = claims.filter((c: any) => c?.approvalStatus === 'Pending Approval' || c?.status === 'Pending Approval').length;
    rows.push({
      key: 'claims',
      label: 'Claims',
      count,
      detail: can('claims.approve') ? `${plural(count, 'claim')} to verify` : `${plural(count, 'claim')} awaiting review`,
      action: 'Review',
      link: '/claims-reimbursement/claims?status=pending'
    });
  }
  if (can('payroll.approve')) {
    const count = runs.filter((r: any) => r?.status === 'Pending Approval').length;
    rows.push({
      key: 'payroll-approval',
      label: 'Payroll',
      count,
      detail: `${plural(count, 'run')} awaiting approval`,
      action: 'Review',
      link: '/payroll?status=Pending%20Approval'
    });
  }
  if (can('payroll.release')) {
    const count = runs.filter((r: any) => ['Approved', 'Funded', 'Exported'].includes(r?.status)).length;
    rows.push({
      key: 'payroll-payment',
      label: 'Payroll',
      count,
      detail: `${plural(count, 'run')} awaiting export/payment`,
      action: 'View',
      link: '/payroll?status=Approved,Funded,Exported'
    });
  }
  if (can('hmo.view')) {
    const count = (hmo.enrollments || 0) + (hmo.dependents || 0);
    rows.push({
      key: 'hmo',
      label: 'HMO Members',
      count,
      detail: `${plural(count, 'member')} awaiting approval`,
      action: 'View',
      link: !hmo.enrollments && hmo.dependents ? '/hmo-benefits/hmo/dependents?status=pending' : '/hmo-benefits/hmo/employee-enrollment?status=pending'
    });
  }
  return rows;
}

export function departmentBreakdown(employees: Array<{ status?: string; department?: string | null }>, top = 5): { total: number; slices: DepartmentSlice[] } {
  const counts = new Map<string, number>();
  for (const employee of employees) {
    if (String(employee?.status ?? '') !== 'Active') continue;
    const name = String(employee.department ?? '').trim() || 'Unassigned';
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const sorted = [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const slices = sorted.length > top + 1
    ? [...sorted.slice(0, top), { name: 'Other', count: sorted.slice(top).reduce((t, s) => t + s.count, 0), departments: sorted.length - top }]
    : sorted;
  const total = slices.reduce((t, s) => t + s.count, 0);
  if (!total) return { total: 0, slices: [] };
  const exact = slices.map(s => s.count / total * 100), floors = exact.map(Math.floor);
  let left = 100 - floors.reduce((t, v) => t + v, 0);
  for (const i of exact.map((v, i) => [v - floors[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(([, i]) => i)) {
    if (left-- <= 0) break;
    floors[i]++;
  }
  return { total, slices: slices.map((s, i) => ({ ...s, percent: floors[i] })) };
}

export function employeeOverview(employees: Array<{ status?: string | null; employmentStatus?: string | null; employment_status?: string | null }>): EmployeeOverview {
  const record: Record<string, number> = Object.fromEntries(RECORD_STATUSES.map(name => [name, 0]));
  const types: Record<string, number> = Object.fromEntries([...EMPLOYMENT_TYPES, 'Not recorded'].map(name => [name, 0]));
  for (const employee of employees) {
    const status = String(employee?.status ?? '');
    const employment = String(employee?.employmentStatus ?? employee?.employment_status ?? '');
    const recordKey = employment === 'Resigned' ? 'Resigned' : status === 'On Leave' || employment === 'On Leave' ? 'On Leave' : status === 'Inactive' ? 'Inactive' : 'Active';
    record[recordKey] = (record[recordKey] ?? 0) + 1;
    const typeKey = EMPLOYMENT_TYPES.includes(employment) ? employment : 'Not recorded';
    types[typeKey] = (types[typeKey] ?? 0) + 1;
  }
  return {
    total: employees.length,
    recordStatus: RECORD_STATUSES.map(name => ({ name, count: record[name] ?? 0 })),
    employmentType: [...EMPLOYMENT_TYPES, 'Not recorded'].map(name => ({ name, count: types[name] ?? 0 })),
  };
}
