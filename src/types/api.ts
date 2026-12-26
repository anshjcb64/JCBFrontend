/** TypeScript mirrors of the API contracts (backend/AshPro.Api/Contracts). Dates are ISO strings (yyyy-MM-dd). */

export type Guid = string;
export type IsoDate = string;
export type IsoDateTime = string;

// ---------- Common ----------
export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PagedSummaryResult<T, S> extends PagedResult<T> {
  summary: S;
}

export interface ListQuery {
  page?: number;
  pageSize?: number;
  search?: string;
}

export interface DateRange {
  from?: IsoDate;
  to?: IsoDate;
}

export interface LookupItem {
  code: string;
  label: string;
}

export interface CodeCount {
  code: string;
  count: number;
}

export interface AmountSummary {
  count: number;
  totalAmount: number;
}

export interface Money {
  txnId: Guid;
  date: IsoDate;
  amount: number;
  paymentModeCode: string;
  referenceNumber?: string | null;
  remarks?: string | null;
  isCancelled: boolean;
  cancellationReason?: string | null;
}

export interface MoneyInput {
  date: IsoDate;
  amount: number;
  paymentModeCode: string;
  referenceNumber?: string;
  remarks?: string;
}

// ---------- Auth & reference ----------
export interface SessionUser {
  id: Guid;
  email: string;
  name: string;
  roleCode: string;
  roleLabel: string;
  permissions: string[];
}

export interface PublicSettings {
  companyName: string;
  tagline?: string | null;
  supportPhone?: string | null;
  supportEmail?: string | null;
  passwordMinLength: number;
  otpAvailable: boolean;
}

export interface AppSettings {
  companyName: string;
  tagline?: string | null;
  supportPhone?: string | null;
  supportEmail?: string | null;
  dispatchPhone?: string | null;
  operationsEmail?: string | null;
  currencyCode: string;
  locale: string;
  documentExpiryWarningDays: number;
  defaultReportRangeDays: number;
  otpExpiryMinutes: number;
  otpLength: number;
}

export interface Role { code: string; label: string; description: string; permissions: string[] }
export interface PaymentMode { code: string; label: string; settlementAccount: string }
export interface TransactionType { code: string; label: string; direction: string; isExpense: boolean }
export interface SiteStatus { code: string; label: string; isOpen: boolean }
export interface ExpenseCategory { id: number; group: string; name: string; isActive: boolean }

export interface ReferenceData {
  settings: AppSettings;
  roles: Role[];
  paymentModes: PaymentMode[];
  transactionTypes: TransactionType[];
  siteStatuses: SiteStatus[];
  expenseCategories: ExpenseCategory[];
  lookups: Record<string, LookupItem[]>;
  maxPageSize: number;
  passwordMinLength: number;
}

// ---------- Fleet ----------
export interface Vehicle {
  id: Guid;
  registrationNumber: string;
  vehicleTypeCode: string;
  ownershipTypeCode: string;
  model?: string | null;
  purchaseDate?: IsoDate | null;
  openingOdometer: number;
  currentOdometer: number;
  vehicleStatusCode: string;
  notes?: string | null;
  createdAt: IsoDateTime;
  activeRental?: { rentalContractId: Guid; ownerName: string; ownerPhone?: string | null } | null;
}

export interface VehicleInput {
  registrationNumber: string;
  vehicleTypeCode: string;
  ownershipTypeCode: string;
  model?: string;
  purchaseDate?: IsoDate;
  openingOdometer: number;
  notes?: string;
}

export interface RentalTermsInput {
  ownerName: string;
  ownerPhone?: string;
  rentBasisCode: string;
  rentRate: number;
  hiredOn: IsoDate;
  notes?: string;
}

export interface RentalContract {
  id: Guid;
  vehicleId: Guid;
  registrationNumber: string;
  ownerId: Guid;
  ownerName: string;
  ownerPhone?: string | null;
  rentBasisCode: string;
  rentRate: number;
  hiredOn: IsoDate;
  releasedOn?: IsoDate | null;
  accruedRent: number;
  amountPaid: number;
  pendingAmount: number;
  notes?: string | null;
}

