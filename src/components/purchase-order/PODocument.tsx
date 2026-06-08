import React from 'react';
import procuraiLogo from '../../assets/procurai-logo.png';
import signatureImg from '../../assets/signature.png';

interface POItem {
  srNo: number;
  description: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
  amount: number;
}

interface AddressBlock {
  name: string;
  address: string;
  gstin?: string;
  phone?: string;
  email?: string;
  website?: string;
  contact?: string;
}

interface POData {
  poNumber: string;
  date: string;
  buyer: AddressBlock;
  vendor: AddressBlock;
  deliverTo: AddressBlock;
  items: POItem[];
  subTotal: number;
  igst: { rate: number; amount: number };
  total: number;
  authorizedSignatory: string;
}

interface PODocumentProps {
  data: POData;
}

const fmt = (n: number) =>
  n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const styles: Record<string, React.CSSProperties> = {
  page: {
    background: '#fff',
    color: '#111',
    fontFamily: 'Arial, sans-serif',
    fontSize: '12px',
    lineHeight: '1.5',
    padding: '32px 36px',
    maxWidth: '800px',
    margin: '0 auto',
    boxSizing: 'border-box' as const,
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottom: '2px solid #111',
    paddingBottom: '14px',
    marginBottom: '14px',
  },
  logoText: {
    fontWeight: 700,
    fontSize: '16px',
    color: '#111',
  },
  poTitle: {
    textAlign: 'right' as const,
  },
  poTitleText: {
    fontSize: '20px',
    fontWeight: 700,
    letterSpacing: '1px',
  },
  poNumber: {
    fontSize: '14px',
    fontWeight: 700,
    marginTop: '2px',
  },
  buyerBlock: {
    borderBottom: '1px solid #ddd',
    paddingBottom: '12px',
    marginBottom: '12px',
    fontSize: '11px',
    color: '#333',
  },
  buyerName: {
    fontWeight: 700,
    fontSize: '13px',
    color: '#111',
    marginBottom: '2px',
  },
  twoCol: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '16px',
    borderBottom: '1px solid #ddd',
    paddingBottom: '12px',
    marginBottom: '12px',
  },
  colLabel: {
    fontSize: '10px',
    fontWeight: 700,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
    color: '#666',
    marginBottom: '4px',
  },
  colName: {
    fontWeight: 700,
    fontSize: '12px',
    color: '#111',
    marginBottom: '2px',
  },
  colText: {
    fontSize: '11px',
    color: '#444',
    lineHeight: '1.6',
  },
  metaRow: {
    display: 'flex',
    justifyContent: 'flex-end',
    marginBottom: '12px',
    fontSize: '11px',
    color: '#444',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
    marginBottom: '0',
    fontSize: '11px',
  },
  th: {
    background: '#f3f4f6',
    border: '1px solid #ccc',
    padding: '7px 8px',
    textAlign: 'left' as const,
    fontWeight: 700,
    fontSize: '10px',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.4px',
    color: '#444',
  },
  thRight: {
    background: '#f3f4f6',
    border: '1px solid #ccc',
    padding: '7px 8px',
    textAlign: 'right' as const,
    fontWeight: 700,
    fontSize: '10px',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.4px',
    color: '#444',
  },
  td: {
    border: '1px solid #ddd',
    padding: '7px 8px',
    verticalAlign: 'top' as const,
    color: '#222',
  },
  tdRight: {
    border: '1px solid #ddd',
    padding: '7px 8px',
    textAlign: 'right' as const,
    verticalAlign: 'top' as const,
    color: '#222',
  },
  tdMono: {
    border: '1px solid #ddd',
    padding: '7px 8px',
    fontFamily: 'monospace',
    fontSize: '11px',
    verticalAlign: 'top' as const,
    color: '#222',
  },
  totalsSection: {
    display: 'flex',
    justifyContent: 'flex-end',
    marginTop: '0',
    borderTop: 'none',
  },
  totalsTable: {
    width: '280px',
    borderCollapse: 'collapse' as const,
    fontSize: '12px',
  },
  totalsRow: {
    borderBottom: '1px solid #eee',
  },
  totalsLabel: {
    padding: '5px 8px',
    color: '#555',
    textAlign: 'left' as const,
  },
  totalsValue: {
    padding: '5px 8px',
    textAlign: 'right' as const,
    color: '#222',
  },
  totalsBold: {
    padding: '7px 8px',
    fontWeight: 700,
    fontSize: '13px',
    color: '#111',
    borderTop: '2px solid #111',
    textAlign: 'right' as const,
  },
  totalsBoldLabel: {
    padding: '7px 8px',
    fontWeight: 700,
    fontSize: '13px',
    color: '#111',
    borderTop: '2px solid #111',
    textAlign: 'left' as const,
  },
  footer: {
    marginTop: '32px',
    display: 'flex',
    justifyContent: 'flex-end',
  },
  signatureBox: {
    textAlign: 'center' as const,
    width: '200px',
  },
  signatureLine: {
    border: '1px solid #ccc',
    borderRadius: '4px',
    height: '60px',
    marginBottom: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#ccc',
    fontSize: '11px',
    fontStyle: 'italic',
  },
  signatureName: {
    fontWeight: 700,
    fontSize: '12px',
    color: '#111',
  },
  signatureLabel: {
    fontSize: '11px',
    color: '#666',
    marginTop: '2px',
  },
};

