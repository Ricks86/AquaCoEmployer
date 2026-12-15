package com.example.demo.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PostulanteDTO {
    private String id;
    private String nombre;
    private String email;
    private String tel;
    private String cargo;
    private String familia;
    private String fecha;
    private String cv;
    private String codigoCarpeta;
    private String logNotificaciones;
    private Long ofertaId;
    private String ofertaTitulo;
    private String observaciones;
    private String reclutador;
    private String origenCandidato;
    private String ubicacionCargo;
    private String requiereReferencias;
    private String ceco;
    private String candidatoReferido;
    private Integer puntajeIa;
    private String resumenIa;
    private String sharePointFolderUrl;
    private String sharePointCvUrl;
    private String sharePointPautaUrl;
    private String sharePointInformeUrl;
    private String sharePointDescriptorUrl;
    private List<DocumentoSharePointDTO> documentosSharePoint;
}