export interface VehicleDocument {
  id: Guid;
  vehicleId: Guid;
  registrationNumber: string;
  documentTypeCode: string;
  documentNumber: string;
  issueDate?: IsoDate | null;
  expiryDate?: IsoDate | null;
  notes?: string | null;
  isExpiringSoon: boolean;
}

export interface MaintenanceEntry {
  id: Guid;
  vehicleId: Guid;
  registrationNumber: string;
  maintenanceType: string;
  serviceDate: IsoDate;
  serviceOdometer?: number | null;
  nextServiceDate?: IsoDate | null;
  nextServiceOdometer?: number | null;
  description?: string | null;
  cost?: number | null;
  costCancelled: boolean;
}

// ---------- Crew ----------
export interface BankAccountInput { accountHolder: string; bankName: string; accountNumber: string; ifsc: string }

export interface Driver {
  id: Guid;
  fullName: string;
  mobile: string;
  joiningDate?: IsoDate | null;
  licenseNumber?: string | null;
  licenseExpiry?: IsoDate | null;
  address?: string | null;
  upiId?: string | null;
  assignedVehicleId?: Guid | null;
  assignedVehicleRegistration?: string | null;
  driverStatusCode: string;
  dailyWage?: number | null;
  notes?: string | null;
  bankAccount?: { accountHolder: string; bankName: string; accountNumberMasked: string; ifsc: string } | null;
  createdAt: IsoDateTime;
}

export interface DriverInput {
  fullName: string;
  mobile: string;
  joiningDate?: IsoDate;
  licenseNumber?: string;
  licenseExpiry?: IsoDate;
  address?: string;
  upiId?: string;
  assignedVehicleId?: Guid;
  driverStatusCode?: string;
  dailyWage: number;
  notes?: string;
  bankAccount?: BankAccountInput;
}

export interface Attendance {
  id: Guid;
  driverId: Guid;
  driverName: string;
  workDate: IsoDate;
  isPresent: boolean;
  vehicleId?: Guid | null;
  vehicleRegistration?: string | null;
  shiftCode: string;
  dailyWage: number;
  deductions: { deductionTypeCode: string; amount: number }[];
  totalDeductions: number;
  netPayable: number;
  chakkarCount: number;
  remarks?: string | null;
}

export interface AttendanceDay {
  items: Attendance[];
  summary: { present: number; absent: number; chakkars: number; netPayable: number };
}

export interface DriverAdvance { id: Guid; driverId: Guid; driverName: string; reason?: string | null; money: Money }

// ---------- Clients ----------
export interface Customer {
  id: Guid;
  contactName: string;
  companyName?: string | null;
  mobile: string;
  billingAddress?: string | null;
  gstin?: string | null;
  paymentTermCode?: string | null;
  openingBalance: number;
  notes?: string | null;
  totalBilling: number;
  totalAdvance: number;
  totalPayment: number;
  outstanding: number;
  createdAt: IsoDateTime;
}

export interface CustomerInput {
  contactName: string;
  companyName?: string;
  mobile: string;
  billingAddress?: string;
  gstin?: string;
  paymentTermCode?: string;
  openingBalance: number;
  notes?: string;
}

export interface CustomerTotals { billing: number; advances: number; payments: number; outstanding: number }

export interface CustomerReceipt {
  id: Guid;
  transactionTypeCode: string;
  customerId: Guid;
  customerName: string;
  siteId?: Guid | null;
  siteName?: string | null;
  money: Money;
}

export interface Site {
  id: Guid;
  customerId: Guid;
  customerName: string;
  siteName: string;
  location?: string | null;
  startDate?: IsoDate | null;
  expectedEndDate?: IsoDate | null;
  distanceKm?: number | null;
  contractTypeCode?: string | null;
  targetChakkar: number;
  siteStatusCode: string;
  notes?: string | null;
  completedChakkar: number;
  remainingChakkar: number;
  progressPercent: number;
  totalRevenue: number;
  currentRate?: number | null;
}

export interface SiteInput {
  customerId: Guid;
  siteName: string;
  location?: string;
  startDate?: IsoDate;
  expectedEndDate?: IsoDate;
  distanceKm?: number;
  contractTypeCode?: string;
  targetChakkar: number;
  notes?: string;
}

export interface SiteRate { id: Guid; siteId: Guid; ratePerChakkar: number; effectiveFrom: IsoDate; effectiveTo?: IsoDate | null; notes?: string | null }

