export interface VendorUser {
  _id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  vendorId: string;
  isActive: boolean;
  vendorHandle?: string | null;
  logoUrl?: string | null;
  profileImage?: string | null;
}

export interface Vendor {
  _id: string;
  vendorCode: string;
  companyName: string;
  gstin: string;
  pan: string;
  gstStateCode: string;
  contactPerson: {
    name: string;
    email: string;
    phone: string;
    designation: string;
  };
  address: {
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  bankDetails: {
    accountName: string;
    accountNumber: string;
    ifscCode: string;
    bankName: string;
    branch: string;
  };
  categories: string[];
  serviceablePincodes: string[];
  serviceableCities: string[];
  serviceableStates: string[];
  performance: {
    totalOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    rejectedOrders: number;
    averageRating: number;
    onTimeDeliveryRate: number;
    acceptanceRate: number;
    slaComplianceRate: number;
  };
  leadTimeDays: number;
  paymentTerms: string;
  documents: Array<{
    type: string;
    fileName: string;
    filePath: string;
    uploadedAt: string;
  }>;
  status: 'created' | 'pending_verification' | 'approved' | 'active' | 'blocked' | 'rejected';
  verificationNotes: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VendorOrder {
  _id: string;
  vendorOrderNumber: string;
  orderNumber: string;
  orderDate: string;
  status: 'pending' | 'acknowledged' | 'accepted' | 'rejected' | 'packing' | 'dispatched' | 'delivered';
  items: Array<{
    name: string;
    sku: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    totalAmount: number;
  }>;
  totals: {
    subtotal: number;
    gstTotal: number;
    grandTotal: number;
  };
  deliveryAddress: {
    branchName: string;
    addressLine1: string;
    city: string;
    state: string;
    pincode: string;
  };
  expectedDeliveryDate: string;
  actualDeliveryDate?: string;
  acknowledgmentDeadline: string;
  acceptanceDeadline: string;
  rejectionReason?: string;
  vendorNotes?: string;
  timeline: Array<{
    status: string;
    timestamp: string;
    notes: string;
  }>;
}
