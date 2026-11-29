export type RoleId =
  | 'admin_vegen'
  | 'gerencia_pablo'
  | 'rrhh_ramiro'
  | 'dotacion_raquel'
  | 'deposito_rene'
  | 'supervisor_sector'
  | 'empleado_operativo';

export type HubModuleId =
  | 'inicio'
  | 'app_gestion'
  | 'galeria_7_apps'
  | 'apps_operativas'
  | 'organizacion'
  | 'gestion'
  | 'personal'
  | 'analitica'
  | 'configuracion';

export type MobileAppId =
  | 'alta_personal'
  | 'dotacion'
  | 'fichaje'
  | 'checklists'
  | 'compras'
  | 'inventarios'
  | 'mermas';

export type DeviceAccessMode = 'individual' | 'dispositivo_compartido';

export type SectorId =
  | 'cocina'
  | 'salon'
  | 'barra'
  | 'limpieza'
  | 'lavanderia'
  | 'deposito'
  | 'administracion';

export interface Sector {
  id: SectorId;
  name: string;
  shortName: string;
  description: string;
  supervisorEmployeeId: string;
  positions: string[];
  targetHeadcount: number;
}

export type ContractModality =
  | 'efectivo_tiempo_completo'
  | 'efectivo_tiempo_parcial'
  | 'eventual_temporada'
  | 'pasantia_formacion';

export type EmploymentStatus = 'activo' | 'periodo_prueba' | 'licencia' | 'inactivo';

export interface Employee {
  id: string;
  legajo: string;
  firstName: string;
  lastName: string;
  dni: string;
  cuil: string;
  phone: string;
  email: string;
  hireDate: string;
  contractModality: ContractModality;
  employmentStatus: EmploymentStatus;
  weeklyHours: number;
  sectorId: SectorId;
  position: string;
  supervisorId: string | null;
  assignmentEffectiveDate: string;
  roleId: RoleId;
  demoPin: string;
  isSupervisor?: boolean;
  createdBy: string;
  createdAt: string;
  notes?: string;
}

export type ShiftAssignmentType =
  | 'recurrente'
  | 'temporal'
  | 'cambio_turno'
  | 'reemplazo';

export interface ShiftAssignment {
  id: string;
  employeeId: string;
  sectorId: SectorId;
  position: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  isOvernight: boolean;
  weekdays: number[]; // 0 = Dom, 1 = Lun ... 6 = Sab
  effectiveStartDate: string; // YYYY-MM-DD
  effectiveEndDate?: string; // optional for open-ended
  assignmentType: ShiftAssignmentType;
  label: string;
  notes?: string;
  createdBy: string;
  createdAt: string;
  active: boolean;
}

export type AttendanceStatus =
  | 'programado'
  | 'declarado_presente'
  | 'verificado_presente'
  | 'ausente'
  | 'corregido';

export interface AttendanceVerification {
  id: string;
  verifiedByEmployeeId: string;
  verifiedByName: string;
  verifiedAt: string;
  outcome: 'verificado_presente' | 'ausente' | 'discrepancia' | 'correccion';
  notes: string;
  correctedEntryAt?: string;
  correctedExitAt?: string;
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  employeeId: string;
  shiftAssignmentId: string;
  sectorId: SectorId;
  position: string;
  scheduledStart: string;
  scheduledEnd: string;
  status: AttendanceStatus;
  declaredEntryAt?: string;
  declaredExitAt?: string;
  deviceContext?: DeviceAccessMode;
  eventSource?: string;
  verifications: AttendanceVerification[];
  hasDiscrepancy: boolean;
}

export type ChecklistFieldType =
  | 'checkbox'
  | 'text'
  | 'number'
  | 'quantity'
  | 'time'
  | 'temperature'
  | 'select'
  | 'observation'
  | 'evidence';

export interface ChecklistField {
  id: string;
  label: string;
  type: ChecklistFieldType;
  required: boolean;
  unit?: string;
  options?: string[];
  min?: number;
  max?: number;
  placeholder?: string;
}

export type ChecklistTiming = 'apertura' | 'servicio' | 'cierre' | 'turno';

export interface ChecklistTemplate {
  id: string;
  code: string;
  version: string;
  title: string;
  description: string;
  sectorId: SectorId;
  positions: string[]; // empty means all positions in sector
  timing: ChecklistTiming;
  estimatedMinutes: number;
  fields: ChecklistField[];
}

