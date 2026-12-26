import { http, QueryParams } from './http';
import type * as T from '@/types/api';

/**
 * Typed client for every API v1 endpoint, grouped by module. UI code never builds URLs itself.
 * Paths mirror backend/AshPro.Api/Constants/ApiRoutes.cs.
 */
const v1 = (path: string) => `/api/v1${path}`;

type Query = QueryParams;
type Signal = AbortSignal | undefined;

const list = <R>(path: string) => (query: Query = {}, signal?: Signal) => http.get<R>(v1(path), query, signal);
const cancel = (path: string) => (id: string, reason: string) => http.patch<void>(v1(`${path}/${id}/cancel`), { reason });

export const api = {
  auth: {
    status: () => http.get<T.PublicSettings>(v1('/auth/status')),
    me: (signal?: Signal) => http.get<T.SessionUser>(v1('/auth/me'), undefined, signal),
    login: (email: string, password: string) => http.post<T.SessionUser>(v1('/auth/login'), { email, password }),
    sendOtp: (email: string) => http.post<{ message: string }>(v1('/auth/send-otp'), { email }),
    verifyOtp: (email: string, code: string) => http.post<T.SessionUser>(v1('/auth/verify-otp'), { email, code }),
    forgotPassword: (email: string) => http.post<{ message: string }>(v1('/auth/forgot-password'), { email }),
    resetPassword: (email: string, code: string, newPassword: string) =>
      http.post<{ message: string }>(v1('/auth/reset-password'), { email, code, newPassword }),
    logout: () => http.post<void>(v1('/auth/logout')),
  },

  referenceData: (signal?: Signal) => http.get<T.ReferenceData>(v1('/reference-data'), undefined, signal),

  settings: {
    update: (body: T.AppSettings) => http.put<T.AppSettings>(v1('/settings'), body),
    createCategory: (group: string, name: string) => http.post<T.ExpenseCategory>(v1('/expense-categories'), { group, name }),
    toggleCategory: (id: number) => http.patch<void>(v1(`/expense-categories/${id}/toggle-active`)),
  },

  vehicles: {
    list: list<T.PagedResult<T.Vehicle>>('/vehicles'),
    create: (body: T.VehicleInput & { rental?: T.RentalTermsInput }) => http.post<T.Vehicle>(v1('/vehicles'), body),
    update: (id: string, body: T.VehicleInput) => http.put<T.Vehicle>(v1(`/vehicles/${id}`), body),
    setStatus: (id: string, statusCode: string) => http.patch<void>(v1(`/vehicles/${id}/status`), { statusCode }),
    archive: (id: string) => http.delete<void>(v1(`/vehicles/${id}`)),
  },

  rentalContracts: {
    list: list<T.PagedResult<T.RentalContract>>('/rental-contracts'),
    create: (body: T.RentalTermsInput & { vehicleId: string }) => http.post<T.RentalContract>(v1('/rental-contracts'), body),
    release: (id: string, releasedOn: string) => http.patch<void>(v1(`/rental-contracts/${id}/release`), { releasedOn }),
    pay: (id: string, body: T.MoneyInput) => http.post<T.Money>(v1(`/rental-contracts/${id}/payments`), body),
  },

  vehicleDocuments: {
    list: list<T.PagedResult<T.VehicleDocument>>('/vehicle-documents'),
    create: (body: Record<string, unknown>) => http.post<T.VehicleDocument>(v1('/vehicle-documents'), body),
  },

  maintenance: {
    list: list<T.PagedResult<T.MaintenanceEntry>>('/maintenance-services'),
    create: (body: Record<string, unknown>) => http.post<T.MaintenanceEntry>(v1('/maintenance-services'), body),
  },

  drivers: {
    list: list<T.PagedResult<T.Driver>>('/drivers'),
    create: (body: T.DriverInput) => http.post<T.Driver>(v1('/drivers'), body),
    update: (id: string, body: T.DriverInput) => http.put<T.Driver>(v1(`/drivers/${id}`), body),
    archive: (id: string) => http.delete<void>(v1(`/drivers/${id}`)),
  },

  attendance: {
    byDate: (date: string, signal?: Signal) => http.get<T.AttendanceDay>(v1('/driver-attendance'), { date }, signal),
    create: (body: Record<string, unknown>) => http.post<T.Attendance>(v1('/driver-attendance'), body),
  },

  driverAdvances: {
    list: list<T.PagedSummaryResult<T.DriverAdvance, T.AmountSummary>>('/driver-advances'),
    create: (body: T.MoneyInput & { driverId: string; reason?: string }) => http.post<T.DriverAdvance>(v1('/driver-advances'), body),
    cancel: cancel('/driver-advances'),
  },

  customers: {
    list: list<T.PagedSummaryResult<T.Customer, T.CustomerTotals>>('/customers'),
    create: (body: T.CustomerInput) => http.post<T.Customer>(v1('/customers'), body),
    update: (id: string, body: T.CustomerInput) => http.put<T.Customer>(v1(`/customers/${id}`), body),
    archive: (id: string) => http.delete<void>(v1(`/customers/${id}`)),
  },

  customerReceipts: {
    list: list<T.PagedSummaryResult<T.CustomerReceipt, T.AmountSummary>>('/customer-receipts'),
    create: (body: T.MoneyInput & { transactionTypeCode: string; customerId: string; siteId?: string }) =>
      http.post<T.CustomerReceipt>(v1('/customer-receipts'), body),
    cancel: cancel('/customer-receipts'),
  },

  sites: {
    list: list<T.PagedResult<T.Site>>('/sites'),
    create: (body: T.SiteInput & { initialRatePerChakkar?: number }) => http.post<T.Site>(v1('/sites'), body),
    update: (id: string, body: T.SiteInput) => http.put<T.Site>(v1(`/sites/${id}`), body),
    setStatus: (id: string, statusCode: string) => http.patch<void>(v1(`/sites/${id}/status`), { statusCode }),
    rates: (id: string, signal?: Signal) => http.get<T.SiteRate[]>(v1(`/sites/${id}/rates`), undefined, signal),
    addRate: (id: string, body: { ratePerChakkar: number; effectiveFrom: string; notes?: string }) =>
      http.post<T.SiteRate>(v1(`/sites/${id}/rates`), body),
  },

  trips: {
    list: list<T.PagedSummaryResult<T.Trip, T.TripSummary>>('/trips'),
    create: (body: Record<string, unknown>) => http.post<T.Trip>(v1('/trips'), body),
    cancel: cancel('/trips'),
  },

  fuelPurchases: {
    list: list<T.PagedSummaryResult<T.FuelPurchase, T.FuelSummary>>('/fuel-purchases'),
    create: (body: Record<string, unknown>) => http.post<T.FuelPurchase>(v1('/fuel-purchases'), body),
    cancel: cancel('/fuel-purchases'),
  },

  vehicleExpenses: {
    list: list<T.PagedSummaryResult<T.VehicleExpense, T.AmountSummary>>('/vehicle-expenses'),
    create: (body: Record<string, unknown>) => http.post<T.VehicleExpense>(v1('/vehicle-expenses'), body),
    cancel: cancel('/vehicle-expenses'),
  },

  officialExpenses: {
    list: list<T.PagedSummaryResult<T.OfficialExpense, T.AmountSummary>>('/official-expenses'),
    create: (body: Record<string, unknown>) => http.post<T.OfficialExpense>(v1('/official-expenses'), body),
    cancel: cancel('/official-expenses'),
  },

  generalExpenses: {
    list: list<T.PagedSummaryResult<T.GeneralExpense, T.AmountSummary>>('/general-expenses'),
    create: (body: Record<string, unknown>) => http.post<T.GeneralExpense>(v1('/general-expenses'), body),
    cancel: cancel('/general-expenses'),
  },

  ledger: {
    list: list<T.PagedSummaryResult<T.LedgerEntry, T.LedgerSummary>>('/financial-transactions'),
    position: (signal?: Signal) => http.get<T.FinancialPosition>(v1('/financial-transactions/position'), undefined, signal),
  },

  dashboard: {
    operations: (signal?: Signal) => http.get<T.OperationsDashboard>(v1('/dashboard/operations'), undefined, signal),
    finance: (signal?: Signal) => http.get<T.FinanceDashboard>(v1('/dashboard/finance'), undefined, signal),
  },

  reports: {
    profitLoss: (range: T.DateRange, signal?: Signal) => http.get<T.ProfitLoss>(v1('/reports/profit-loss'), { ...range }, signal),
    vehicleProfitability: (range: T.DateRange, signal?: Signal) =>
      http.get<T.VehicleProfitability[]>(v1('/reports/vehicle-profitability'), { ...range }, signal),
    driverPerformance: (range: T.DateRange, signal?: Signal) =>
      http.get<T.DriverPerformance[]>(v1('/reports/driver-performance'), { ...range }, signal),
  },

  users: {
    list: list<T.PagedResult<T.ManagedUser>>('/users'),
    create: (body: { fullName: string; email: string; phone?: string; password: string; roleCode: string }) =>
      http.post<T.ManagedUser>(v1('/users'), body),
    toggleActive: (id: string) => http.patch<void>(v1(`/users/${id}/toggle-active`)),
  },

  auditLogs: {
    list: list<T.PagedResult<T.AuditLog>>('/audit-logs'),
  },
};
