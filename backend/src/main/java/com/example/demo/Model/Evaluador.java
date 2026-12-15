package com.example.demo.Model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Entity
@Table(name = "EVALUADORES")
@Data
@NoArgsConstructor
public class Evaluador {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nombre;

    @Column(unique = true)
    private String email;

    private String cargo;

    @Column(length = 30)
    private String rol = "EVALUADOR";

    private String password;

    @OneToMany(mappedBy = "evaluador", cascade = CascadeType.ALL)
    private List<Entrevista> entrevistas;
}
