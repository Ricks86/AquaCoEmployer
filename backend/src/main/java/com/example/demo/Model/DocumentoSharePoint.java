package com.example.demo.Model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.Data;
import lombok.NoArgsConstructor;

@Embeddable
@Data
@NoArgsConstructor
public class DocumentoSharePoint {
    @Column(name = "NOMBRE", nullable = false, length = 255)
    private String nombre;

    @Column(name = "URL", nullable = false, length = 2000)
    private String url;

    @Column(name = "TIPO_CONTENIDO", length = 255)
    private String tipoContenido;
}
