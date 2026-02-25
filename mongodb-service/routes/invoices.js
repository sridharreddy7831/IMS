import express from 'express';
import PDFDocument from 'pdfkit';
import qrcode from 'qrcode';
import fs from 'fs';
import path from 'path';
import os from 'os';
import WhatsAppClientManager from '../whatsapp/clientManager.js';
import Transaction from '../models/Transaction.js';
import logger from '../whatsapp/logger.js';

const router = express.Router();
const getClient = () => WhatsAppClientManager.getInstance();

// ========== Helper: Number to Words (Indian format) ==========

function numberToWords(num) {
    if (num === 0) return "Zero Only";
    const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
        "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

    function convert(n) {
        if (n < 20) return ones[n];
        if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
        if (n < 1000) return ones[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " + convert(n % 100) : "");
        if (n < 100000) return convert(Math.floor(n / 1000)) + " Thousand" + (n % 1000 ? " " + convert(n % 1000) : "");
        if (n < 10000000) return convert(Math.floor(n / 100000)) + " Lakh" + (n % 100000 ? " " + convert(n % 100000) : "");
        return convert(Math.floor(n / 10000000)) + " Crore" + (n % 10000000 ? " " + convert(n % 10000000) : "");
    }

    const rupees = Math.floor(num);
    const paise = Math.round((num - rupees) * 100);
    let result = "Rupees " + convert(rupees);
    if (paise > 0) result += " and " + convert(paise) + " Paise";
    result += " Only";
    return result;
}

// ========== GST Calculation ==========

function calculateGST(items) {
    let subtotal = 0;
    let totalCgst = 0;
    let totalSgst = 0;

    const processedItems = items.map(item => {
        const qty = parseInt(item.quantity || item.qty) || 0;
        const price = parseFloat(item.price) || 0;
        const gstPercent = parseFloat(item.gstRate || item.gstPercent) || 0;
        const isInclusive = (item.taxType || '').toLowerCase() === 'inclusive';

        let baseAmount, gstAmount;
        if (isInclusive) {
            // Price includes GST
            baseAmount = (qty * price) / (1 + gstPercent / 100);
            gstAmount = (qty * price) - baseAmount;
        } else {
            baseAmount = qty * price;
            gstAmount = (baseAmount * gstPercent) / 100;
        }

        const cgst = gstAmount / 2;
        const sgst = gstAmount / 2;
        const total = baseAmount + gstAmount;

        subtotal += baseAmount;
        totalCgst += cgst;
        totalSgst += sgst;

        return {
            name: item.name,
            hsnSac: item.hsnCode || item.hsnSac || "",
            qty,
            uom: item.unit || item.uom || "NOS",
            price,
            gstPercent,
            taxableValue: parseFloat(baseAmount.toFixed(2)),
            gstAmount: parseFloat(gstAmount.toFixed(2)),
            cgst: parseFloat(cgst.toFixed(2)),
            sgst: parseFloat(sgst.toFixed(2)),
            total: parseFloat(total.toFixed(2))
        };
    });

    return {
        items: processedItems,
        subtotal: parseFloat(subtotal.toFixed(2)),
        totalCgst: parseFloat(totalCgst.toFixed(2)),
        totalSgst: parseFloat(totalSgst.toFixed(2)),
        totalGst: parseFloat((totalCgst + totalSgst).toFixed(2)),
        grandTotal: parseFloat((subtotal + totalCgst + totalSgst).toFixed(2))
    };
}

// ========== A4 PDF — GST Tax Invoice (Modern Design) ==========

function generateA4PDFBuffer(bill, shopSettings = {}) {
    return new Promise(async (resolve, reject) => {
        try {
            const doc = new PDFDocument({ size: "A4", margin: 40 });
            const chunks = [];
            doc.on("data", (chunk) => chunks.push(chunk));
            doc.on("end", () => resolve(Buffer.concat(chunks)));
            doc.on("error", reject);

            const pageW = doc.page.width;
            const pageH = doc.page.height;
            const pw = pageW - 80;
            const lm = 40;
            const rm = lm + pw;
            let y = 0;

            // Color Palette
            const navy = "#0f2b46";
            const teal = "#1a7a6d";
            const slate = "#3d5a73";
            const dark = "#222222";
            const gray = "#555555";
            const midGray = "#888888";
            const light = "#c0c8d0";
            const rowEven = "#f5f8fa";
            const headerBg = "#0f2b46";

            // Top accent bar
            doc.rect(0, 0, pageW, 6).fill(teal);
            y = 20;

            // Company branding
            if (shopSettings.shopName) {
                doc.fontSize(18).font("Helvetica-Bold").fillColor(navy)
                    .text(shopSettings.shopName, lm, y, { width: pw * 0.55 });
            }
            let sy = y + 22;
            doc.fontSize(7.5).font("Helvetica").fillColor(gray);
            if (shopSettings.address) { doc.text(shopSettings.address, lm, sy, { width: pw * 0.5 }); sy += 10; }
            if (shopSettings.phone) { doc.text(`Phone: +91 ${shopSettings.phone}`, lm, sy); sy += 9; }
            if (shopSettings.email) { doc.text(`Email: ${shopSettings.email}`, lm, sy); sy += 9; }
            if (shopSettings.gstNumber) {
                doc.font("Helvetica-Bold").fillColor(navy)
                    .text(`GSTIN: ${shopSettings.gstNumber}`, lm, sy); sy += 9;
                doc.font("Helvetica").fillColor(gray);
            }

            // Invoice title (right)
            const titleX = rm - 190;
            doc.fontSize(22).font("Helvetica-Bold").fillColor(navy)
                .text("TAX INVOICE", titleX, y, { width: 190, align: "right" });

            doc.fontSize(7).font("Helvetica").fillColor(midGray)
                .text("Original for Recipient", titleX, y + 26, { width: 190, align: "right" });

            // Invoice number badge
            const invBadgeY = y + 40;
            doc.roundedRect(rm - 155, invBadgeY, 155, 18, 4).fill(navy);
            doc.fontSize(8.5).font("Helvetica-Bold").fillColor("#ffffff")
                .text(bill.invoiceNumber || bill.id, rm - 150, invBadgeY + 4, { width: 145, align: "center" });

            // Dates
            let dy = invBadgeY + 26;
            doc.fontSize(7.5).font("Helvetica").fillColor(gray);
            const dateStr = new Date(bill.date).toLocaleDateString("en-IN", { day: "2-digit", month: "2-digit", year: "numeric" });
            doc.text(`Issue Date:  ${dateStr}`, titleX, dy, { width: 190, align: "right" }); dy += 11;

            // Amount Due box
            const adY = dy + 4;
            doc.roundedRect(rm - 170, adY, 170, 32, 5).fillAndStroke("#e8f6f3", teal);
            doc.fontSize(7).font("Helvetica").fillColor(slate)
                .text("Amount Due", rm - 165, adY + 5, { width: 60 });
            doc.fontSize(15).font("Helvetica-Bold").fillColor(navy)
                .text(`Rs. ${(bill.grandTotal || bill.total).toFixed(2)}`, rm - 100, adY + 5, { width: 95, align: "right" });

            y = Math.max(sy, adY + 40) + 8;

            // Divider
            doc.moveTo(lm, y).lineTo(rm, y).strokeColor(teal).lineWidth(1.5).stroke();
            y += 12;

            // Bill To
            const billTo = bill.billTo || {};
            const halfW = (pw - 16) / 2;
            doc.roundedRect(lm, y, halfW, 70, 5).strokeColor(light).lineWidth(0.8).stroke();
            doc.fontSize(7).font("Helvetica-Bold").fillColor(teal)
                .text("BILL TO", lm + 10, y + 6, { width: halfW - 20 });
            doc.fontSize(9).font("Helvetica-Bold").fillColor(dark)
                .text(billTo.name || bill.customerName || "Walk-in Customer", lm + 10, y + 18, { width: halfW - 20 });
            let by = y + 30;
            doc.fontSize(7.5).font("Helvetica").fillColor(gray);
            if (billTo.phone || bill.customerPhone) { doc.text(billTo.phone || bill.customerPhone, lm + 10, by); by += 9; }
            if (billTo.email) { doc.text(billTo.email, lm + 10, by); by += 9; }

            y += 80;

            // Items Table
            const c = {
                sno: { x: lm, w: 24 },
                desc: { x: lm + 24, w: 130 },
                hsn: { x: lm + 154, w: 52 },
                qty: { x: lm + 206, w: 38 },
                rate: { x: lm + 244, w: 56 },
                tax: { x: lm + 300, w: 50 },
                cgst: { x: lm + 350, w: 52 },
                sgst: { x: lm + 402, w: 52 },
                total: { x: lm + 454, w: pw - 454 + lm }
            };

            // Header
            doc.rect(lm, y, pw, 20).fill(headerBg);
            doc.fontSize(7).font("Helvetica-Bold").fillColor("#ffffff");
            doc.text("#", c.sno.x + 3, y + 6, { width: c.sno.w });
            doc.text("DESCRIPTION", c.desc.x + 3, y + 6, { width: c.desc.w });
            doc.text("HSN/SAC", c.hsn.x, y + 6, { width: c.hsn.w, align: "center" });
            doc.text("QTY", c.qty.x, y + 6, { width: c.qty.w, align: "center" });
            doc.text("RATE", c.rate.x, y + 6, { width: c.rate.w, align: "right" });
            doc.text("TAXABLE", c.tax.x, y + 6, { width: c.tax.w, align: "right" });
            doc.text("CGST", c.cgst.x, y + 6, { width: c.cgst.w, align: "right" });
            doc.text("SGST", c.sgst.x, y + 6, { width: c.sgst.w, align: "right" });
            doc.text("TOTAL", c.total.x, y + 6, { width: c.total.w, align: "right" });
            y += 22;

            // Rows
            const items = bill.processedItems || bill.items || [];
            items.forEach((item, i) => {
                if (i % 2 === 0) {
                    doc.rect(lm, y, pw, 20).fill(rowEven);
                }
                const ry = y + 5;
                const cgstP = (item.gstPercent || item.gstRate || 0) / 2;

                doc.fontSize(7.5).font("Helvetica").fillColor(dark);
                doc.text(String(i + 1), c.sno.x + 3, ry, { width: c.sno.w });
                doc.text(item.name, c.desc.x + 3, ry, { width: c.desc.w - 6 });
                doc.text(item.hsnSac || item.hsnCode || "-", c.hsn.x, ry, { width: c.hsn.w, align: "center" });
                doc.text(`${item.qty || item.quantity} ${item.uom || item.unit || ""}`, c.qty.x, ry, { width: c.qty.w, align: "center" });
                doc.text(`Rs.${item.price.toFixed(2)}`, c.rate.x, ry, { width: c.rate.w, align: "right" });
                doc.text(`Rs.${(item.taxableValue || (item.qty || item.quantity) * item.price).toFixed(2)}`, c.tax.x, ry, { width: c.tax.w, align: "right" });

                doc.fontSize(6.8).fillColor(slate);
                doc.text(`${cgstP.toFixed(1)}% / Rs.${(item.cgst || 0).toFixed(2)}`, c.cgst.x, ry, { width: c.cgst.w, align: "right" });
                doc.text(`${cgstP.toFixed(1)}% / Rs.${(item.sgst || 0).toFixed(2)}`, c.sgst.x, ry, { width: c.sgst.w, align: "right" });

                doc.fontSize(7.5).font("Helvetica-Bold").fillColor(dark);
                doc.text(`Rs.${(item.total || ((item.qty || item.quantity) * item.price)).toFixed(2)}`, c.total.x, ry, { width: c.total.w, align: "right" });
                y += 20;
            });

            // Table bottom line
            doc.moveTo(lm, y + 1).lineTo(rm, y + 1).strokeColor(navy).lineWidth(0.8).stroke();
            y += 10;

            // Tax Summary (right)
            const summaryX = rm - 210;
            const valX = rm - 80;
            const valW = 80;
            let ty = y;

            ty += 3;
            doc.moveTo(summaryX, ty).lineTo(rm, ty).strokeColor(light).lineWidth(0.5).stroke();
            ty += 6;

            // Subtotal, Tax, Grand Total
            doc.fontSize(8).font("Helvetica").fillColor(gray);
            doc.text("Total Taxable Value", summaryX, ty);
            doc.text(`Rs. ${(bill.subtotal || 0).toFixed(2)}`, valX, ty, { width: valW, align: "right" });
            ty += 14;

            doc.text("Total Tax Amount", summaryX, ty);
            doc.text(`Rs. ${(bill.totalGst || bill.gstAmount || 0).toFixed(2)}`, valX, ty, { width: valW, align: "right" });
            ty += 14;

            // Grand Total bar
            doc.roundedRect(summaryX - 5, ty - 2, rm - summaryX + 5, 26, 4).fill(navy);
            doc.fontSize(10).font("Helvetica-Bold").fillColor("#ffffff");
            doc.text("Grand Total", summaryX, ty + 4);
            doc.text(`Rs. ${(bill.grandTotal || bill.total).toFixed(2)}`, valX - 10, ty + 4, { width: valW + 10, align: "right" });
            ty += 30;

            // Amount in Words
            const amountWords = bill.amountInWords || numberToWords(bill.grandTotal || bill.total);
            doc.fontSize(7.5).font("Helvetica-Bold").fillColor(slate)
                .text("Amount in Words:", summaryX, ty);
            ty += 10;
            doc.fontSize(7).font("Helvetica-Oblique").fillColor(gray)
                .text(amountWords, summaryX, ty, { width: rm - summaryX });
            ty += 14;

            y = Math.max(y + 60, ty) + 8;

            // UPI QR Payment
            if (shopSettings.upiId) {
                try {
                    const upiStr = `upi://pay?pa=${shopSettings.upiId}&pn=${encodeURIComponent(shopSettings.shopName || "")}&am=${(bill.grandTotal || bill.total).toFixed(2)}&cu=INR`;
                    const qrDataUrl = await qrcode.toDataURL(upiStr, { width: 100, margin: 1 });
                    const qrBuf = Buffer.from(qrDataUrl.split(",")[1], "base64");
                    doc.image(qrBuf, lm, y, { width: 65, height: 65 });
                    doc.fontSize(7).font("Helvetica-Bold").fillColor(navy).text("Scan to Pay", lm + 70, y + 8);
                    doc.fontSize(7).font("Helvetica").fillColor(gray)
                        .text(`UPI: ${shopSettings.upiId}`, lm + 70, y + 20);
                } catch (e) { console.log("QR gen failed:", e.message); }
            }

            // Footer
            const footerY = Math.max(y + 80, pageH - 100);
            doc.moveTo(lm, footerY).lineTo(rm, footerY).strokeColor(light).lineWidth(0.5).stroke();

            doc.fontSize(7.5).font("Helvetica-Bold").fillColor(navy).text("Terms & Conditions", lm, footerY + 8);
            doc.fontSize(6.5).font("Helvetica").fillColor(midGray);
            doc.text(bill.notes || "Thank you for your business!", lm, footerY + 20, { width: pw * 0.5 });
            doc.text("This is a computer-generated invoice.", lm, footerY + 40, { width: pw * 0.5 });

            // Authorized Signatory
            doc.moveTo(rm - 130, footerY + 38).lineTo(rm, footerY + 38).strokeColor(light).lineWidth(0.5).stroke();
            doc.fontSize(7).font("Helvetica-Bold").fillColor(navy)
                .text(`For ${shopSettings.shopName || ""}`, rm - 140, footerY + 8, { width: 140, align: "right" });
            doc.fontSize(6.5).font("Helvetica").fillColor(midGray)
                .text("Authorized Signatory", rm - 140, footerY + 42, { width: 140, align: "right" });

            // Bottom accent bar
            doc.rect(0, pageH - 6, pageW, 6).fill(teal);

            doc.end();
        } catch (err) {
            reject(err);
        }
    });
}

// ========== Thermal (80mm) PDF ==========

function generateThermalPDFBuffer(bill, shopSettings = {}) {
    return new Promise(async (resolve, reject) => {
        try {
            const doc = new PDFDocument({
                size: [226, 800],
                margin: 10,
                bufferPages: true
            });
            const chunks = [];
            doc.on("data", (chunk) => chunks.push(chunk));
            doc.on("end", () => resolve(Buffer.concat(chunks)));
            doc.on("error", reject);

            const w = 206;
            let y = 10;

            if (shopSettings.shopName) {
                doc.fontSize(12).font("Helvetica-Bold").fillColor("#000000")
                    .text(shopSettings.shopName, 10, y, { width: w, align: "center" });
                y += 16;
            }
            if (shopSettings.address) {
                doc.fontSize(7).font("Helvetica").fillColor("#333333")
                    .text(shopSettings.address, 10, y, { width: w, align: "center" });
                y += 12;
            }
            if (shopSettings.gstNumber) {
                doc.fontSize(7).font("Helvetica").fillColor("#333333")
                    .text(`GSTIN: ${shopSettings.gstNumber}`, 10, y, { width: w, align: "center" });
                y += 12;
            }

            y += 2;
            doc.fontSize(7).font("Helvetica").fillColor("#000000")
                .text("- ".repeat(30), 10, y, { width: w, align: "center" });
            y += 10;

            doc.fontSize(9).font("Helvetica-Bold").fillColor("#000000")
                .text("TAX INVOICE", 10, y, { width: w, align: "center" });
            y += 14;

            doc.fontSize(7).font("Helvetica").fillColor("#000000");
            doc.text(`Invoice: ${bill.invoiceNumber || bill.id}`, 10, y);
            y += 10;
            doc.text(`Date: ${new Date(bill.date).toLocaleDateString("en-IN")}`, 10, y);
            y += 10;
            doc.text(`Customer: ${bill.customerName || 'Walk-in'}`, 10, y);
            y += 10;
            if (bill.customerPhone) {
                doc.text(`Phone: ${bill.customerPhone}`, 10, y);
                y += 10;
            }
            y += 2;

            doc.text("- ".repeat(30), 10, y, { width: w, align: "center" });
            y += 10;

            doc.fontSize(7).font("Helvetica-Bold");
            doc.text("Item", 10, y, { width: 80 });
            doc.text("Qty", 95, y, { width: 25, align: "center" });
            doc.text("Rate", 120, y, { width: 40, align: "right" });
            doc.text("Amt", 165, y, { width: 45, align: "right" });
            y += 12;

            doc.font("Helvetica").fontSize(7);
            const items = bill.processedItems || bill.items || [];
            items.forEach((item) => {
                doc.text(item.name, 10, y, { width: 80 });
                doc.text(String(item.qty || item.quantity), 95, y, { width: 25, align: "center" });
                doc.text(`₹${item.price.toFixed(0)}`, 120, y, { width: 40, align: "right" });
                doc.text(`₹${(item.total || (item.qty || item.quantity) * item.price).toFixed(0)}`, 165, y, { width: 45, align: "right" });
                y += 12;
            });

            doc.text("- ".repeat(30), 10, y, { width: w, align: "center" });
            y += 10;

            doc.fontSize(7).font("Helvetica");
            doc.text("Subtotal:", 10, y, { width: 120 });
            doc.text(`₹${(bill.subtotal || 0).toFixed(2)}`, 130, y, { width: 80, align: "right" });
            y += 11;
            doc.text("Tax:", 10, y, { width: 120 });
            doc.text(`₹${(bill.totalGst || bill.gstAmount || 0).toFixed(2)}`, 130, y, { width: 80, align: "right" });
            y += 12;

            doc.fontSize(9).font("Helvetica-Bold");
            doc.text("TOTAL:", 10, y, { width: 120 });
            doc.text(`₹${(bill.grandTotal || bill.total).toFixed(2)}`, 130, y, { width: 80, align: "right" });
            y += 14;

            doc.text("- ".repeat(30), 10, y, { width: w, align: "center" });
            y += 10;

            doc.fontSize(7).font("Helvetica").fillColor("#555555");
            doc.text("Thank you! Visit again.", 10, y, { width: w, align: "center" });
            y += 15;

            doc.end();
        } catch (err) {
            reject(err);
        }
    });
}

// ========== Routes ==========

// POST generate invoice from transaction and get PDF
router.post('/generate', async (req, res) => {
    try {
        const { transactionId, format, shopSettings } = req.body;

        // Find the transaction
        const transaction = await Transaction.findOne({ id: transactionId });
        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found' });
        }

        // Process GST for items
        const gstResult = calculateGST(transaction.items);

        const bill = {
            invoiceNumber: transaction.id,
            date: transaction.date || new Date().toISOString(),
            customerName: transaction.customerName || 'Walk-in Customer',
            customerPhone: transaction.customerPhone || '',
            items: transaction.items,
            processedItems: gstResult.items,
            subtotal: gstResult.subtotal,
            totalCgst: gstResult.totalCgst,
            totalSgst: gstResult.totalSgst,
            totalGst: gstResult.totalGst,
            grandTotal: transaction.total,
            gstAmount: transaction.gstAmount,
            amountInWords: numberToWords(transaction.total),
            paymentMode: transaction.method || "Cash",
            notes: "Thank you for your business!"
        };

        let pdfBuffer;
        if (format === 'thermal') {
            pdfBuffer = await generateThermalPDFBuffer(bill, shopSettings || {});
        } else {
            pdfBuffer = await generateA4PDFBuffer(bill, shopSettings || {});
        }

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `inline; filename="${bill.invoiceNumber}.pdf"`);
        res.send(pdfBuffer);
    } catch (err) {
        console.error("INVOICE GENERATE ERROR:", err);
        res.status(500).json({ error: "Failed to generate invoice: " + err.message });
    }
});

