import { z } from 'zod';
import { MARKETPLACE_CATEGORIES, MARKETPLACE_FILTERS } from './taxonomy';
export const productSchema = z.object({
    id: z.uuid(), name: z.string().trim().min(1, 'Enter the product name.').max(180), category: z.string(), subcategory: z.string(),
    brand: z.string().trim().max(180), description: z.string().trim().min(1, 'Enter the product description.').max(20000),
    isNew: z.boolean(), isSpecialOffer: z.boolean(), status: z.enum(['draft', 'published']),
    specs: z.array(z.tuple([z.string().trim().min(1, 'Enter a name for each specification, or remove the empty row.').max(120), z.string().trim().min(1, 'Enter a value for each specification.').max(1000)])).max(80),
    images: z.array(z.uuid()).max(6), documents: z.array(z.uuid()).max(20),
}).strict().refine(p => MARKETPLACE_CATEGORIES.some(c => c.id === p.category && (c.subs as readonly string[]).includes(p.subcategory)), { message: 'Choose a valid category and subcategory.' });
export type ProductInput = z.infer<typeof productSchema>;
export type Product = ProductInput & {
    owner_id: string;
    company: string;
    updated_at: string;
};
export type Asset = {
    id: string;
    name: string;
    size: number;
    kind: 'image' | 'document';
};
export const assetUrl = (id: string) => `/api/marketplace/assets/${id}`;
export function matchesTechnicalFilters(p: ProductInput, filters: Record<string, string[]>) {
    const groups = MARKETPLACE_FILTERS[p.subcategory] ?? [];
    if (Object.entries(filters).some(([key, values]) => key !== "brand" && values.length && !groups.some(group => group.key === key))) return false;
    return groups.every(g => !(filters[g.key]?.length) || filters[g.key].some(option => {
        const aliases: Record<string, string[]> = { process: ['welding process', 'process'], current: ['welding current', 'current', 'output current'], technology: ['technology'], power: ['power supply', 'input voltage'], material: ['material', 'materials'], application: ['application', 'applications'], dutycycle: ['duty cycle'] };
        const values = p.specs.filter(([k]) => aliases[g.key]?.includes(k.toLowerCase())).map(([, v]) => v.toLowerCase());
        if (g.key === 'current')
            return values.some(v => { const n = Number(v.match(/\d+(?:\.\d+)?/)?.[0]); return n > 0 && (option === '≤ 160 A' ? n <= 160 : option === '161–200 A' ? n > 160 && n <= 200 : option === '201–250 A' ? n > 200 && n <= 250 : option === '251–300 A' ? n > 250 && n <= 300 : n > 300); });
        return values.some(v => v.split(/[,;|]/).map(x => x.trim()).includes(option.toLowerCase()));
    }));
}
