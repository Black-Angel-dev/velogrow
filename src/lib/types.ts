export type EntityType = 'individual' | 'cooperative';
export type UserRole = 'seller' | 'buyer';
export type TeamRole = 'manager' | 'admin' | 'support_officer' | 'financial_auditor';
export type SellerTier = 'standard' | 'tier1' | 'tier2' | 'pro';

export type ContractStatus =
  | 'negotiating'
  | 'funded'
  | 'dispatched'
  | 'delivered'
  | 'inspection'
  | 'cleared'
  | 'disputed'
  | 'refunded'
  | 'cancelled';

export type DisputeStatus =
  | 'open'
  | 'seller_responded'
  | 'resolved_buyer'
  | 'resolved_seller'
  | 'under_review'
  | null;

export type ListingStatus = 'active' | 'claimed' | 'closed' | 'draft';
export type DemandStatus = 'open' | 'fulfilled' | 'closed';
export type DemandQuoteStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';
export type PayoutStatus = 'pending' | 'approved' | 'processing' | 'rejected' | 'paid' | 'cancelled' | 'failed';

export interface Profile {
  id: string;
  email: string;
  username: string;
  entity_type: EntityType;
  role: UserRole;
  first_name: string | null;
  last_name: string | null;
  organization_name: string | null;
  phone: string | null;
  phone_verified: boolean;
  email_verified: boolean;
  avatar_url: string | null;
  credit_score: number;
  seller_tier: SellerTier;
  completed_contracts_count: number;
  review_count: number;
  review_avg: number;
  is_platform_admin: boolean;
  subscription_tier: 'free' | 'pro';
  notification_prefs: {
    email: boolean;
    marketing: boolean;
  };
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  contract_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface Listing {
  id: string;
  listing_days?: number | null;
  seller_id: string;
  title: string;
  commodity_type: string;
  grade: string;
  quantity: number;
  unit: string;
  price_per_unit: number;
  currency: string;
  packaging: string | null;
  timeline: string | null;
  region: string | null;
  photos: string[];
  description: string | null;
  seo_tags: string[];
  requirements: string | null;
  farm_name: string | null;
  harvest_date: string | null;
  origin_location: string | null;
  batch_code: string | null;
  min_order_qty: number | null;
  group_unit_price: number | null;
  status: ListingStatus;
  listing_term?: 'short' | 'long';
  expires_at?: string | null;
  is_promoted: boolean;
  promoted_until: string | null;
  created_at: string;
  updated_at: string;
}

export interface ListingPackage {
  id: string;
  listing_id: string;
  name: string;
  description: string | null;
  price: number;
  unit: string;
  quantity: number | null;
  delivery_days: number | null;
  is_sample: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface DemandTicket {
  id: string;
  buyer_id: string;
  commodity_type: string;
  grade: string;
  quantity: number;
  unit: string;
  target_price_per_unit: number | null;
  timeline: string | null;
  region: string | null;
  notes: string | null;
  photos: string[];
  status: DemandStatus;
  is_urgent: boolean;
  created_at: string;
  updated_at: string;
}

export interface DemandQuote {
  id: string;
  demand_ticket_id: string;
  seller_id: string;
  quantity_offered: number;
  unit: string;
  price_per_unit: number;
  message: string | null;
  status: DemandQuoteStatus;
  contract_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Contract {
  id: string;
  buyer_id: string;
  seller_id: string;
  listing_id: string | null;
  demand_ticket_id: string | null;
  title: string;
  commodity_type: string;
  grade: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total_amount: number;
  currency: string;
  facilitation_fee_rate: number;
  status: ContractStatus;
  delivery_proof_photos: string[];
  delivery_proof_uploaded_at: string | null;
  inspection_window_hours: number;
  inspection_deadline: string | null;
  dispute_reason: string | null;
  dispute_opened_at: string | null;
  dispute_seller_response: string | null;
  dispute_seller_responded_at: string | null;
  dispute_status: DisputeStatus;
  cleared_at: string | null;
  funded_at: string | null;
  payment_reference: string | null;
  cleared_by: 'buyer_approved' | 'auto_release' | 'dispute_resolution' | null;
  refunded_at: string | null;
  refund_reference: string | null;
  listing_package_id: string | null;
  driver_name: string | null;
  driver_phone: string | null;
  inventory_deducted: boolean;
  delivery_note: string | null;
  is_sample: boolean;
  is_group: boolean;
  group_pool_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContractEvent {
  id: string;
  contract_id: string;
  actor_id: string;
  event_type: string;
  from_status: string | null;
  to_status: string | null;
  note: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface TeamMember {
  id: string;
  organization_id: string;
  user_id: string;
  role: TeamRole;
  invited_by: string | null;
  status: 'invited' | 'active' | 'removed';
  created_at: string;
}

export interface PayoutRequest {
  id: string;
  seller_id: string;
  contract_id: string | null;
  amount: number;
  currency: string;
  bank_name: string | null;
  account_number: string | null;
  account_name: string | null;
  bank_code: string | null;
  status: PayoutStatus;
  requires_dual_approval: boolean;
  manager_approved_by: string | null;
  manager_approved_at: string | null;
  auditor_approved_by: string | null;
  auditor_approved_at: string | null;
  paid_at: string | null;
  transfer_reference: string | null;
  transfer_recipient_code: string | null;
  transfer_failure_reason: string | null;
  processing_started_at?: string | null;
  transfer_code?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  contract_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface CreditScoreEvent {
  id: string;
  user_id: string;
  contract_id: string | null;
  event_type: 'completed_contract' | 'on_time_delivery' | 'dispute_loss' | 'dispute_win' | 'base_score';
  delta: number;
  note: string | null;
  created_at: string;
}

export interface GroupPoolSummary {
  pool_id: string;
  target_qty: number;
  unit: string;
  unit_price: number;
  total_qty: number;
  buyers: number;
  expires_at: string;
  my_quantity: number | null;
}

export interface PriceTrendRow {
  commodity_type: string;
  unit: string;
  week_start: string;
  kind: 'asking' | 'deal';
  avg_price: number;
  min_price: number;
  max_price: number;
  n: number;
}

export interface PriceSummaryRow {
  commodity_type: string;
  unit: string;
  region: string;
  avg_ask: number;
  min_ask: number;
  max_ask: number;
  n_ask: number;
}