// POST generate invoice from direct data (no transaction lookup)
router.post('/generate-direct', async (req, res) => {
    try {
        const { bill, shopSettings, format } = req.body;
        if (!bill || !bill.items || bill.items.length === 0) {
            return res.status(400).json({ error: 'Bill data with items is required' });
        }

        // Process GST
        const gstResult = calculateGST(bill.items);

        const invoiceBill = {
            invoiceNumber: bill.invoiceNumber || bill.id || `INV-${Date.now()}`,
            date: bill.date || new Date().toISOString(),
            customerName: bill.customerName || 'Walk-in Customer',
            customerPhone: bill.customerPhone || '',
            billTo: bill.billTo || { name: bill.customerName, phone: bill.customerPhone },
            items: bill.items,
            processedItems: gstResult.items,
            subtotal: gstResult.subtotal,
            totalCgst: gstResult.totalCgst,
            totalSgst: gstResult.totalSgst,
            totalGst: gstResult.totalGst,
            grandTotal: bill.grandTotal || bill.total || gstResult.grandTotal,
            gstAmount: bill.gstAmount || gstResult.totalGst,
            amountInWords: numberToWords(bill.grandTotal || bill.total || gstResult.grandTotal),
            paymentMode: bill.paymentMode || "Cash",
            notes: bill.notes || "Thank you for your business!"
        };

        let pdfBuffer;
        if (format === 'thermal') {
            pdfBuffer = await generateThermalPDFBuffer(invoiceBill, shopSettings || {});
        } else {
            pdfBuffer = await generateA4PDFBuffer(invoiceBill, shopSettings || {});
        }

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `inline; filename="${invoiceBill.invoiceNumber}.pdf"`);
        res.send(pdfBuffer);
    } catch (err) {
        console.error("INVOICE GENERATE ERROR:", err);
        res.status(500).json({ error: "Failed to generate invoice: " + err.message });
    }
});

