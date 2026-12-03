package com.example.demo.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Contact;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(
        info = @Info(
                title = "API AquaCoEmployer (SAC) — AquaChile",
                version = "1.0.0",
                description = "Documentación OpenAPI / Swagger de los endpoints REST para gestión de postulantes, ranking CV con Gemini IA, agendamiento Google Calendar + Resend, entrevistas psicolaborales e integración Microsoft Forms / SharePoint.",
                contact = @Contact(name = "Equipo SAC AquaChile")
        )
)
@SecurityScheme(
        name = "bearerAuth",
        type = SecuritySchemeType.HTTP,
        scheme = "bearer",
        bearerFormat = "JWT"
)
public class OpenApiConfig {
}
