import { describe, expect, it } from "vitest";

import { rutaPublica } from "./api.js";

describe("rutaPublica", () => {
    it("mapea la colección completa al alias enmascarado", () => {
        expect(rutaPublica("/api/pagos")).toBe("/api/v1/cobros");
        expect(rutaPublica("/api/productos")).toBe("/api/v1/tienda/catalogo");
        expect(rutaPublica("/api/reportes/consolidado")).toBe("/api/v1/indicadores");
    });

    it("conserva el identificador y los subrecursos", () => {
        expect(rutaPublica("/api/pagos/PAG-123")).toBe("/api/v1/cobros/PAG-123");
        expect(rutaPublica("/api/pagos/PAG-123/reembolso")).toBe("/api/v1/cobros/PAG-123/reembolso");
        expect(rutaPublica("/api/proveedores-maestro/PRO-1/estado")).toBe("/api/v1/aliados/PRO-1/estado");
    });

    it("conserva la query string", () => {
        expect(rutaPublica("/api/reservas/disponibilidad?salon=S1&fecha=2026-12-04")).toBe(
            "/api/v1/salas/disponibilidad?salon=S1&fecha=2026-12-04"
        );
    });

    it("deja intactas las rutas que no tienen alias", () => {
        expect(rutaPublica("/v3/api-docs")).toBe("/v3/api-docs");
        expect(rutaPublica("/api/desconocido")).toBe("/api/desconocido");
    });
});