export interface ChecklistAuditEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  action: string;
  detail: string;
}

export type ChecklistCompletionStatus = 'borrador' | 'enviado';
export type ChecklistVerificationStatus =
  | 'pendiente'
  | 'verificado'
  | 'rechazado'
  | 'con_observaciones';

export interface ChecklistExecution {
  id: string;
  templateId: string;
  templateVersion: string;
  templateTitle: string;
  date: string;
  shiftAssignmentId?: string;
  shiftLabel: string;
  sectorId: SectorId;
  assignedEmployeeId: string;
  performingEmployeeId: string;
  registeredByUserId: string;
  values: Record<string, string | number | boolean>;
  completionStatus: ChecklistCompletionStatus;
  verificationStatus: ChecklistVerificationStatus;
  verifiedByEmployeeId?: string;
  verifiedAt?: string;
  verificationNotes?: string;
  submittedAt?: string;
  updatedAt: string;
  manualAssignmentId?: string;
  auditHistory: ChecklistAuditEntry[];
}

export interface ManualChecklistAssignment {
  id: string;
  date: string;
  templateId: string;
  assignedEmployeeId: string;
  sectorId: SectorId;
  shiftLabel: string;
  assignedByEmployeeId: string;
  assignedAt: string;
  reason: string;
}

export interface StorageLocation {
  id: string;
  name: string;
  zone: string;
  temperatureRange?: string;
}

export interface Supplier {
  id: string;
  name: string;
  cuit: string;
  contactName: string;
  whatsapp: string;
  email: string;
  categories: string[];
  leadTimeDays: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  sectorIds: SectorId[];
  storageLocationId: string;
  unit: string;
  altUnit?: string;
  conversionFactor?: number;
  recordedStock: number;
  minStock: number;
  maxStock: number;
  unitCostArs: number;
  defaultSupplierId: string;
  lastPhysicalCountAt?: string;
  lastPhysicalCountQty?: number;
  verificationStatus: 'verificado' | 'pendiente_conciliacion' | 'sin_conteo_reciente';
}

export interface InventoryCountRecord {
  id: string;
  productId: string;
  storageLocationId: string;
  expectedStock: number;
  countedQty: number;
  unit: string;
  discrepancy: number;
  countedByEmployeeId: string;
  countedByName: string;
  countedAt: string;
  sourceType: 'inventario_rutina' | 'verificacion_compra';
  sourcePurchaseRequestId?: string;
  observation?: string;
  reconciliationStatus: 'sin_diferencia' | 'pendiente_ajuste' | 'conciliado';
  reconciledByName?: string;
  reconciledAt?: string;
}

export type StockMovementType =
  | 'ajuste_inventario'
  | 'entrada_compra'
  | 'egreso_merma'
  | 'egreso_desperdicio'
  | 'consumo_operativo';

export interface StockMovement {
  id: string;
  productId: string;
  storageLocationId: string;
  type: StockMovementType;
  quantityDelta: number; // positive for entry, negative for exit
  unit: string;
  previousStock: number;
  resultingStock: number;
  actorEmployeeId: string;
  actorName: string;
  timestamp: string;
  referenceId: string;
  sourceApp: string;
  notes: string;
}

export type PurchaseRequestStatus =
  | 'pendiente_verificacion'
  | 'pendiente_aprobacion'
  | 'aprobada'
  | 'rechazada'
  | 'orden_generada';

export interface PurchaseRequestItem {
  id: string;
  productId: string;
  requestedQty: number;
  unit: string;
  requestNotes?: string;
  // Stage B: René's physical verification ONLY (no purchase qty decision)
  verifiedStockQty?: number;
  verifiedCountRecordId?: string;
  verificationNotes?: string;
  verifiedAt?: string;
  // Stage C: Pablo's final decision
  approvedQty?: number;
  decisionStatus?: 'pendiente' | 'aprobado' | 'rechazado';
  decisionReason?: string;
}

