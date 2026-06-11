"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateReferenceCode = void 0;
const generateReferenceCode = () => {
    const now = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).slice(2, 7).toUpperCase();
    return `RDV-${now}-${random}`;
};
exports.generateReferenceCode = generateReferenceCode;
//# sourceMappingURL=reference.js.map