export default function PODocument({ data }: PODocumentProps) {
  const { poNumber, date, buyer, vendor, deliverTo, items, subTotal, igst, total, authorizedSignatory } = data;

  return (
    <>
      <style>{`
        @media print {
          @page { size: A4; margin: 12mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .po-no-print { display: none !important; }
          .po-portal-chrome { display: none !important; }
          nav, header, aside { display: none !important; }
          .po-page { padding: 0 !important; max-width: 100% !important; box-shadow: none !important; }
        }
      `}</style>

      <div style={styles.page} className="po-page">

        {/* ── HEADER ── */}
        <div style={styles.headerRow}>
          <div>
            <img src={procuraiLogo} alt="ProcurAI" style={{ height: '40px', width: 'auto', objectFit: 'contain' }} />
          </div>
          <div style={styles.poTitle}>
            <div style={styles.poTitleText}>Purchase Order</div>
            <div style={{ fontSize: '11px', color: '#888', marginTop: '2px' }}>Purchase Order #</div>
            <div style={styles.poNumber}>{poNumber}</div>
          </div>
        </div>

        {/* ── BUYER BLOCK ── */}
        <div style={styles.buyerBlock}>
          <div style={styles.buyerName}>{buyer.name}</div>
          <div>{buyer.address}</div>
          <div style={{ marginTop: '2px' }}>
            GSTIN: <strong>{buyer.gstin}</strong>
          </div>
          <div>{buyer.phone} &nbsp;|&nbsp; {buyer.email} &nbsp;|&nbsp; {buyer.website}</div>
        </div>

        {/* ── VENDOR + DELIVER TO + DATE ── */}
        <div style={styles.twoCol}>
          {/* Vendor */}
          <div>
            <div style={styles.colLabel}>Vendor Address</div>
            <div style={styles.colName}>{vendor.name}</div>
            <div style={styles.colText}>{vendor.address}</div>
            {vendor.gstin && (
              <div style={{ ...styles.colText, marginTop: '4px' }}>
                GSTIN: <strong>{vendor.gstin}</strong>
              </div>
            )}
          </div>
          {/* Date */}
          <div style={{ textAlign: 'right' }}>
            <div style={styles.colLabel}>Date</div>
            <div style={{ fontWeight: 700, fontSize: '12px' }}>{date}</div>
          </div>
        </div>

        {/* ── DELIVER TO ── */}
        <div style={{ ...styles.twoCol, gridTemplateColumns: '1fr' }}>
          <div>
            <div style={styles.colLabel}>Deliver To</div>
            <div style={styles.colName}>{deliverTo.name}</div>
            <div style={styles.colText}>{deliverTo.address}</div>
            {deliverTo.contact && (
              <div style={{ ...styles.colText, marginTop: '2px' }}>
                Contact: {deliverTo.contact}
                {deliverTo.phone ? ` · ${deliverTo.phone}` : ''}
              </div>
            )}
          </div>
        </div>

        {/* ── ITEMS TABLE ── */}
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={{ ...styles.th, width: '36px' }}>#</th>
              <th style={styles.th}>Item &amp; Description</th>
              <th style={{ ...styles.th, width: '80px' }}>HSN/SAC</th>
              <th style={{ ...styles.thRight, width: '50px' }}>Qty</th>
              <th style={{ ...styles.thRight, width: '60px' }}>Unit</th>
              <th style={{ ...styles.thRight, width: '80px' }}>Rate (₹)</th>
              <th style={{ ...styles.thRight, width: '90px' }}>Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.srNo}>
                <td style={styles.td}>{item.srNo}</td>
                <td style={styles.td}>{item.description}</td>
                <td style={styles.tdMono}>{item.hsn || '—'}</td>
                <td style={styles.tdRight}>{item.qty}</td>
                <td style={styles.tdRight}>{item.unit}</td>
                <td style={styles.tdRight}>{fmt(item.rate)}</td>
                <td style={styles.tdRight}>{fmt(item.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* ── TOTALS ── */}
        <div style={styles.totalsSection}>
          <table style={styles.totalsTable}>
            <tbody>
              <tr style={styles.totalsRow}>
                <td style={styles.totalsLabel}>Sub Total</td>
                <td style={styles.totalsValue}>₹{fmt(subTotal)}</td>
              </tr>
              <tr style={styles.totalsRow}>
                <td style={styles.totalsLabel}>IGST {igst.rate}% ({igst.rate}%)</td>
                <td style={styles.totalsValue}>₹{fmt(igst.amount)}</td>
              </tr>
              <tr>
                <td style={styles.totalsBoldLabel}>Total</td>
                <td style={styles.totalsBold}>₹{fmt(total)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* ── SIGNATURE ── */}
        <div style={styles.footer}>
          <div style={styles.signatureBox}>
            <div style={{ ...styles.signatureLine, border: 'none', height: 'auto' }}>
              <img src={signatureImg} alt="Signature" style={{ height: '50px', width: 'auto', objectFit: 'contain' }} />
            </div>
            <div style={styles.signatureName}>{authorizedSignatory}</div>
            <div style={styles.signatureLabel}>Authorized Signatory</div>
          </div>
        </div>

      </div>
    </>
  );
}
