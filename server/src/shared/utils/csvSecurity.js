/**
 * OWASP CSV Injection & RFC 4180 Security Utilities
 */

const FORMULA_TRIGGER_REGEX = /^[=+\-@\t\r]/;

/**
 * Returns true if a cell value starts with a spreadsheet formula trigger (=, +, -, @, tab, CR).
 */
export const isFormulaInjectionRisk = (value = "") => {
    return FORMULA_TRIGGER_REGEX.test(String(value).trimStart());
};

/**
 * Safely neutralizes a cell for CSV export (prefixes risky leading characters with '
 * and wraps in RFC 4180 escaped double quotes).
 */
export const neutralizeCsvCell = (value = "") => {
    let str = String(value ?? "").replace(/\0/g, "");
    if (FORMULA_TRIGGER_REGEX.test(str)) {
        str = `'${str}`;
    }
    return `"${str.replace(/"/g, '""')}"`;
};
