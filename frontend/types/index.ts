// User and Authentication Types
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  createdAt: string;
  lastLogin?: string;
  emailVerified: boolean;
  isActive: boolean;
}

export interface AuthResponse {
  message: string;
  user: User;
  token: string;
  refreshToken: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

// Outreach Entry Types
export type ActivityType = 
  | 'Job Application'
  | 'Phone Screen'
  | 'Hiring Manager Interview'
  | 'Loop Interview'
  | 'Job Offer'
  | 'Networking Chat'
  | 'Networking Outreach'
  | 'Follow-up 1'
  | 'Follow-up 2'
  | 'Follow-up 3';

export type ActivityPurpose = 
  | 'Posted Role'
  | 'Personal Network'
  | 'Target Company'
  | 'Cold Outreach'
  | 'Future Networking';

export type CommunicationMedium = 
  | 'LinkedIn Message'
  | 'LinkedIn Connection Request'
  | 'Email'
  | 'Video Chat';

export type ResponseRequired = 'Yes' | 'No';

export interface OutreachEntry {
  id: string;
  user_id: string;
  name: string;
  activity_type: ActivityType;
  company: string;
  date: string;
  did_they_respond: boolean;
  activity_purpose: ActivityPurpose[];
  communication_medium?: CommunicationMedium;
  is_response_required: ResponseRequired;
  last_message_sent?: string;
  next_message_to_send?: string;
  next_follow_up_date?: string;
  job_title?: string;
  contact_person?: string;
  contact_email?: string;
  contact_linkedin?: string;
  notes?: string;
  status: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface CreateOutreachRequest {
  name: string;
  activity_type: ActivityType;
  company: string;
  date: string;
  did_they_respond?: boolean;
  activity_purpose?: ActivityPurpose[];
  communication_medium?: CommunicationMedium;
  is_response_required?: ResponseRequired;
  last_message_sent?: string;
  next_message_to_send?: string;
  next_follow_up_date?: string;
  job_title?: string;
  contact_person?: string;
  contact_email?: string;
  contact_linkedin?: string;
  notes?: string;
  tags?: string[];
}

// Dashboard and Analytics Types
export interface DashboardSummary {
  user_id: string;
  total_outreach_entries: number;
  responses_received: number;
  pending_entries: number;
  overdue_follow_ups: number;
  todays_follow_ups: number;
}

export interface OutreachFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  company?: string;
}

export interface PaginatedResponse<T> {
  entries: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

// AI Message Generation Types
export interface AIMessageRequest {
  message_type: string;
  context: {
    company?: string;
    job_title?: string;
    contact_person?: string;
    user_background?: string;
    communication_medium?: string;
    [key: string]: any;
  };
}

export interface AIMessageResponse {
  generated_message: string;
  message_type: string;
  context: any;
}

// User Preferences Types
export interface UserPreferences {
  id?: string;
  user_id: string;
  email_notifications: boolean;
  reminder_frequency: 'daily' | 'weekly' | 'custom';
  default_follow_up_days: number;
  timezone: string;
  preferred_communication_medium: CommunicationMedium;
  created_at?: string;
  updated_at?: string;
}

// API Response Types
export interface ApiResponse<T = any> {
  message?: string;
  data?: T;
  error?: {
    status: string;
    statusCode: number;
    code: string;
    message: string;
    timestamp: string;
  };
}

export interface ValidationError {
  path: string;
  msg: string;
  value: any;
}
