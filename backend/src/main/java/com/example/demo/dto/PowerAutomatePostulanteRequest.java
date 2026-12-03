package com.example.demo.dto;

import java.util.List;

import lombok.Data;

@Data
public class PowerAutomatePostulanteRequest {
    private String responseId;
    private String nombre;
    private String email;
    private String tel;
    private String cargo;
    private String familia;
    private String observaciones;
    private String reclutador;
    private String origenCandidato;
    private String ubicacionCargo;
    private String requiereReferencias;
    private String ceco;
    private String candidatoReferido;
    private String carpetaSharePointUrl;
    private String cvSharePointUrl;
    private String pautaEntrevistaSharePointUrl;
    private String informePsicolaboralSharePointUrl;
    private String descriptorCargoSharePointUrl;
    private List<DocumentoSharePointRequest> documentosSharePoint;
}
