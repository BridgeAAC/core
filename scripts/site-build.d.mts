export declare const siteDir: string;
export declare const wikiDir: string;
export declare function fillPage(html: string): string;
export declare function pageSlug(name: string): string;
export declare function pageHref(name: string): string;
export declare function wikiPages(): string[];
export declare function renderWikiPage(name: string): string | null;
export declare function wikiNameForPath(pathname: string): string | null;
export declare function buildSite(outDir: string): number;
