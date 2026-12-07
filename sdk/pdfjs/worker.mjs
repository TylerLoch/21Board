// PDF.js's worker, after the stand-ins it needs on older browsers (shims.mjs). Modules run in the order they're
// imported, so the shims are in place before PDF.js's code runs. sdk/pdf.mjs starts it as a module worker.
import './shims.mjs';
import './pdf.worker.min.mjs';