// POST send invoice via WhatsApp
router.post('/send-whatsapp', async (req, res) => {
    try {
        const { bill, shopSettings, format } = req.body;

        if (!bill || !bill.customerPhone) {
            return res.status(400).json({ error: 'Bill data with customerPhone is required' });
        }

        const mgr = getClient();
        const status = mgr.getStatus();
        if (status.status !== 'ready') {
            return res.status(503).json({ error: 'WhatsApp is not connected. Please connect from Settings first.' });
        }

        // Process GST for items
        const gstResult = calculateGST(bill.items || []);

        const invoiceBill = {
            invoiceNumber: bill.invoiceNumber || bill.id || `INV-${Date.now()}`,
            date: bill.date || new Date().toISOString(),
            customerName: bill.customerName || 'Walk-in Customer',
            customerPhone: bill.customerPhone,
            billTo: bill.billTo || { name: bill.customerName, phone: bill.customerPhone },
            items: bill.items || [],
            processedItems: gstResult.items,
            subtotal: gstResult.subtotal,
            totalCgst: gstResult.totalCgst,
            totalSgst: gstResult.totalSgst,
            totalGst: gstResult.totalGst,
            grandTotal: bill.grandTotal || bill.total || gstResult.grandTotal,
            gstAmount: bill.gstAmount || gstResult.totalGst,
            amountInWords: numberToWords(bill.grandTotal || bill.total || gstResult.grandTotal),
            paymentMode: bill.paymentMode || "Cash",
            notes: bill.notes || "Thank you for your business!"
        };

        // Generate PDF
        let pdfBuffer;
        if (format === 'thermal') {
            pdfBuffer = await generateThermalPDFBuffer(invoiceBill, shopSettings || {});
        } else {
            pdfBuffer = await generateA4PDFBuffer(invoiceBill, shopSettings || {});
        }

        // Write to temp file
        const tmpDir = os.tmpdir();
        const pdfFilename = `${invoiceBill.invoiceNumber}.pdf`;
        const tmpPath = path.join(tmpDir, pdfFilename);
        fs.writeFileSync(tmpPath, pdfBuffer);

        // Format phone
        let phone = bill.customerPhone.replace(/[^0-9]/g, '');
        if (!phone.startsWith("91")) phone = "91" + phone;

        const shopName = shopSettings?.shopName || "Our Store";
        const caption = `📄 *Invoice ${invoiceBill.invoiceNumber}*\n\nDear ${invoiceBill.customerName},\nPlease find your invoice attached.\n\n*Total: ₹${(invoiceBill.grandTotal).toFixed(2)}*\n\nThank you for your business! 🙏\n— ${shopName}`;

        // Send via WhatsApp using queueDocument
        await mgr.queueDocument(phone, tmpPath, pdfFilename, caption);

        // Clean up temp file after a delay
        setTimeout(() => {
            try { fs.unlinkSync(tmpPath); } catch (e) { /* ignore */ }
        }, 30000);

        logger.info(`Invoice PDF sent to ${bill.customerPhone} for invoice ${invoiceBill.invoiceNumber}`);
        res.json({ success: true, invoiceNumber: invoiceBill.invoiceNumber, sentTo: bill.customerPhone });
    } catch (err) {
        console.error("SEND INVOICE ERROR:", err);
        res.status(500).json({ error: "Failed to send invoice: " + err.message });
    }
});

