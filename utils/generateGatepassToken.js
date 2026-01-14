const crypto = require('crypto');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');
const ensureUniqueTicketId = require('./ensureUniqueTicketId');

/**
 * Generates a unique gatepass token and QR code for an approved request
 * QR code expires after 30 minutes for security
 * @param {Object} request - The approved gatepass request object
 * @param {Object} student - The student user object
 * @returns {Object} Object containing token, expiry date and QR code URL
 */
const generateGatepassToken = async (request, student) => {
    try {
        // Create a directory for QR codes if it doesn't exist
        const qrDir = path.join(__dirname, '../public/qrcodes');
        if (!fs.existsSync(qrDir)) {
            fs.mkdirSync(qrDir, { recursive: true });
        }

        // Generate a unique 6-character alphanumeric token
        const generateSecureToken = () => {
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            let token = '';
            for (let i = 0; i < 6; i++) {
                token += chars.charAt(Math.floor(Math.random() * chars.length));
            }
            return token;
        };

        const token = generateSecureToken();

        // Generate a unique ticket ID for this request
        const ticketId = ensureUniqueTicketId(request);

        // Set expiry date (30 MINUTES from approval for security)
        const expiryDate = new Date();
        expiryDate.setMinutes(expiryDate.getMinutes() + 30);

        // Create token data with all necessary information
        const tokenData = {
            token,
            ticketId,
            requestId: request._id.toString(),
            studentName: student.fullName,
            enrollmentNumber: student.enrollmentNumber,
            department: student.department || 'N/A',
            reason: request.reason,
            approvedAt: new Date().toISOString(),
            expiryDate: expiryDate.toISOString(),
            status: 'APPROVED'
        };

        // Generate QR code filename
        const qrFileName = `gatepass_${request._id}_${token}_${Date.now()}.png`;
        const qrFilePath = path.join(qrDir, qrFileName);
        const qrCodeUrl = `/qrcodes/${qrFileName}`;

        // Convert token data to JSON string for QR code
        const qrData = JSON.stringify(tokenData);

        // Generate and save QR code
        await QRCode.toFile(qrFilePath, qrData, {
            errorCorrectionLevel: 'H',
            margin: 2,
            width: 400,
            color: {
                dark: '#1a1a1a',
                light: '#ffffff'
            }
        });

        return {
            token,
            ticketId,
            expiryDate,
            qrCodeUrl
        };
    } catch (error) {
        console.error('Error generating gatepass token:', error);
        throw error;
    }
};

module.exports = generateGatepassToken;
