package com.example.demo.Model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "POSTULANTES")
@Data
@NoArgsConstructor
public class Postulante {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nombre;

    private String email;

    private String tel;

    private String fecha;

    private String cv;

    @Lob
    @Basic(fetch = FetchType.LAZY)
    @Column(name = "CV_CONTENIDO")
    private byte[] cvContenido;

    @Column(name = "FORMS_RESPONSE_ID", unique = true, length = 150)
    private String formsResponseId;

    @Column(name = "SHAREPOINT_FOLDER_URL", length = 2000)
    private String sharePointFolderUrl;

    @Column(name = "SHAREPOINT_CV_URL", length = 2000)
    private String sharePointCvUrl;

    @Column(name = "SHAREPOINT_PAUTA_URL", length = 2000)
    private String sharePointPautaUrl;

    @Column(name = "SHAREPOINT_INFORME_URL", length = 2000)
    private String sharePointInformeUrl;

    @Column(name = "SHAREPOINT_DESCRIPTOR_URL", length = 2000)
    private String sharePointDescriptorUrl;

    @ElementCollection
    @CollectionTable(
            name = "POSTULANTE_DOCUMENTOS_SP",
            joinColumns = @JoinColumn(name = "POSTULANTE_ID")
    )
    @OrderColumn(name = "ORDEN")
    private List<DocumentoSharePoint> documentosSharePoint = new ArrayList<>();

    @Column(length = 1000)
    private String observaciones;

    @Column(name = "RECLUTADOR", length = 200)
    private String reclutador;

    @Column(name = "ORIGEN_CANDIDATO", length = 200)
    private String origenCandidato;

    @Column(name = "UBICACION_CARGO", length = 250)
    private String ubicacionCargo;

    @Column(name = "REQUIERE_REFERENCIAS", length = 100)
    private String requiereReferencias;

    @Column(name = "CECO", length = 100)
    private String ceco;

    @Column(name = "CANDIDATO_REFERIDO", length = 100)
    private String candidatoReferido;

    private Integer puntajeIa;

    @Column(length = 1500)
    private String resumenIa;

    @ManyToOne
    @JoinColumn(name = "cargo_id", nullable = false)
    private Cargo cargo;

    @ManyToOne
    @JoinColumn(name = "oferta_id")
    private Oferta oferta;

    @Column(name = "CODIGO_CARPETA", length = 40)
    private String codigoCarpeta;

    @Column(name = "LOG_NOTIFICACIONES", length = 1000)
    private String logNotificaciones;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Estado estado = Estado.PENDIENTE;

    @OneToMany(mappedBy = "postulante", cascade = CascadeType.ALL)
    private List<Entrevista> entrevistas;
}
