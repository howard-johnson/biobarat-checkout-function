// @ts-check

/**
 * @typedef {import("../generated/api").CartTransformRunInput} CartTransformRunInput
 * @typedef {import("../generated/api").CartTransformRunResult} CartTransformRunResult
 */

/**
 * @type {CartTransformRunResult}
 */
const NO_CHANGES = {
  operations: [],
};

/**
 * @param {CartTransformRunInput} input
 * @returns {CartTransformRunResult}
 */
export function cartTransformRun(input) {
  // @ts-ignore - buyerIdentity will be available after typegen
  const buyerIdentity = input.cart?.buyerIdentity;
  
  // Check if customer is B2B
  const isB2B = buyerIdentity?.purchasingCompany !== null && buyerIdentity?.purchasingCompany !== undefined;
  
  // If not B2B, return no changes
  if (!isB2B) {
    return NO_CHANGES;
  }
  
  const operations = [];
  const cartLines = input.cart?.lines || [];
  
  // Process each cart line
  for (const line of cartLines) {
    // @ts-ignore - merchandise will be available after typegen
    const merchandise = line?.merchandise;
    
    // Check if merchandise is a ProductVariant
    if (merchandise?.__typename !== 'ProductVariant') {
      continue;
    }
    
    // @ts-ignore - product metafields will be available after typegen
    const product = merchandise?.product;
    if (!product) {
      continue;
    }
    
    // Get retail_price and retail_compare_at_price metafields using aliases
    // @ts-ignore - metafield aliases will be available after typegen
    const retailPriceMetafield = product.retailPrice;
    // @ts-ignore
    const retailCompareAtPriceMetafield = product.retailCompareAtPrice;
    
    // Check if retail_price metafield has a value (we check retail_compare_at_price exists for validation)
    if (!retailPriceMetafield || !retailPriceMetafield.value) {
      continue;
    }
    
    // Optionally validate that retail_compare_at_price also has a value
    if (!retailCompareAtPriceMetafield || !retailCompareAtPriceMetafield.value) {
      continue;
    }
    
    // Parse retail price value (metafield value is always a string)
    const retailPriceValue = retailPriceMetafield.value;
    const retailPrice = parseFloat(retailPriceValue);
    
    // Only update if retail_price has a valid numeric value
    if (!isNaN(retailPrice) && retailPrice > 0) {
      operations.push({
        lineUpdate: {
          cartLineId: line.id,
          price: {
            adjustment: {
              fixedPricePerUnit: {
                amount: retailPrice.toString()
              }
            }
          }
        }
      });
    }
  }
  
  return {
    operations: operations
  };
};