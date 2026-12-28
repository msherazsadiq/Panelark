import app from '../samples/shop/app.json' with { type: 'json' };
import welcome from '../samples/shop/screens/welcome.json' with { type: 'json' };
import products from '../samples/shop/screens/products.json' with { type: 'json' };
import details from '../samples/shop/screens/product_details.json' with { type: 'json' };
import sources from '../samples/shop/sources.json' with { type: 'json' };
import type { Bundle, Json } from './types.ts';

export const SHOP = { app, screens: { welcome, products, product_details: details } } as unknown as Bundle;
export const SHOP_DATA = sources as unknown as Record<string, Json>;
