export interface VendorOrder {
  _id: string;
  vendorOrderNumber: string;
  orderId: {
    _id: string;
    orderNumber: string;
  };
  vendorId: string;
  items: Array<{
    productId: {
      _id: string;
      name: string;
      description?: string;
    };
    productName: string;
    sku: string;
    hsnCode: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    totalPrice: number;
    categoryId: {
      _id: string;
      name: string;
    };
  }>;
  totalAmount: number;
  vendorStatus: 'pending' | 'acknowledged' | 'accepted' | 'rejected' | 'packing' | 'dispatched' | 'delivered' | 'cancelled';
  assignedAt: string;
  acknowledgmentDeadline: string;
  acknowledgedAt?: string;
  acceptanceDeadline: string;
  acceptedAt?: string;
  rejectedAt?: string;
  expectedDeliveryDate?: string;
  actualDeliveryDate?: string;
  vendorNotes?: string;
  rejectionReason?: string;
  rejectionDetails?: string;
  timeline: Array<{
    status: string;
    timestamp: string;
    updatedBy?: any;
    notes?: string;
  }>;
  documents: Array<{
    type: string;
    fileName: string;
    filePath: string;
    uploadedAt: string;
    uploadedBy?: any;
  }>;
  deliveryAddress: {
    branchName: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    pincode: string;
    contactPerson: string;
    contactPhone: string;
  };
  slaStatus: 'on_time' | 'at_risk' | 'breached';
  slaBreaches: Array<{
    type: string;
    breachedAt: string;
    escalationLevel: number;
    resolved: boolean;
  }>;
  performanceMetrics: {
    acknowledgmentTime?: number;
    acceptanceTime?: number;
    fulfillmentTime?: number;
    onTimeDelivery?: boolean;
  };
  isActive: boolean;
  isEscalated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderFilters {
  status?: string;
  slaStatus?: string;
  search?: string;
  limit?: number;
}

export interface DashboardStats {
  orderStats: {
    statusCounts: Array<{ _id: string; count: number }>;
    slaCounts: Array<{ _id: string; count: number }>;
    totalAmount: Array<{ _id: null; total: number }>;
  };
  performance: {
    totalOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    averageRating: number;
    onTimeDeliveryRate: number;
  };
}
