// Named exports: tax rate and shipping charge
export const taxRate = 0.13;
export const shipping = 50;

// Calculate tax for the given product price
export function calculateTax(price) {
    return price * taxRate;
}

// Default export: calculate the complete bill
export default function getFinalTotal(price) {
    return price + calculateTax(price) + shipping;
}