export interface PurchaseRequest {
  id: string;
  code: string;
  sectorId: SectorId;
  requestedByEmployeeId: string;
  requestedByName: string;
  submittedAt: string;
  status: PurchaseRequestStatus;
  generalNotes?: string;
  items: PurchaseRequestItem[];
  // Stage B metadata
  verifiedByEmployeeId?: string;
  verifiedByName?: string;
  verifiedAt?: string;
  // Stage C metadata
  decidedByEmployeeId?: string;
  decidedByName?: string;
  decidedAt?: string;
  decisionSummaryNotes?: string;
  // Stage D link
  purchaseOrderIds: string[];
}

export type PurchaseOrderStatus =
  | 'borrador'
  | 'pdf_generado'
  | 'enviada_manualmente'
  | 'recibida_completa';

export interface PurchaseOrderItem {
  productId: string;
  productName: string;
  unit: string;
  requestedQty: number;
  verifiedStockQty: number;
  approvedQty: number;
  unitCostArs: number;
  receivedQty?: number;
  sourceRequestId: string;
}

export interface PurchaseOrder {
  id: string;
  code: string;
  supplierId: string;
  supplierName: string;
  createdByEmployeeId: string;
  createdByName: string;
  createdAt: string;
  status: PurchaseOrderStatus;
  sourceRequestIds: string[];
  sourceInventoryCountIds: string[];
  approvedByName: string;
  approvedAt: string;
  items: PurchaseOrderItem[];
  totalEstimatedArs: number;
  pdfGeneratedAt?: string;
  dispatchChannel?: 'whatsapp' | 'email' | 'manual';
  dispatchedAt?: string;
  dispatchNote?: string;
  receivedAt?: string;
  receivedByName?: string;
}

export type WasteLossKind = 'merma' | 'desperdicio';

export type WasteCause =
  | 'Vencimiento'
  | 'Deterioro / mal estado'
  | 'Error de almacenamiento'
  | 'Error de preparación'
  | 'Pedido incorrecto'
  | 'Plato devuelto'
  | 'Daño físico'
  | 'Otro';

export interface WasteLossRecord {
  id: string;
  code: string;
  kind: WasteLossKind;
  productId: string;
  sectorId: SectorId;
  unit: string;
  // Merma fields
  initialQty?: number;
  usableQty?: number;
  lossQty: number;
  lossPercentage?: number;
  yieldPercentage?: number;
  processName?: string;
  // Desperdicio fields
  wasteCause?: WasteCause;
  occurrenceDate: string;
  observation: string;
  evidenceNote?: string;
  // Traceability
  registeredByEmployeeId: string;
  registeredByName: string;
  responsibleEmployeeId: string;
  responsibleEmployeeName: string;
  registeredAt: string;
  sourceApp: 'app_mermas' | 'hub_gestion';
  estimatedCostArs: number;
  linkedStockMovementId?: string;
}

export interface DailySalesSnapshot {
  date: string;
  coversServed: number;
  reservationsTomorrow: number;
  revenueArs: number;
  averageTicketArs: number;
  topDemandNotes: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  severity: 'info' | 'warning' | 'action' | 'success';
  targetRoles: RoleId[];
  targetApp: MobileAppId;
  targetRecordId?: string;
  targetTab?: string;
  categoryLabel: string;
}

export interface TraceabilityEvent {
  id: string;
  timestamp: string;
  actorName: string;
  module: string;
  summary: string;
  recordRef: string;
}

export interface AppState {
  sectors: Sector[];
  employees: Employee[];
  shiftAssignments: ShiftAssignment[];
  attendanceRecords: AttendanceRecord[];
  checklistTemplates: ChecklistTemplate[];
  checklistExecutions: ChecklistExecution[];
  manualChecklistAssignments: ManualChecklistAssignment[];
  storageLocations: StorageLocation[];
  suppliers: Supplier[];
  products: Product[];
  inventoryCounts: InventoryCountRecord[];
  stockMovements: StockMovement[];
  purchaseRequests: PurchaseRequest[];
  purchaseOrders: PurchaseOrder[];
  wasteLossRecords: WasteLossRecord[];
  salesSnapshots: DailySalesSnapshot[];
  notifications: AppNotification[];
  traceabilityLog: TraceabilityEvent[];
}

export interface DeepLinkTarget {
  app?: MobileAppId;
  hubModule?: HubModuleId;
  hubSubTab?: string;
  recordId?: string;
  mobileTab?: string;
  employeeId?: string;
}
