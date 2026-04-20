declare module 'html-to-pdfmake' {
  import type { Content } from 'pdfmake/interfaces';

  interface HtmlToPdfmakeOptions {
    window?: Window;
    tableAutoSize?: boolean;
    imagesByReference?: boolean;
    removeExtraBlanks?: boolean;
    removeTagClasses?: boolean;
    showHidden?: boolean;
    replaceText?: (text: string, nodes: unknown[]) => string;
    ignoreStyles?: string[];
    defaultStyles?: Record<string, Record<string, unknown>>;
  }

  export default function htmlToPdfmake(html: string, options?: HtmlToPdfmakeOptions): Content;
}
