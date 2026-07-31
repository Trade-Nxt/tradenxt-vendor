import { Navigate } from 'react-router-dom'

// Rate cards are now set by TradeNXT admin — vendors cannot create them
export default function CreateVendorRateCardPage() {
  return <Navigate to="/rate-cards" replace />
}
