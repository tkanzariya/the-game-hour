import { pdf } from '@react-pdf/renderer'
import { InvoiceDocument, type InvoicePdfModel } from './InvoicePdf'

/** Renders the invoice to a PDF file in the browser. Loaded on demand, so the PDF library stays out of the main bundle. */
export async function renderInvoicePdf(model: InvoicePdfModel): Promise<Blob> {
  return pdf(<InvoiceDocument model={model} />).toBlob()
}
