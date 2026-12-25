import React from 'react';
import { X, Download, Printer, Leaf, CheckCircle2, ShieldCheck, MapPin, CreditCard } from 'lucide-react';
import { getOrderBreakdown, downloadOrderInvoicePdf } from '../utils/invoicePdf';

const InvoiceModal = ({ order, onClose }) => {
  if (!order) return null;

  const shortId = order._id.substring(order._id.length - 8).toUpperCase();
  const invoiceNumber = `INV-${shortId}`;
  const orderDateStr = new Date(order.orderDate).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const addr = order.shippingAddress || {};
  const customerName = addr.fullName || order.user?.fullname || 'Customer';
  const customerEmail = addr.email || order.user?.email || '';
  const { subtotal, taxRate, taxAmount, codFee, totalAmount } = getOrderBreakdown(order);

  const handlePrint = () => {
    const printWin = window.open('', '_blank', 'width=900,height=950');
    if (!printWin) return;

    const rowsHtml = (order.items || [])
      .map((item, idx) => {
        const name = item.name || item.plant?.name || 'Plant Item';
        const category = item.category || item.plant?.category || 'Plant';
        const price = item.price ?? item.plant?.price ?? 0;
        const qty = item.quantity || 1;
        return `
          <tr class="${idx % 2 === 1 ? 'zebra' : ''}">
            <td style="color:#5b6b63;font-weight:600;">${idx + 1}</td>
            <td>
              <div style="font-weight:700;color:#12251d;">${name}</div>
              <div style="font-size:11.5px;color:#62756c;margin-top:2px;">${category}</div>
            </td>
            <td style="text-align:center;font-weight:600;">${qty}</td>
            <td style="text-align:right;">₹${price.toFixed(2)}</td>
            <td style="text-align:right;font-weight:700;color:#124c36;">₹${(price * qty).toFixed(2)}</td>
          </tr>
        `;
      })
      .join('');

    printWin.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>${invoiceNumber} — GreenThumb Nursery</title>
          <style>
            @page { size: A4; margin: 14mm; }
            * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            body { font-family: 'Segoe UI', Arial, sans-serif; color: #162a21; margin: 0; padding: 0; background: #fff; }
            .sheet { max-width: 780px; margin: 0 auto; border: 1px solid #dbe4df; border-radius: 14px; overflow: hidden; }
            .header { background: #124c36; color: #fff; padding: 26px 30px; border-bottom: 4px solid #d4af37; display: flex; justify-content: space-between; align-items: center; gap: 20px; }
            .brand { display: flex; align-items: center; gap: 14px; }
            .badge-logo { width: 44px; height: 44px; border-radius: 10px; background: #d4af37; color: #124c36; font-weight: 800; font-size: 16px; display: flex; align-items: center; justify-content: center; }
            .brand-title { font-size: 20px; font-weight: 800; letter-spacing: 0.4px; }
            .brand-sub { font-size: 11px; color: #d4af37; font-weight: 700; letter-spacing: 1.5px; margin-top: 2px; }
            .brand-addr { font-size: 11.5px; color: #d8e8e0; margin-top: 6px; }
            .meta-box { background: rgba(7, 24, 17, 0.55); border: 1px solid rgba(212, 175, 55, 0.65); border-radius: 10px; padding: 12px 16px; text-align: right; min-width: 195px; }
            .meta-label { font-size: 10px; font-weight: 700; letter-spacing: 1.2px; color: #d4af37; }
            .meta-num { font-size: 16px; font-weight: 800; margin: 2px 0 4px; }
            .meta-sub { font-size: 11.5px; color: #dcebe3; line-height: 1.45; }
            .body { padding: 26px 30px; }
            .strip { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; background: #f5f8f6; border: 1px solid #e1e9e4; border-radius: 10px; padding: 12px 16px; margin-bottom: 20px; }
            .strip-label { font-size: 10px; font-weight: 700; letter-spacing: 0.9px; color: #61746b; text-transform: uppercase; }
            .strip-val { font-size: 13px; font-weight: 700; color: #124c36; margin-top: 3px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 22px; }
            .box { background: #fafcfb; border: 1px solid #e1e9e4; border-radius: 10px; padding: 14px 16px; font-size: 12.5px; line-height: 1.55; }
            .box h4 { margin: 0 0 8px; color: #124c36; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; }
            table { width: 100%; border-collapse: collapse; border: 1px solid #e1e9e4; border-radius: 10px; overflow: hidden; font-size: 12.5px; }
            th { background: #124c36; color: #fff; text-align: left; padding: 10px 14px; font-size: 11px; letter-spacing: 0.7px; text-transform: uppercase; }
            td { padding: 12px 14px; border-bottom: 1px solid #e9efec; }
            tr.zebra td { background: #f7faf8; }
            .bottom-grid { display: grid; grid-template-columns: 1fr 290px; gap: 20px; margin-top: 22px; align-items: stretch; }
            .guarantee { background: #f5f8f6; border: 1px solid #e1e9e4; border-radius: 10px; padding: 14px 16px; font-size: 12px; line-height: 1.6; color: #4e6158; }
            .guarantee h4 { margin: 0 0 6px; font-size: 11px; letter-spacing: 1px; color: #124c36; text-transform: uppercase; }
            .summary { border: 1px solid #dbe4df; border-radius: 10px; overflow: hidden; background: #fafcfb; display: flex; flex-direction: column; justify-content: space-between; }
            .summary-rows { padding: 14px 16px; font-size: 12.5px; }
            .row { display: flex; justify-content: space-between; margin-bottom: 8px; color: #41524a; }
            .row strong { color: #12251d; }
            .total-bar { background: #124c36; color: #fff; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; font-weight: 800; }
            .total-bar span:last-child { color: #d4af37; font-size: 17px; }
            .footer { margin-top: 24px; border-top: 2px solid #d4af37; padding-top: 12px; display: flex; justify-content: space-between; font-size: 11px; color: #61746b; }
          </style>
        </head>
        <body>
          <div class="sheet">
            <div class="header">
              <div class="brand">
                <div class="badge-logo">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width="26" height="26" aria-hidden="true">
                    <path fill="#124c36" d="M535.3 70.7C541.7 64.6 551 62.4 559.6 65.2C569.4 68.5 576 77.7 576 88L576 274.9C576 406.1 467.9 512 337.2 512C260.2 512 193.8 462.5 169.7 393.3C134.3 424.1 112 469.4 112 520C112 533.3 101.3 544 88 544C74.7 544 64 533.3 64 520C64 445.1 102.2 379.1 160.1 340.3C195.4 316.7 237.5 304 280 304L360 304C373.3 304 384 293.3 384 280C384 266.7 373.3 256 360 256L280 256C240.3 256 202.7 264.8 169 280.5C192.3 210.5 258.2 160 336 160C402.4 160 451.8 137.9 484.7 116C503.9 103.2 520.2 87.9 535.4 70.7z"/>
                  </svg>
                </div>
                <div>
                  <div class="brand-title">GREENTHUMB NURSERY</div>
                  <div class="brand-sub">BOTANICAL BOUTIQUE • TAX INVOICE</div>
                  <div class="brand-addr">42 Botanical Enclave, Indiranagar, Bengaluru 560038 • support@greenthumb.com</div>
                </div>
              </div>
              <div class="meta-box">
                <div class="meta-label">INVOICE NUMBER</div>
                <div class="meta-num">${invoiceNumber}</div>
                <div class="meta-sub">Order Ref: #${shortId}<br/>Issued: ${orderDateStr}</div>
              </div>
            </div>
            <div class="body">
              <div class="strip">
                <div>
                  <div class="strip-label">Order Status</div>
                  <div class="strip-val" style="color:#15803d;">${order.orderStatus}</div>
                </div>
                <div>
                  <div class="strip-label">Payment Method</div>
                  <div class="strip-val">${order.paymentMethod}</div>
                </div>
                <div>
                  <div class="strip-label">Payment Status</div>
                  <div class="strip-val">${order.paymentStatus}</div>
                </div>
              </div>
              <div class="grid">
                <div class="box">
                  <h4>Billed &amp; Shipped To</h4>
                  <div style="font-weight:700;color:#12251d;font-size:13.5px;">${customerName}</div>
                  <div>${customerEmail}${addr.phone ? ` • ${addr.phone}` : ''}</div>
                  <div>${addr.street || ''}</div>
                  <div>${addr.city || ''}, ${addr.state || ''} ${addr.zip || ''}, ${addr.country || ''}</div>
                </div>
                <div class="box">
                  <h4>Dispatched From</h4>
                  <div style="font-weight:700;color:#12251d;font-size:13.5px;">GreenThumb Greenhouse HQ</div>
                  <div>42 Botanical Enclave, Indiranagar</div>
                  <div>Bengaluru, Karnataka 560038, India</div>
                  <div>(+91) 74651 46654 • Complimentary Courier</div>
                </div>
              </div>
              <table>
                <thead>
                  <tr>
                    <th style="width:40px;">#</th>
                    <th>Item Description</th>
                    <th style="text-align:center;width:70px;">Qty</th>
                    <th style="text-align:right;width:115px;">Unit Price</th>
                    <th style="text-align:right;width:120px;">Line Total</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
              <div class="bottom-grid">
                <div class="guarantee">
                  <h4>Nursery Care &amp; Warranty</h4>
                  All live plants are inspected prior to dispatch and backed by our <strong>30-Day Green Guarantee</strong>. For care support, visit our Care Guide or contact support@greenthumb.com.
                </div>
                <div class="summary">
                  <div class="summary-rows">
                    <div class="row"><span>Subtotal</span><strong>₹${subtotal.toFixed(2)}</strong></div>
                    <div class="row"><span>GST (${taxRate}%)</span><strong>₹${taxAmount.toFixed(2)}</strong></div>
                    ${codFee > 0 ? `<div class="row"><span>COD Handling Fee</span><strong>₹${codFee.toFixed(2)}</strong></div>` : ''}
                    <div class="row" style="margin-bottom:0;"><span>Shipping</span><strong style="color:#15803d;">Complimentary</strong></div>
                  </div>
                  <div class="total-bar">
                    <span>GRAND TOTAL</span>
                    <span>₹${totalAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>
              <div class="footer">
                <span>Computer-generated tax invoice — no physical signature required.</span>
                <strong style="color:#124c36;">GreenThumb Nursery</strong>
              </div>
            </div>
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  return (
    <div className="modal modal-open bg-black/70 backdrop-blur-md flex items-center justify-center z-[9999] p-3 sm:p-6">
      <div className="rounded-[28px] border border-white/15 bg-base-100 max-w-3xl w-full shadow-2xl relative animate-fade-in-up max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Toolbar */}
        <div className="px-6 py-4 bg-base-200 border-b border-base-300/60 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
              <Leaf className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold font-heading text-base-content leading-tight">
                Tax Invoice • {invoiceNumber}
              </h3>
              <p className="text-xs text-base-content/60">Delivered &amp; finalized receipt</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="btn btn-ghost btn-circle btn-sm text-base-content/70 hover:bg-base-300/50"
            aria-label="Close invoice"
          >
            <X size={18} />
          </button>
        </div>

        {/* Crisp Paper Invoice Sheet */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-base-200/60">
          <div className="bg-white text-[#162a21] rounded-2xl border border-[#dbe4df] shadow-lg overflow-hidden">
            {/* Editorial Banner */}
            <div className="bg-[#124c36] text-white px-6 py-6 border-b-4 border-[#d4af37] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-5">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#d4af37] text-[#124c36] flex items-center justify-center shrink-0 shadow-sm">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" className="w-6 h-6" aria-label="GreenThumb Logo">
                    <path
                      fill="#124c36"
                      d="M535.3 70.7C541.7 64.6 551 62.4 559.6 65.2C569.4 68.5 576 77.7 576 88L576 274.9C576 406.1 467.9 512 337.2 512C260.2 512 193.8 462.5 169.7 393.3C134.3 424.1 112 469.4 112 520C112 533.3 101.3 544 88 544C74.7 544 64 533.3 64 520C64 445.1 102.2 379.1 160.1 340.3C195.4 316.7 237.5 304 280 304L360 304C373.3 304 384 293.3 384 280C384 266.7 373.3 256 360 256L280 256C240.3 256 202.7 264.8 169 280.5C192.3 210.5 258.2 160 336 160C402.4 160 451.8 137.9 484.7 116C503.9 103.2 520.2 87.9 535.4 70.7z"
                    />
                  </svg>
                </div>
                <div>
                  <h4 className="text-xl font-extrabold tracking-wide font-heading leading-tight">GREENTHUMB NURSERY</h4>
                  <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#d4af37] mt-0.5">
                    Botanical Boutique • Tax Invoice
                  </p>
                  <p className="text-xs text-[#d8e8e0] mt-1.5">
                    42 Botanical Enclave, Indiranagar, Bengaluru 560038 • support@greenthumb.com
                  </p>
                </div>
              </div>

              <div className="bg-[#09291c] border border-[#d4af37]/60 rounded-xl px-4 py-3 text-left sm:text-right w-full sm:w-auto shrink-0">
                <p className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#d4af37]">Invoice Number</p>
                <p className="text-base font-extrabold tracking-wide mt-0.5">{invoiceNumber}</p>
                <p className="text-xs text-[#dcebe3] mt-1">Order Ref: #{shortId}</p>
                <p className="text-xs text-[#dcebe3]">Issued: {orderDateStr}</p>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Metadata Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl bg-[#f5f8f6] border border-[#e1e9e4] px-4 py-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#61746b]">Order Status</p>
                  <p className="text-sm font-bold text-[#15803d] flex items-center gap-1.5 mt-0.5">
                    <CheckCircle2 className="h-4 w-4" /> {order.orderStatus}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#61746b]">Payment Method</p>
                  <p className="text-sm font-bold text-[#162a21] flex items-center gap-1.5 mt-0.5">
                    <CreditCard className="h-4 w-4 text-[#124c36]" /> {order.paymentMethod}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#61746b]">Payment Status</p>
                  <p className="text-sm font-bold text-[#124c36] mt-0.5 uppercase">{order.paymentStatus}</p>
                </div>
              </div>

              {/* Address Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#fafcfb] border border-[#e1e9e4] text-xs sm:text-sm space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#124c36] mb-1.5 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" /> Billed &amp; Shipped To
                  </p>
                  <p className="font-bold text-[#12251d] text-sm">{customerName}</p>
                  <p className="text-[#4a5d54]">
                    {customerEmail}
                    {addr.phone ? ` • ${addr.phone}` : ''}
                  </p>
                  <p className="text-[#4a5d54]">{addr.street}</p>
                  <p className="text-[#4a5d54]">
                    {addr.city}, {addr.state} {addr.zip}, {addr.country}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-[#fafcfb] border border-[#e1e9e4] text-xs sm:text-sm space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#124c36] mb-1.5 flex items-center gap-1.5">
                    <Leaf className="h-3.5 w-3.5" /> Dispatched From
                  </p>
                  <p className="font-bold text-[#12251d] text-sm">GreenThumb Greenhouse HQ</p>
                  <p className="text-[#4a5d54]">42 Botanical Enclave, Indiranagar</p>
                  <p className="text-[#4a5d54]">Bengaluru, Karnataka 560038, India</p>
                  <p className="text-[#4a5d54]">(+91) 74651 46654 • Complimentary Courier</p>
                </div>
              </div>

              {/* Itemized Table */}
              <div className="overflow-x-auto rounded-xl border border-[#e1e9e4]">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-[#124c36] text-white text-xs uppercase tracking-wider">
                      <th className="py-3 px-4 text-left w-10">#</th>
                      <th className="py-3 px-4 text-left">Item Description</th>
                      <th className="py-3 px-4 text-center w-16">Qty</th>
                      <th className="py-3 px-4 text-right w-28">Unit Price</th>
                      <th className="py-3 px-4 text-right w-32">Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(order.items || []).map((item, idx) => {
                      const name = item.name || item.plant?.name || 'Plant Item';
                      const category = item.category || item.plant?.category || 'Plant';
                      const price = item.price ?? item.plant?.price ?? 0;
                      return (
                        <tr
                          key={item._id || item.plant?._id || idx}
                          className={`border-b border-[#e9efec] last:border-none ${
                            idx % 2 === 1 ? 'bg-[#f7faf8]' : 'bg-white'
                          }`}
                        >
                          <td className="py-3.5 px-4 text-[#5b6b63] font-semibold">{idx + 1}</td>
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-[#12251d]">{name}</p>
                            <p className="text-xs text-[#62756c]">{category}</p>
                          </td>
                          <td className="py-3.5 px-4 text-center font-semibold text-[#162a21]">{item.quantity}</td>
                          <td className="py-3.5 px-4 text-right text-[#162a21]">₹{price.toFixed(2)}</td>
                          <td className="py-3.5 px-4 text-right font-bold text-[#124c36]">
                            ₹{(price * item.quantity).toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Bottom Guarantee + Totals Card */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                <div className="md:col-span-7 p-4 rounded-xl bg-[#f5f8f6] border border-[#e1e9e4] flex flex-col justify-between gap-2 text-xs text-[#4e6158] leading-relaxed">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#124c36] mb-1 flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-[#15803d]" /> Nursery Care &amp; Warranty
                    </p>
                    <p>
                      Every plant was inspected by our horticulturists prior to dispatch and is covered by our{' '}
                      <strong className="text-[#12251d]">30-Day Green Guarantee</strong>.
                    </p>
                  </div>
                  <p className="text-[11px] text-[#61746b]">
                    Questions? Reach us at <strong className="text-[#124c36]">support@greenthumb.com</strong>
                  </p>
                </div>

                <div className="md:col-span-5 rounded-xl border border-[#dbe4df] overflow-hidden bg-[#fafcfb] flex flex-col justify-between">
                  <div className="p-4 space-y-2 text-sm">
                    <div className="flex justify-between text-[#41524a]">
                      <span>Subtotal</span>
                      <span className="font-semibold text-[#12251d]">₹{subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[#41524a]">
                      <span>GST ({taxRate}%)</span>
                      <span className="font-semibold text-[#12251d]">₹{taxAmount.toFixed(2)}</span>
                    </div>
                    {codFee > 0 && (
                      <div className="flex justify-between text-[#41524a]">
                        <span>COD Handling Fee</span>
                        <span className="font-semibold text-[#12251d]">₹{codFee.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#41524a]">
                      <span>Shipping</span>
                      <span className="text-[#15803d] font-semibold">Complimentary</span>
                    </div>
                  </div>
                  <div className="bg-[#124c36] text-white px-4 py-3 flex justify-between items-center font-heading">
                    <span className="font-bold text-xs tracking-wider uppercase">Grand Total</span>
                    <span className="font-extrabold text-lg text-[#d4af37]">₹{totalAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Paper Footer */}
              <div className="pt-3 border-t-2 border-[#d4af37] flex flex-col sm:flex-row justify-between items-center gap-1 text-[11px] text-[#61746b]">
                <span>Computer-generated tax invoice — no physical signature required.</span>
                <span className="font-bold text-[#124c36]">GreenThumb Nursery</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 border-t border-base-300/50 bg-base-200 flex flex-wrap justify-between items-center gap-3 shrink-0">
          <button type="button" onClick={onClose} className="btn btn-ghost rounded-xl text-sm font-semibold">
            Close
          </button>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handlePrint}
              className="btn btn-outline border-base-300 rounded-xl text-sm font-semibold flex items-center gap-2"
            >
              <Printer className="h-4 w-4" /> Print
            </button>
            <button
              type="button"
              onClick={() => downloadOrderInvoicePdf(order)}
              className="btn btn-primary rounded-xl btn-premium text-sm font-semibold shadow-md flex items-center gap-2"
            >
              <Download className="h-4 w-4" /> Download PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceModal;
