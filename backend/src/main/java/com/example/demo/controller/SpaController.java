package com.example.demo.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {

    @GetMapping(value = {
            "/login",
            "/registro",
            "/agenda",
            "/ofertas",
            "/postulantes",
            "/solicitudes",
            "/solicitudes/**",
            "/postular",
            "/portal",
            "/dashboard"
    })
    public String forwardSpaRoutes() {
        return "forward:/index.html";
    }
}
