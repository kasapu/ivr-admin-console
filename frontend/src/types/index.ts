export type MessageType = 'BROADCAST' | 'STATE_LOCAL';
export type MessageStatus = 'DRAFT' | 'TEST' | 'PROD';
export type Language = 'EN' | 'ES' | 'FR' | 'OTHER';
export type Channel = 'IVR' | 'WEB' | 'MOBILE' | 'ALL';
export type HooType = 'REGULAR' | 'HOLIDAY' | 'SPECIAL';
export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
export type PhoneCategory = 'ENERGY_ASSISTANCE' | 'HOME_SOLUTIONS' | 'GENERAL' | 'EMERGENCY' | 'BILLING' | 'OUTAGE' | 'CUSTOMER_SERVICE';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Message {
  id: string;
  title: string;
  type: MessageType;
  state?: string | null;
  language: Language;
  channel: Channel;
  content: string;
  audioFile?: string | null;
  priority: number;
  status: MessageStatus;
  startDate?: string | null;
  endDate?: string | null;
  hoursStart?: string | null;
  hoursEnd?: string | null;
  timezone: string;
  tags: string[];
  version: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy?: string | null;
  versions?: MessageVersion[];
  approvals?: ApprovalRequest[];
}

export interface MessageVersion {
  id: string;
  messageId: string;
  version: number;
  snapshot: Message;
  createdAt: string;
  createdBy: string;
}

export interface Queue {
  id: string;
  name: string;
  description?: string;
  state?: string | null;
  timezone: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface HoursOfOperation {
  id: string;
  queueId: string;
  state?: string | null;
  dayOfWeek?: DayOfWeek | null;
  openTime?: string | null;
  closeTime?: string | null;
  timezone: string;
  type: HooType;
  effectiveDate?: string | null;
  expiryDate?: string | null;
  label?: string | null;
  isClosed: boolean;
  version: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy?: string | null;
  queue?: Queue;
  versions?: HoursOfOperationVersion[];
}

export interface HoursOfOperationVersion {
  id: string;
  hooId: string;
  version: number;
  snapshot: HoursOfOperation;
  createdAt: string;
  createdBy: string;
}

export interface PhoneNumber {
  id: string;
  number: string;
  label: string;
  category: PhoneCategory;
  state?: string | null;
  description?: string | null;
  activeFrom?: string | null;
  activeTo?: string | null;
  isReadToCustomer: boolean;
  notes?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy?: string | null;
}

export interface ApprovalRequest {
  id: string;
  entityType: string;
  entityId: string;
  fromStatus: string;
  toStatus: string;
  requestedBy: string;
  approvedBy?: string | null;
  notes?: string | null;
  rejectReason?: string | null;
  status: ApprovalStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  before?: Record<string, any> | null;
  after?: Record<string, any> | null;
  diff?: Record<string, { from: any; to: any }> | null;
  actor: string;
  actorIp?: string | null;
  actorEmail?: string | null;
  environment: string;
  changeNote?: string | null;
  timestamp: string;
}

export interface State {
  id: string;
  code: string;
  name: string;
  timezone: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ActiveConfig {
  timestamp: string;
  state: string;
  queueId?: string;
  activeMessage?: {
    id: string;
    title: string;
    content: string;
    language: Language;
    priority: number;
    audioFile?: string;
  } | null;
  hoursOfOperation?: {
    open: boolean;
    nextOpen?: string;
    currentHours?: HoursOfOperation;
  } | null;
  phoneNumbers: PhoneNumber[];
  allMessages: Array<{ id: string; title: string; type: MessageType; priority: number; state?: string | null }>;
}

export interface User {
  id: string;
  email: string;
  name: string;
  username: string;
  roles: string[];
}
