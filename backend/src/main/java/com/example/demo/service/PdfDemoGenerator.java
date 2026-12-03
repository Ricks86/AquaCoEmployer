package com.example.demo.service;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * Genera documentos PDF 1.4 válidos en memoria para pruebas/demo,
 * compatibles con visores estándar y con el validador/extractor de GeminiCvService.
 */
public final class PdfDemoGenerator {

    private PdfDemoGenerator() {}

    public static byte[] generarCvDemo(String nombre, String cargo, String familia, String resumenPerfil) {
        String nombreLimpio = sanitizarPdfTexto(nombre != null ? nombre : "Candidato Demo");
        String cargoLimpio = sanitizarPdfTexto(cargo != null ? cargo : "Cargo General");
        String familiaLimpia = sanitizarPdfTexto(familia != null ? familia : "Operaciones AquaChile");
        String perfilLimpio = sanitizarPdfTexto(
                resumenPerfil != null && !resumenPerfil.isBlank()
                        ? resumenPerfil
                        : "Profesional con 4 anos de experiencia comprobada en el area de " + familiaLimpia
                          + ", liderazgo de equipos, seguridad operacional y cumplimiento de metas."
        );

        List<String> lineas = List.of(
                "CURRICULUM VITAE - POSTULANTE AQUACHILE",
                "Nombre: " + nombreLimpio,
                "Cargo Postulado: " + cargoLimpio,
                "Area / Familia: " + familiaLimpia,
                " ",
                "RESUMEN PROFESIONAL",
                perfilLimpio,
                " ",
                "EXPERIENCIA LABORAL RELEVANTE",
                "- Experiencia previa en funciones afines a " + cargoLimpio + " (2022 - 2026)",
                "- Trabajo colaborativo en planta y terreno, orientacion a calidad y seguridad",
                "- Manejo de indicadores operativos, reportes y mejora continua",
                " ",
                "FORMACION Y COMPETENCIAS",
                "- Titulo tecnico o profesional acorde al cargo",
                "- Comunicacion efectiva, adaptabilidad y trabajo en equipo"
        );

        StringBuilder stream = new StringBuilder();
        stream.append("BT\n/F1 11 Tf\n50 760 Td\n16 TL\n");
        for (int i = 0; i < lineas.size(); i++) {
            if (i > 0) {
                stream.append("T*\n");
            }
            stream.append("(").append(lineas.get(i)).append(") Tj\n");
        }
        stream.append("ET\n");

        byte[] streamBytes = stream.toString().getBytes(StandardCharsets.ISO_8859_1);

        List<byte[]> objetos = new ArrayList<>();
        objetos.add("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n".getBytes(StandardCharsets.ISO_8859_1));
        objetos.add("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n".getBytes(StandardCharsets.ISO_8859_1));
        objetos.add("3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n".getBytes(StandardCharsets.ISO_8859_1));

        ByteArrayOutputStream obj4 = new ByteArrayOutputStream();
        obj4.writeBytes(("4 0 obj\n<< /Length " + streamBytes.length + " >>\nstream\n").getBytes(StandardCharsets.ISO_8859_1));
        obj4.writeBytes(streamBytes);
        obj4.writeBytes("endstream\nendobj\n".getBytes(StandardCharsets.ISO_8859_1));
        objetos.add(obj4.toByteArray());

        objetos.add("5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n".getBytes(StandardCharsets.ISO_8859_1));

        ByteArrayOutputStream pdf = new ByteArrayOutputStream();
        pdf.writeBytes("%PDF-1.4\n".getBytes(StandardCharsets.ISO_8859_1));

        List<Integer> offsets = new ArrayList<>();
        for (byte[] obj : objetos) {
            offsets.add(pdf.size());
            pdf.writeBytes(obj);
        }

        int xrefStart = pdf.size();
        StringBuilder xref = new StringBuilder();
        xref.append("xref\n0 ").append(objetos.size() + 1).append("\n");
        xref.append("0000000000 65535 f \n");
        for (int offset : offsets) {
            xref.append(String.format("%010d 00000 n \n", offset));
        }
        xref.append("trailer\n<< /Size ").append(objetos.size() + 1).append(" /Root 1 0 R >>\n");
        xref.append("startxref\n").append(xrefStart).append("\n%%EOF\n");

        pdf.writeBytes(xref.toString().getBytes(StandardCharsets.ISO_8859_1));
        return pdf.toByteArray();
    }

    private static String sanitizarPdfTexto(String texto) {
        if (texto == null) return "";
        return texto
                .replace("á", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u")
                .replace("Á", "A").replace("É", "E").replace("Í", "I").replace("Ó", "O").replace("Ú", "U")
                .replace("ñ", "n").replace("Ñ", "N")
                .replace("\\", "\\\\")
                .replace("(", "\\(")
                .replace(")", "\\)")
                .replaceAll("[^\\x20-\\x7E]", " ");
    }
}