// ---------- Operations ----------
export interface Trip {
  id: Guid;
  tripDate: IsoDate;
  shiftCode: string;
  vehicleId: Guid;
  vehicleRegistration: string;
  driverId: Guid;
  driverName: string;
  siteId: Guid;
  siteName: string;
  customerId: Guid;
  customerName: string;
  chakkarCount: number;
  applicableRate: number;
  totalAmount: number;
  notes?: string | null;
  isCancelled: boolean;
  cancellationReason?: string | null;
}

export interface TripSummary { count: number; chakkars: number; revenue: number }

export interface FuelPurchase {
  id: Guid;
  vehicleId: Guid;
  vehicleRegistration: string;
  driverId?: Guid | null;
  driverName?: string | null;
  fuelTypeCode: string;
  litres: number;
  ratePerLitre: number;
  odometerReading?: number | null;
  vendor?: string | null;
  money: Money;
}

export interface FuelSummary { count: number; litres: number; cost: number; averageRate: number }

export interface VehicleExpense { id: Guid; vehicleId: Guid; vehicleRegistration: string; expenseCategoryId: number; categoryName: string; vendor?: string | null; money: Money }
export interface OfficialExpense { id: Guid; authority: string; purpose: string; receiptNumber?: string | null; vehicleId?: Guid | null; vehicleRegistration?: string | null; siteId?: Guid | null; siteName?: string | null; money: Money }
export interface GeneralExpense { id: Guid; expenseCategoryId: number; categoryName: string; description?: string | null; money: Money }

// ---------- Finance ----------
export interface LedgerEntry {
  id: Guid;
  date: IsoDate;
  transactionTypeCode: string;
  direction: string;
  amount: number;
  signedAmount: number;
  paymentModeCode: string;
  settlementAccount: string;
  referenceNumber?: string | null;
  counterparty?: string | null;
}

export interface LedgerSummary { moneyIn: number; moneyOut: number; net: number }

export interface FinancialPosition {
  liquidity: { settlementAccount: string; balance: number }[];
  customerReceivable: number;
  customerAdvances: number;
  driverNetWages: number;
  driverAdvancesPaid: number;
  rentalPayable: number;
}

export interface ProfitLoss {
  from: IsoDate;
  to: IsoDate;
  revenue: number;
  driverWages: number;
  expenseLines: { transactionTypeCode: string; amount: number }[];
  totalExpenses: number;
  netProfit: number;
}

export interface VehicleProfitability {
  vehicleId: Guid;
  registrationNumber: string;
  vehicleTypeCode: string;
  revenue: number;
  fuelCost: number;
  vehicleExpenses: number;
  officialExpenses: number;
  driverWages: number;
  totalExpenses: number;
  profit: number;
}

export interface DriverPerformance {
  driverId: Guid;
  driverName: string;
  attendanceDays: number;
  presentDays: number;
  chakkars: number;
  averageChakkarPerDay: number;
  wages: number;
  advances: number;
  netPayable: number;
}

export interface OperationsDashboard {
  today: IsoDate;
  todayChakkars: number;
  monthChakkars: number;
  driversPresent: number;
  driversAbsent: number;
  vehiclesByStatus: CodeCount[];
  vehiclesByOwnership: CodeCount[];
  sitesByStatus: CodeCount[];
  openSites: { siteId: Guid; siteName: string; customerName: string; target: number; completed: number; progressPercent: number; currentRate?: number | null }[];
  expiringDocuments: { vehicleId: Guid; registrationNumber: string; documentTypeCode: string; expiryDate: IsoDate; isExpired: boolean }[];
}

export interface FinanceDashboard {
  lifetimeRevenue: number;
  lifetimeExpenses: number;
  lifetimeNetProfit: number;
  position: FinancialPosition;
}

// ---------- Admin ----------
export interface ManagedUser { id: Guid; fullName: string; email: string; phone?: string | null; roleCode: string; isActive: boolean; createdAt: IsoDateTime }

export interface AuditLog {
  id: number;
  occurredAt: IsoDateTime;
  actorName?: string | null;
  actionCode: string;
  moduleCode: string;
  recordId?: Guid | null;
  oldValue?: string | null;
  newValue?: string | null;
}