// POST bulk message to customers
router.post('/send-bulk-message', async (req, res) => {
    try {
        const { customers, messageTemplate } = req.body;
        // customers: [{ name, phone }]
        // messageTemplate: string with {name} placeholder

        if (!customers || !Array.isArray(customers) || customers.length === 0) {
            return res.status(400).json({ error: 'Customers array is required' });
        }
        if (!messageTemplate || !messageTemplate.trim()) {
            return res.status(400).json({ error: 'Message template is required' });
        }

        const mgr = getClient();
        const status = mgr.getStatus();
        if (status.status !== 'ready') {
            return res.status(503).json({ error: 'WhatsApp is not connected. Please connect from Settings first.' });
        }

        const results = [];
        for (const customer of customers) {
            try {
                if (!customer.phone) {
                    results.push({ phone: customer.phone, name: customer.name, status: 'skipped', reason: 'No phone number' });
                    continue;
                }

                let phone = customer.phone.replace(/[^0-9]/g, '');
                if (!phone.startsWith("91")) phone = "91" + phone;
                const chatId = phone + "@c.us";

                // Replace {name} or {{name}} in message template
                const personalizedMsg = messageTemplate
                    .replace(/\{name\}/gi, customer.name || 'Valued Customer')
                    .replace(/\{\{name\}\}/gi, customer.name || 'Valued Customer');

                await mgr.queueText(phone, personalizedMsg);
                results.push({ phone: customer.phone, name: customer.name, status: 'sent' });

                // Small delay to avoid rate limiting
                await new Promise(r => setTimeout(r, 1500));
            } catch (err) {
                results.push({ phone: customer.phone, name: customer.name, status: 'failed', error: err.message });
            }
        }

        const sent = results.filter(r => r.status === 'sent').length;
        const failed = results.filter(r => r.status === 'failed').length;
        const skipped = results.filter(r => r.status === 'skipped').length;

        logger.info(`Bulk message: ${sent} sent, ${failed} failed, ${skipped} skipped`);
        res.json({ success: true, sent, failed, skipped, results });
    } catch (err) {
        console.error("BULK MESSAGE ERROR:", err);
        res.status(500).json({ error: "Failed to send bulk messages: " + err.message });
    }
});

export default router;
