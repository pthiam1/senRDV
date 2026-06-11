"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildQrPayload = exports.generateCheckInCode = void 0;
const generateCheckInCode = () => {
    const now = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).slice(2, 8).toUpperCase();
    return `CHK-${now}-${random}`;
};
exports.generateCheckInCode = generateCheckInCode;
const buildQrPayload = (checkInCode) => {
    return `SENRDV-CHECKIN:${checkInCode}`;
};
exports.buildQrPayload = buildQrPayload;
//# sourceMappingURL=checkin.js.map